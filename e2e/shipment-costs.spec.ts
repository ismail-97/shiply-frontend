import { expect, test } from "@playwright/test";
import { PASSWORD, expectNoSidewaysScroll, seedCompany, signIn, watchErrors } from "./helpers";

test("costs added to a shipment are paid by the customer and never count as profit", async ({
  page,
  browser,
}, info) => {
  test.setTimeout(120_000);
  const company = await seedCompany();
  const { api } = company;
  const ticket = (await (await api.get("/tickets")).json()).items[0];
  const money = { costAmount: 100_00, costCurrency: "EGP", paidShareAmount: 100_00 };
  expect((await api.patch(`/tickets/${ticket.id}`, { data: money })).ok()).toBeTruthy();
  const { email, link } = await company.inviteEditor();
  const token = new URL(link).searchParams.get("token");
  await api.post("/invitations/register", {
    data: { token, fullName: "Sara Nabil", password: PASSWORD },
  });
  const team = await (await api.get("/shipments/assignee-options?q=Sara")).json();
  const mona = (await (await api.get("/shipments")).json()).items[0];
  await api.patch(`/shipments/${mona.id}`, { data: { assigneeIds: [team.items[0].id] } });

  const unpriced = await (await api.get(`/shipments/${mona.id}/price`)).json();
  const overrides = unpriced.lines.map((l: { categoryId: string }) => ({
    categoryId: l.categoryId,
    unit: "unit",
    amount: 300_00,
  }));
  expect(
    (await api.put(`/shipments/${mona.id}/pricing`, { data: { overrides } })).ok(),
  ).toBeTruthy();
  const before = await (await api.get(`/shipments/${mona.id}/price`)).json();
  expect(before.currency).toBe("EGP");
  const errors = watchErrors(page);
  await signIn(page, company.email);
  await page.goto("/en/shipments");
  await page.getByRole("button", { name: "Mona Adel", exact: true }).click();
  const costs = page.getByRole("dialog").first().getByRole("region", { name: "Shipment costs" });
  await expect(costs.getByText("No costs yet.")).toBeVisible();
  const add = costs.getByRole("button", { name: "Add cost" });
  const fill = async (label: string, amount: string) => {
    await add.first().click();
    await costs.getByLabel("What was it for?").fill(label);
    await costs.getByLabel("Amount").fill(amount);
  };
  await fill("Delivery", "50");
  await add.last().click();
  await expect(costs.getByText("Delivery")).toBeVisible();
  await fill("Taxi", "2");
  await costs.getByLabel("Currency").selectOption("USD");
  await costs.getByLabel("Rate: 1 USD in EGP").fill("40");
  await add.last().click();
  await expect(costs.getByText(/USD.2\.00|\$2\.00/)).toContainText("80.00");
  // Both are on the customer's price at once, without reopening the drawer.
  const price = page
    .getByRole("dialog")
    .first()
    .locator("section", {
      has: page.getByRole("heading", { name: "Price", exact: true }),
    });
  await expect(price.getByText("Delivery")).toBeVisible();
  await expect(price.getByText("Taxi")).toBeVisible();
  const quote = await (await api.get(`/shipments/${mona.id}/price`)).json();
  expect(quote.charges).toEqual([
    { label: "Delivery", amount: 50_00 },
    { label: "Taxi", amount: 80_00 },
  ]);
  expect(quote.total).toBe(before.total + 130_00);
  await costs.scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath("drawer.png"), animations: "disabled" });

  // The customer pays it all; what is left after the ticket is the price without the costs.
  const paidOn = new Date().toISOString().slice(0, 10);
  const payment = { amount: quote.total, currency: "EGP", rates: [], paidOn };
  expect((await api.post(`/shipments/${mona.id}/payments`, { data: payment })).ok()).toBeTruthy();
  const reports = await (await api.get("/reports/tickets")).json();
  expect(reports.items[0]).toMatchObject({
    revenue: quote.total,
    shipmentCosts: 130_00,
    profit: before.total - 100_00,
  });
  await page.goto("/en/reports");
  await page.getByRole("button", { name: "By trip" }).click();
  const row = page.getByRole("row", { name: /ahmed hassan/i });
  await expect(row).toContainText("130.00");
  await page.screenshot({ path: info.outputPath("report.png"), animations: "disabled" });
  await row.getByText("ahmed hassan").click();
  const trip = page.getByRole("dialog").first();
  await expect(trip.getByText(/Costs EGP.130\.00/)).toBeVisible();
  await page.screenshot({ path: info.outputPath("trip.png"), animations: "disabled" });
  await expectNoSidewaysScroll(page);

  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const editor = await context.newPage();
  await signIn(editor, email);
  await editor.goto("/en/shipments");
  await editor.getByRole("button", { name: "Mona Adel", exact: true }).click();
  await expect(editor.getByRole("heading", { name: "Price", exact: true })).toBeVisible();
  await expect(editor.getByText("Taxi")).toBeVisible();
  await expect(editor.getByText("Shipment costs")).toHaveCount(0);
  await context.close();
  expect(errors).toEqual([]);
});
