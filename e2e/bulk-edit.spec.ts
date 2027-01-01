import { expect, test } from "@playwright/test";
import { expectNoSidewaysScroll, seedCompany, signIn, watchErrors } from "./helpers";

test("selected shipments change status and assignees together, on the board and in the table", async ({
  page,
}, info) => {
  const company = await seedCompany();
  const { api } = company;
  const [mona] = (await (await api.get("/shipments")).json()).items;
  for (const name of ["Omar Fathy", "Hala Samir"]) {
    const customer = await (await api.post("/customers", { data: { name } })).json();
    const made = await api.post("/shipments", {
      data: { customerId: customer.id, ticketLegId: mona.leg.id },
    });
    expect(made.ok()).toBeTruthy();
  }
  await signIn(page, company.email);
  const errors = watchErrors(page);
  const requests: string[] = [];
  page.on("request", (r) => r.method() === "PATCH" && requests.push(new URL(r.url()).pathname));
  await page.goto("/en/shipments");

  const column = (name: string) => page.getByRole("region", { name, exact: true });
  const card = (name: string) => page.getByRole("button", { name, exact: true });
  const toggle = page.getByRole("button", { name: "Select shipments" });
  const bar = page.getByRole("toolbar", { name: "Select shipments" });
  await expect(card("Mona Adel")).toBeVisible();
  await expect(page.getByRole("checkbox")).toHaveCount(0);

  // On the board: a click ticks a card instead of opening it.
  await toggle.click();
  await expect(bar.getByRole("button", { name: "Edit selected" })).toBeDisabled();
  await card("Omar Fathy").click();
  await page.getByRole("checkbox", { name: "Select Hala Samir" }).check();
  await expect(bar).toContainText("2 selected");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.screenshot({ path: info.outputPath("board.png"), animations: "disabled" });
  await bar.getByRole("button", { name: "Edit selected" }).click();
  const dialog = page.getByRole("dialog", { name: "Edit 2 shipments" });
  const save = dialog.getByRole("button", { name: "Save changes" });
  await expect(save).toBeDisabled();
  await dialog.getByLabel("Status").selectOption("prepared");
  await dialog.getByLabel("Assignee", { exact: true }).selectOption("add");
  await expect(save).toBeDisabled();
  await dialog.getByRole("combobox", { name: "Assignees" }).click();
  await page.getByRole("option", { name: "Owner" }).click();
  await page.keyboard.press("Escape");
  await page.screenshot({ path: info.outputPath("dialog.png"), animations: "disabled" });
  await save.click();
  await expect(page.getByText("2 shipments updated.")).toBeVisible();
  for (const name of ["Omar Fathy", "Hala Samir"])
    await expect(column("Prepared").getByRole("button", { name, exact: true })).toBeVisible();
  await expect(column("Prepared").getByRole("img", { name: "Assigned to Owner" })).toHaveCount(2);
  await expect(
    column("Drafted").getByRole("button", { name: "Mona Adel", exact: true }),
  ).toBeVisible();
  await expect(bar).toHaveCount(0);
  expect(requests).toHaveLength(1);

  // In the table: every row at once.
  await page.getByRole("button", { name: "Table" }).click();
  await toggle.click();
  await page.getByRole("checkbox", { name: "Select all shown: Shipments" }).check();
  await expect(bar).toContainText("3 selected");
  await page.getByRole("cell", { name: "Mona Adel", exact: true }).click();
  await expect(bar).toContainText("2 selected");
  await page.getByRole("checkbox", { name: /Mona Adel/ }).check();
  await page.screenshot({ path: info.outputPath("table.png"), animations: "disabled" });
  await bar.getByRole("button", { name: "Edit selected" }).click();
  const all = page.getByRole("dialog", { name: "Edit 3 shipments" });
  await all.getByLabel("Assignee", { exact: true }).selectOption("clear");
  await all.getByLabel("Status").selectOption("arrived");
  await all.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("3 shipments updated.")).toBeVisible();
  await expect(page.getByRole("img", { name: /Assigned to/ })).toHaveCount(0);
  for (const select of await page.getByRole("combobox", { name: /^Status #/ }).all())
    await expect(select).toHaveValue("arrived");

  // A new search lets go of what it may hide, and leaving the mode opens rows again.
  await toggle.click();
  await page.getByRole("checkbox", { name: /Mona Adel/ }).check();
  await page.getByPlaceholder("Search").fill("Omar");
  await expect(bar).toContainText("0 selected");
  await bar.getByRole("button", { name: "Cancel" }).click();
  await page.getByRole("cell", { name: "Omar Fathy", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/ar/shipments");
  await page.getByRole("button", { name: "تحديد الشحنات" }).click();
  await page.getByRole("checkbox").first().waitFor();
  await expectNoSidewaysScroll(page);
  await page.screenshot({ path: info.outputPath("phone-ar.png"), animations: "disabled" });
  expect(errors).toEqual([]);
});
