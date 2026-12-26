import { expect, test } from "@playwright/test";
import { seedCompany, signIn, watchErrors } from "./helpers";

test("several customers get a shipment on one ticket in one go", async ({ page }, info) => {
  test.setTimeout(120_000);
  const company = await seedCompany();
  for (const name of ["Omar Fathy", "Hala Samir"]) {
    await company.api.post("/customers", { data: { name } });
  }
  await signIn(page, company.email);
  const errors = watchErrors(page);
  await page.goto("/en/shipments");
  await page.getByRole("button", { name: "New shipment" }).click();
  const dialog = page.getByRole("dialog", { name: "New shipment" });
  await dialog.getByRole("radio", { name: "Bulk create" }).check();

  await dialog.getByRole("combobox", { name: "Flight" }).click();
  await page.getByRole("option", { name: /ahmed hassan/i }).click();

  await dialog.getByRole("combobox", { name: "Customers" }).click();
  const list = page.getByRole("dialog", { name: "Customers" });
  for (const name of ["Mona Adel", "Omar Fathy", "Hala Samir"]) {
    await list.getByRole("option", { name }).click();
  }
  await page.keyboard.press("Escape");
  await expect(dialog.getByRole("button", { name: "Remove Omar Fathy" })).toBeVisible();
  await page.screenshot({ path: info.outputPath("bulk.png") });
  await dialog.getByRole("button", { name: "Create 3 shipments" }).click();

  // Mona already has a shipment on this leg, so only she is turned away and stays picked.
  await expect(dialog.getByText(/Mona Adel: This customer already has a shipment/)).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Create 1 shipments" })).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Remove Omar Fathy" })).toHaveCount(0);

  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByRole("button", { name: "Omar Fathy", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Hala Samir", exact: true })).toBeVisible();
  // The refusal for Mona is the one 409 the browser logs.
  expect(errors.filter((e) => !e.includes("409"))).toEqual([]);
});
