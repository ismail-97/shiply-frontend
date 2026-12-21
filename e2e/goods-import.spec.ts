import { expect, test } from "@playwright/test";
import { expectNoSidewaysScroll, seedCompany, signIn, watchErrors } from "./helpers";
import { sampleGoodsExport } from "./import-export";

const FILE = {
  name: "WhatsApp Chat with Hala Samir - Nour - 13.zip",
  mimeType: "application/zip",
  buffer: sampleGoodsExport(),
};

test("a WhatsApp export becomes a priced shipment", async ({ page }, info) => {
  test.setTimeout(120_000);
  const company = await seedCompany();
  await signIn(page, company.email);
  const errors = watchErrors(page);
  await page.goto("/en/shipments");
  await page.getByRole("button", { name: "Import from WhatsApp" }).click();
  await page.locator("input[type=file]").setInputFiles(FILE);

  await page.getByRole("button", { name: "Preview" }).click();
  await expect(page.getByText(/Questions still without an answer/)).toBeVisible();

  const question = (title: string) => page.getByRole("group", { name: title });
  await page.getByLabel("New: Hala Samir").check();
  const amounts = question("What is each amount?").getByRole("listitem");
  await amounts.filter({ hasText: "عمولة" }).getByLabel("Fee").check();
  await amounts.filter({ hasText: "550" }).getByLabel("Price per kg").check();
  const flight = page.getByLabel("Flight", { exact: true });
  await flight.click();
  await page.getByRole("option", { name: /ahmed hassan\W+ - \W*10 Mar 2030/i }).click();
  await page.getByLabel('"ali" in the chat is').selectOption({ label: `Owner · ${company.email}` });
  await page.getByLabel('"Sami" in the chat is').selectOption("none");
  await page.screenshot({ path: info.outputPath("goods-questions.png"), fullPage: true });
  await page.getByRole("button", { name: "Preview" }).click();

  await expect(page.getByLabel("Weight (kg)")).toHaveValue("6.25");
  await page.getByLabel("Category").selectOption({ label: "Clothes" });
  await expect(page.getByText(/The chat states .*4,435.*4,437\.50/)).toBeVisible();
  await page.getByRole("button", { name: "Add the difference" }).click();
  await expect(page.getByText(/Total:.*4,435/)).toBeVisible();
  await page.screenshot({ path: info.outputPath("goods-preview.png"), fullPage: true });
  await expectNoSidewaysScroll(page);
  await page.getByRole("button", { name: "Create", exact: true }).click();
  await expect(page.getByText("Everything was created.")).toBeVisible();

  await page.getByRole("button", { name: "Close" }).last().click();
  await page.getByRole("button", { name: "Hala Samir", exact: true }).click();
  const drawer = page.getByRole("dialog");
  await expect(drawer.getByText(/4,435/).first()).toBeVisible();
  await expect(drawer.getByRole("button", { name: "View IMG-1.jpg" })).toBeVisible();
  await page.screenshot({ path: info.outputPath("imported-shipment.png") });
  await page.keyboard.press("Escape");
  await expect(drawer).toHaveCount(0);
  await page.getByRole("button", { name: /^Team chat: .*Hala Samir/ }).click();
  await expect(drawer.getByText("received", { exact: true })).toBeVisible();
  await page.screenshot({ path: info.outputPath("imported-chat.png") });
  await page.keyboard.press("Escape");

  // The same export again: the customer and their shipment on the flight are found.
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Import from WhatsApp" }).click();
  await page.locator("input[type=file]").setInputFiles(FILE);
  await page.getByLabel("Hala Samir (already saved)").check();
  await amounts.filter({ hasText: "عمولة" }).getByLabel("Do not add").check();
  await amounts.filter({ hasText: "550" }).getByLabel("Do not add").check();
  await flight.click();
  await page.getByRole("option", { name: /ahmed hassan\W+ - \W*10 Mar 2030/i }).click();
  await page.getByLabel('"ali" in the chat is').selectOption("none");
  await page.getByLabel('"Sami" in the chat is').selectOption("none");
  await page.getByRole("button", { name: "Preview" }).click();
  await expect(page.getByText(/already has a shipment on this flight/)).toBeVisible();
  expect(errors).toEqual([]);
});
