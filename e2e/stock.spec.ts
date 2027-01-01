import { expect, test, type Locator, type Page } from "@playwright/test";
import { expectNoSidewaysScroll, seedCompany, signIn, watchErrors } from "./helpers";

const pickFrom = async (page: Page, scope: Locator, label: string, option: string | RegExp) => {
  await scope.getByRole("combobox", { name: label, exact: true }).click();
  await page.getByRole("option", { name: option }).click();
};

test("stock comes on a ticket or without one, arrives, and is lost", async ({ page }, info) => {
  test.setTimeout(120_000);
  const { api, email } = await seedCompany();
  const errors = watchErrors(page);
  await signIn(page, email);

  // A product counted in kg.
  await page.goto("/en/goods");
  await page.getByRole("button", { name: "New product" }).click();
  const product = page.getByRole("dialog", { name: "New product" });
  await product.getByLabel("Product", { exact: true }).fill("Biscuit");
  await product.getByLabel("Counted in").selectOption("Kilograms");
  await expect(product.getByLabel("Weight per piece (kg)")).toHaveCount(0);
  await product.getByLabel("Cost per kg", { exact: true }).fill("100");
  await product.getByLabel("Selling price per kg", { exact: true }).fill("200");
  await product.getByRole("button", { name: "Create" }).click();
  await expect(page.getByRole("row", { name: /Biscuit/ })).toContainText(/100\.00 per kg/);

  // Ten kg on the ticket, of which 9.5 arrive.
  await page.goto("/en/tickets");
  await page.locator("table").getByText("ahmed hassan", { exact: true }).click();
  const section = page.getByRole("region", { name: "Stock on this ticket" });
  await section.getByRole("button", { name: "Add stock" }).click();
  const form = page.getByRole("dialog", { name: "Add stock" });
  await form.getByRole("button", { name: "Add stock" }).click();
  await expect(form.getByText("Choose a product and enter")).toBeVisible();
  await pickFrom(page, form, "Product", "Biscuit");
  await expect(form.getByLabel("Cost per kg", { exact: true })).toHaveValue("100");
  await form.getByLabel("Quantity (kg)").fill("10");
  await page.screenshot({ path: info.outputPath("add-stock.png") });
  await form.getByRole("button", { name: "Add stock" }).click();
  await expect(section.getByText(/On the way · 10 kg left of 10 kg/)).toBeVisible();
  // The seeded shipment weighs 12.5 kg.
  await expect(page.getByText(/Loaded 22\.5 kg/)).toBeVisible();
  await section.getByRole("button", { name: "Confirm arrival" }).click();
  const arrival = page.getByRole("dialog", { name: "Confirm arrival" });
  await arrival.getByLabel("Quantity that arrived").fill("9.5");
  await expect(arrival.getByText("Missing: 0.5 kg")).toBeVisible();
  await arrival.getByRole("button", { name: "Confirm arrival" }).click();
  await expect(section.getByText(/In stock · 9\.5 kg left of 10 kg/)).toBeVisible();
  await page.screenshot({ path: info.outputPath("ticket.png") });

  // Old stock, which never had a ticket here.
  await page.goto("/en/dashboard");
  await page.getByRole("link", { name: "Stock", exact: true }).click();
  await page.getByRole("button", { name: "Add stock" }).click();
  await pickFrom(page, form, "Product", "Biscuit");
  await expect(form.getByRole("combobox", { name: "Came with" })).toContainText("No ticket");
  await form.getByLabel("Quantity (kg)").fill("2.5");
  await form.getByLabel("Cost per kg", { exact: true }).fill("80");
  await form.getByRole("button", { name: "Add stock" }).click();
  await expect(form).toHaveCount(0);
  await expect(page.getByRole("row", { name: /No ticket/ })).toContainText("2.5 kg");
  await expect(page.getByRole("row", { name: /ahmed hassan/ })).toContainText("9.5 kg");
  const weight = page.getByRole("region", { name: "In stock now" });
  await expect(weight).toContainText("12 kg");
  const badges = page.getByRole("list", { name: "Products in stock" }).getByRole("listitem");
  await expect(badges).toHaveCount(1);
  await expect(badges).toContainText("Biscuit");
  await expect(badges).toContainText("12 kg");
  await expect(badges).toContainText(/Cost: EGP.80\.00 – EGP.100\.00 per kg/);
  await expect(badges).toContainText(/Selling price: EGP.200\.00 per kg/);
  await page.screenshot({ path: info.outputPath("stock.png") });

  // Some of it expires; a loss entered by mistake can be taken back.
  await page.getByRole("row", { name: /ahmed hassan/ }).click();
  const drawer = page.getByRole("dialog").first();
  await drawer.getByRole("button", { name: "Record loss" }).click();
  const loss = page.getByRole("dialog", { name: "Record loss" });
  await loss.getByLabel("Quantity lost").fill("20");
  await loss.getByRole("button", { name: "Record loss" }).click();
  await expect(loss.getByText("Enter a quantity that is not more")).toBeVisible();
  await loss.getByLabel("Quantity lost").fill("4.5");
  await loss.getByRole("button", { name: "Record loss" }).click();
  const losses = drawer.getByRole("region", { name: "Losses" });
  await expect(losses.getByText("Expired · 4.5 kg")).toBeVisible();
  await expect(losses.getByText("Missing · 0.5 kg")).toBeVisible();
  await expect(page.getByText("7.5 kg", { exact: true })).toHaveCount(2); // the total and the badge
  await page.screenshot({ path: info.outputPath("drawer.png") });
  await losses.getByRole("button", { name: "Remove loss" }).last().click();
  await page.getByRole("button", { name: "Remove", exact: true }).click();
  await expect(losses.getByText("Expired · 4.5 kg")).toHaveCount(0);

  await drawer.getByRole("button", { name: "Edit", exact: true }).click();
  const edit = page.getByRole("dialog", { name: "Edit stock" });
  await edit.getByLabel("Quantity (kg)").fill("12");
  await edit.getByRole("button", { name: "Save changes" }).click();
  await expect(edit).toHaveCount(0);
  await expect(drawer.getByText("11.5 kg")).toBeVisible();

  const { items } = await (await api.get("/stock?state=available")).json();
  expect(items).toHaveLength(2);

  // On a phone, in Arabic.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/ar/stock");
  await expect(page.getByRole("heading", { name: "المخزون" })).toBeVisible();
  await expectNoSidewaysScroll(page);
  await page.screenshot({ path: info.outputPath("phone-ar-page.png") });
  await page.getByRole("button", { name: "إضافة مخزون" }).click();
  await page.screenshot({ path: info.outputPath("phone-ar.png") });
  expect(errors).toEqual([]);
});

test("goods for a customer are sold by the kg in their shipment, not from stock", async ({
  page,
}) => {
  const { api, email } = await seedCompany();
  await api.post("/customers", { data: { name: "Sami Ali" } });
  await api.post("/products", {
    data: { name: "Biscuit", unit: "kg", price: { amount: 20_000, currency: "EGP" } },
  });
  await signIn(page, email);
  await page.goto("/en/shipments");
  await page.getByRole("button", { name: "New shipment" }).click();
  const form = page.getByRole("dialog", { name: "New shipment" });
  await pickFrom(page, form, "Customer", "Sami Ali");
  await pickFrom(page, form, "Flight", /ahmed hassan/i);
  await form.getByRole("button", { name: "Add goods" }).click();
  await pickFrom(page, form, "Product", "Biscuit");
  const line = form.getByRole("group", { name: "Biscuit" });
  await line.getByLabel("Quantity (kg)").fill("2.5");
  await expect(line.getByLabel("Total weight (kg)")).toHaveCount(0);
  await expect(line.getByLabel("Selling price per kg (EGP)")).toHaveValue("200");
  await form.getByRole("button", { name: "Create", exact: true }).click();
  await expect(form).toHaveCount(0);
  await page.getByRole("button", { name: "Sami Ali", exact: true }).click();
  const goods = page.getByRole("dialog").first().getByRole("region", { name: "Goods" });
  await expect(goods.getByText(/2\.5 kg · EGP.200\.00 per kg/)).toBeVisible();
  await expect(goods.getByText(/EGP.500\.00/).first()).toBeVisible();
  const { meta } = await (await api.get("/stock")).json();
  expect(meta.total).toBe(0);
});
