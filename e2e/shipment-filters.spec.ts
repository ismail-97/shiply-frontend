import { expect, test } from "@playwright/test";
import { expectNoSidewaysScroll, seedCompany, signIn, watchErrors } from "./helpers";

test("shipments are filtered from a drawer, on the board, in the table and after a refresh", async ({
  page,
}, info) => {
  test.setTimeout(90_000);
  const company = await seedCompany();
  const post = async (path: string, data: object) => {
    const res = await company.api.post(path, { data });
    expect(res.ok(), await res.text()).toBeTruthy();
    return res.json();
  };
  // Beside Mona on TK690 with ahmed: Omar on another flight, with another traveler, prepared.
  const flight = await post("/flights", {
    airlineId: company.airlineId,
    flightNumber: "TK900",
    originCountry: "TR",
    originCity: "Istanbul",
    destinationCountry: "EG",
    destinationCity: "Cairo",
    departsAt: "2030-04-20T09:00",
    arrivesAt: "2030-04-20T11:00",
  });
  const traveler = await post("/travelers", { name: "Sara Nabil" });
  const ticket = await post("/tickets", {
    travelerId: traveler.id,
    legs: [{ flightId: flight.id }],
  });
  const customer = await post("/customers", { name: "Omar Fathy" });
  const me = await (await company.api.get("/auth/me")).json();
  const omars = await post("/shipments", {
    customerId: customer.id,
    ticketLegId: ticket.legs[0].id,
    assigneeIds: [me.user.id],
  });
  await company.api.patch(`/shipments/${omars.id}/status`, { data: { status: "prepared" } });

  await signIn(page, company.email);
  const errors = watchErrors(page);
  await page.goto("/en/shipments");
  const card = (name: string) => page.getByRole("button", { name, exact: true });
  const both = async (mona: boolean, omar: boolean) => {
    await expect(card("Mona Adel")).toHaveCount(mona ? 1 : 0);
    await expect(card("Omar Fathy")).toHaveCount(omar ? 1 : 0);
  };
  await both(true, true);
  await expect(page.getByText("Total shipments: 2")).toBeAttached();
  await page.screenshot({ path: info.outputPath("total.png"), animations: "disabled" });

  const button = page.getByRole("button", { name: /^Filters/ });
  const drawer = page.getByRole("dialog", { name: "Filters" });
  const chips = page.getByRole("list", { name: "Active filters" }).getByRole("listitem");
  const show = () => drawer.getByRole("button", { name: "Show results" }).click();

  // Flight and traveler, then one chip at a time.
  await button.click();
  await drawer.getByRole("combobox", { name: "Flight" }).click();
  await page
    .getByRole("option", { name: /TK900.*Istanbul → Cairo.*20 Apr 2030, 9:00\sAM/ })
    .click();
  await page.keyboard.press("Escape");
  await drawer.getByRole("combobox", { name: "Traveler" }).click();
  await page.getByRole("option", { name: "Sara Nabil" }).click();
  await page.keyboard.press("Escape");
  await page.screenshot({ path: info.outputPath("drawer.png") });
  await show();
  await both(false, true);
  await expect(chips).toHaveCount(2);
  await expect(button).toContainText("2");
  await expect(page.getByText("Total shipments: 1")).toBeAttached();

  // The address keeps the filters and the names come back.
  await page.reload();
  await expect(chips.filter({ hasText: "Traveler: Sara Nabil" })).toBeVisible();
  await expect(chips.filter({ hasText: /Flight: \W*TK900/ })).toBeVisible();
  await both(false, true);
  await page.getByRole("button", { name: "Remove Traveler: Sara Nabil" }).click();
  await expect(chips).toHaveCount(1);
  await page.getByRole("button", { name: "Clear all" }).click();
  await expect(chips).toHaveCount(0);
  await expect(page).toHaveURL(/\/en\/shipments$/);
  await both(true, true);

  // A status hides the other columns; quick clicks all count.
  await button.click();
  await drawer.getByRole("checkbox", { name: "Drafted" }).click();
  await drawer.getByRole("checkbox", { name: "Prepared" }).click();
  await drawer.getByRole("checkbox", { name: "Unpaid", exact: true }).click();
  await expect(drawer.getByRole("checkbox", { checked: true })).toHaveCount(3);
  await show();
  await expect(page.locator("[data-drop-status]")).toHaveCount(2);
  await both(true, true);

  // Unassigned leaves Mona's; the table shows the same.
  await button.click();
  await drawer.getByRole("checkbox", { name: "Unassigned" }).click();
  await show();
  await both(true, false);
  await page.screenshot({ path: info.outputPath("board.png") });
  await page.setViewportSize({ width: 700, height: 740 });
  await expectNoSidewaysScroll(page);
  await page.screenshot({ path: info.outputPath("tablet.png") });
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.getByRole("button", { name: "Table", exact: true }).click();
  const rows = page.getByRole("table").getByRole("row");
  await expect(rows.filter({ hasText: "Mona Adel" })).toBeVisible();
  await expect(rows.filter({ hasText: "Omar Fathy" })).toHaveCount(0);

  // Dates: a range the wrong way round is explained and not applied.
  await button.click();
  await drawer.getByRole("button", { name: "Clear all" }).click();
  await drawer.getByRole("textbox", { name: "From" }).fill("01/04/2030");
  await drawer.getByRole("textbox", { name: "To" }).fill("01/03/2030");
  await expect(drawer.getByText("This is before the From date.")).toBeVisible();
  await drawer.getByRole("textbox", { name: "To" }).fill("20/04/2030");
  await expect(drawer.getByText("This is before the From date.")).toHaveCount(0);
  await drawer.getByRole("textbox", { name: "To" }).blur();
  await expect(drawer.getByRole("textbox", { name: "To" })).toHaveValue("20 Apr 2030");
  await expect(drawer.getByRole("textbox", { name: "From" })).toHaveValue("1 Apr 2030");
  await show();
  await expect(page.getByText(/Departs until \W*20 Apr 2030/)).toBeVisible();
  await expect(rows.filter({ hasText: "Omar Fathy" })).toBeVisible();
  await expect(rows.filter({ hasText: "Mona Adel" })).toHaveCount(0);
  await expect(page).toHaveURL(/departsFrom=2030-04-01&departsTo=2030-04-20/);

  // Nothing matches: both views say so and offer the way out.
  await page.goto("/en/shipments?status=delivered,nonsense");
  await expect(page.getByText("No shipments match these filters.")).toBeVisible();
  await expect(page.locator("[data-drop-status]")).toHaveCount(1);
  await page.getByRole("button", { name: "Table", exact: true }).click();
  await expect(page.getByText("No shipments match these filters.")).toBeVisible();
  await page.getByRole("table").locator("..").locator("..").getByText("Clear all").click();
  await expect(rows.filter({ hasText: "Omar Fathy" })).toBeVisible();

  // Phone, right to left.
  await page.setViewportSize({ width: 375, height: 740 });
  await page.goto(`/ar/shipments?travelerId=${traveler.id}&departsFrom=2030-04-01&status=prepared`);
  await expect(page.getByText("المسافر: Sara Nabil")).toBeVisible();
  await expect(card("Omar Fathy")).toBeVisible();
  await expectNoSidewaysScroll(page);
  // Icons that keep their names; then search and filter on one line; then the view switcher.
  const boxOf = async (name: string | RegExp, role: "button" | "searchbox" = "button") =>
    (await page.getByRole(role, { name }).boundingBox())!;
  const [search, filter, create, bring, board] = await Promise.all([
    boxOf("بحث", "searchbox"),
    boxOf(/^التصفية/),
    boxOf("شحنة جديدة"),
    boxOf("استيراد من واتساب"),
    boxOf("لوحة"),
  ]);
  expect(filter.y).toBe(search.y);
  for (const icon of [filter, create, bring]) expect(icon.width).toBe(40);
  expect(create.y).toBeLessThan(search.y);
  expect(board.y).toBeGreaterThan(search.y + search.height);
  expect(board.width).toBe(40);
  await page.screenshot({ path: info.outputPath("phone-ar.png") });
  await page.getByRole("button", { name: /^التصفية/ }).click();
  await expect(page.getByRole("dialog", { name: "التصفية" })).toBeVisible();
  await page.waitForTimeout(400); // the drawer slides in
  await page.screenshot({ path: info.outputPath("phone-ar-drawer.png") });
  const ar = page.getByRole("dialog", { name: "التصفية" });
  const from = ar.getByRole("textbox", { name: "من" });
  await expect(from).toHaveValue("1 أبريل 2030");
  // The calendar button sits on the left here, clear of the text.
  const [field, icon] = await Promise.all([
    from.boundingBox(),
    ar.getByRole("button", { name: "التقويم: من" }).boundingBox(),
  ]);
  const padding = await from.evaluate((el) => parseFloat(getComputedStyle(el).paddingLeft));
  expect(icon!.x + icon!.width).toBeLessThanOrEqual(field!.x + padding);
  await from.scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath("phone-ar-dates.png") });
  await ar.getByRole("combobox", { name: "الرحلة" }).click();
  await expect(page.getByRole("option", { name: /20 أبريل 2030/ })).toBeVisible();
  await page.screenshot({ path: info.outputPath("phone-ar-flights.png") });
  expect(errors).toEqual([]);
});
