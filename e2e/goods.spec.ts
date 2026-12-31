import { expect, test, type Locator, type Page } from "@playwright/test";
import { PASSWORD, expectNoSidewaysScroll, seedCompany, signIn, watchErrors } from "./helpers";

/** The value beside a label in the cost, sales and profit box. */
const figure = (scope: Locator, label: string) =>
  scope.locator("dl > div").filter({ has: scope.page().getByText(label, { exact: true }) });

const pickFrom = async (page: Page, scope: Locator, label: string, option: string | RegExp) => {
  await scope.getByRole("combobox", { name: label, exact: true }).click();
  await page.getByRole("option", { name: option }).click();
};

test("goods are listed once, then bought and resold in a shipment", async ({
  page,
  browser,
}, info) => {
  test.setTimeout(120_000);
  const company = await seedCompany();
  const { api } = company;
  await api.post("/customers", { data: { name: "Sami Ali" } });
  const { email, link } = await company.inviteEditor();
  await api.post("/invitations/register", {
    data: {
      token: new URL(link).searchParams.get("token"),
      fullName: "Sara Nabil",
      password: PASSWORD,
    },
  });
  const errors = watchErrors(page);
  await signIn(page, company.email);

  // The product list, from the sidebar.
  await page.getByRole("link", { name: "Goods", exact: true }).click();
  await page.getByRole("button", { name: "New product" }).click();
  const product = page.getByRole("dialog", { name: "New product" });
  await product.getByLabel("Product", { exact: true }).fill("Biscuit");
  await product.getByLabel("Cost per piece", { exact: true }).fill("10");
  await product.getByLabel("Currency: Cost per piece").selectOption("TRY");
  await product.getByLabel("Selling price per piece", { exact: true }).fill("20");
  await product.getByLabel("Weight per piece (kg)").fill("0.1");
  await page.screenshot({ path: info.outputPath("product.png") });
  await product.getByRole("button", { name: "Create" }).click();
  await expect(page.getByRole("cell", { name: "Biscuit" })).toBeVisible();
  expect((await api.post("/products", { data: { name: "Tea" } })).ok()).toBeTruthy();
  await page.screenshot({ path: info.outputPath("goods.png") });

  // Ten biscuits, bought at 10 TL and sold at 20 EGP.
  await page.goto("/en/shipments");
  await page.getByRole("button", { name: "New shipment" }).click();
  const form = page.getByRole("dialog", { name: "New shipment" });
  await pickFrom(page, form, "Customer", "Sami Ali");
  await pickFrom(page, form, "Flight", /ahmed hassan/i);
  await pickFrom(page, form, "Assignees", "Sara Nabil");
  await page.keyboard.press("Escape");
  await form.getByRole("button", { name: "Add goods" }).click();
  await pickFrom(page, form, "Product", "Biscuit");
  const line = form.getByRole("group", { name: "Biscuit" });
  await line.getByLabel("Quantity").fill("10");
  await expect(line.getByLabel("Total weight (kg)")).toHaveValue("1");
  await expect(line.getByLabel("Selling price per piece (EGP)")).toHaveValue("20");
  await expect(line.getByLabel("Cost per piece", { exact: true })).toHaveValue("10");
  // No rate, no profit, and no saving.
  await expect(figure(form, "Profit")).toContainText("—");
  await form.getByRole("button", { name: "Create", exact: true }).click();
  await expect(form.getByText("Enter the exchange rate.")).toBeVisible();
  await form.getByLabel("Rate: 1 TRY in EGP").fill("1.2");
  await expect(figure(form, "Total cost")).toContainText("120.00");
  await expect(figure(form, "Sales")).toContainText("200.00");
  await expect(figure(form, "Profit")).toContainText("80.00");
  await page.screenshot({ path: info.outputPath("new-shipment.png") });
  await form.getByRole("button", { name: "Create", exact: true }).click();
  await expect(form).toHaveCount(0);

  await page.getByRole("button", { name: "Sami Ali", exact: true }).click();
  const drawer = page.getByRole("dialog").first();
  const goods = drawer.getByRole("region", { name: "Goods" });
  await expect(goods.getByText("Biscuit")).toBeVisible();
  await expect(goods.getByRole("heading", { name: "Goods · 1 kg" })).toBeVisible();
  // The card carries the total too.
  await expect(page.locator("li", { hasText: "Sami Ali" }).getByText(/EGP.200\.00/)).toHaveCount(1);
  await expect(figure(goods, "Profit")).toContainText("80.00");
  await page.screenshot({ path: info.outputPath("drawer.png") });

  // Opening and saving changes nothing; a second product without a cost is flagged.
  await drawer.getByRole("button", { name: "Edit: Goods" }).click();
  await expect(drawer.getByLabel("Rate: 1 TRY in EGP")).toHaveValue("1.2");
  await expect(figure(drawer, "Profit")).toContainText("80.00");
  await drawer.getByRole("button", { name: "Add goods" }).click();
  // What is there already stays one line.
  await expect(drawer.getByRole("group", { name: "Biscuit" })).toContainText("× 10");
  await expect(drawer.getByRole("combobox", { name: "Product" })).toHaveCount(1);
  await page.screenshot({ path: info.outputPath("brief-goods.png") });
  await drawer.getByRole("combobox", { name: "Product" }).click();
  await page.getByRole("option", { name: "Tea" }).click();
  await drawer
    .getByRole("group", { name: "Tea" })
    .getByLabel("Selling price per piece (EGP)")
    .fill("50");
  await drawer.getByRole("button", { name: "Save" }).click();
  await expect(goods.getByText("Cost is missing")).toBeVisible();
  await expect(goods.getByText("Total cost: EGP")).toContainText("120.00");

  // An editor sees and sells the goods, but no costs.
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const editor = await context.newPage();
  await signIn(editor, email);
  await editor.goto("/en/shipments");
  await editor.getByRole("button", { name: "Sami Ali", exact: true }).click();
  const theirs = editor.getByRole("dialog").first();
  await expect(theirs.getByRole("region", { name: "Goods" }).getByText("Biscuit")).toBeVisible();
  await expect(theirs.getByText("Profit")).toHaveCount(0);
  await expect(theirs.getByText(/Total cost|Cost is missing|Cost per piece/)).toHaveCount(0);
  await theirs.getByRole("button", { name: "Edit: Goods" }).click();
  await expect(theirs.getByText("An owner or admin adds what the goods cost.")).toBeVisible();
  await expect(theirs.getByLabel("Cost per piece", { exact: true })).toHaveCount(0);
  await theirs.getByRole("button", { name: "Edit: Tea" }).click();
  await theirs.getByRole("group", { name: "Tea" }).getByLabel("Quantity").fill("2");
  await theirs.getByRole("button", { name: "Save" }).click();
  await expect(theirs.getByRole("region", { name: "Goods" }).getByText("× 2 ·")).toBeVisible();
  await context.close();

  // Their save kept the cost. After a payment only the cost can still be changed.
  await expect(goods.getByText("× 2 ·")).toBeVisible();
  await expect(goods.getByText("Total cost: EGP")).toContainText("120.00");
  const { items } = await (await api.get("/shipments?q=Sami")).json();
  const paid = await api.post(`/shipments/${items[0].id}/payments`, {
    data: { amount: 30_000, currency: "EGP", rates: [], paidOn: "2030-03-01" },
  });
  expect(paid.ok(), await paid.text()).toBeTruthy();
  await expect(drawer.getByRole("button", { name: "Edit: Goods" })).toHaveCount(0);
  await goods.getByRole("button", { name: "Change cost" }).last().click();
  const cost = page.getByRole("dialog", { name: "Change cost" });
  await cost.getByLabel("Cost per piece", { exact: true }).fill("30");
  await cost.getByRole("button", { name: "Save" }).click();
  // 200 + 100, minus 120 and 60.
  await expect(figure(goods, "Profit")).toContainText("120.00");

  await page.goto("/en/reports");
  await page.getByRole("button", { name: "By trip" }).click();
  await expect(page.getByRole("columnheader", { name: "Customer goods cost" })).toBeVisible();
  await expect(page.getByRole("row", { name: /ahmed hassan/ })).toContainText("180.00");

  // On a phone, in Arabic.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/ar/goods");
  await expect(page.getByRole("heading", { name: "البضائع" })).toBeVisible();
  await expect(page.getByRole("cell", { name: "Biscuit" })).toBeVisible();
  await expectNoSidewaysScroll(page);
  await page.goto("/ar/shipments");
  await page.getByRole("button", { name: "Mona Adel", exact: true }).click();
  await page.getByRole("button", { name: "تعديل: البضائع" }).click();
  await page.getByRole("button", { name: "إضافة بضاعة" }).click();
  await page.getByRole("combobox", { name: "المنتج" }).click();
  await page.getByRole("option", { name: "Biscuit" }).click();
  await page.getByRole("button", { name: "إضافة بضاعة" }).scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath("phone-ar.png") });
  expect(errors).toEqual([]);
});

test("a record's actions are buttons in its drawer, not a menu in the table", async ({
  page,
}, info) => {
  test.setTimeout(90_000);
  const { email, api } = await seedCompany();
  await signIn(page, email);
  const drawer = page.getByRole("dialog").first();
  const rowsWithMenus = page.locator("table button[aria-haspopup=menu]");

  await page.goto("/en/categories");
  await page.getByRole("cell", { name: "Clothes" }).click();
  await page.screenshot({ path: info.outputPath("category.png") });
  await drawer.getByRole("button", { name: "Edit", exact: true }).click();
  const edit = page.getByRole("dialog", { name: "Edit category" });
  await edit.getByLabel("Name").fill("Clothing");
  await edit.getByRole("button", { name: "Save" }).click();
  await expect(edit).toHaveCount(0);
  // The drawer is still there and shows the new name.
  await expect(drawer.getByRole("heading", { name: "Clothing" })).toBeVisible();
  await drawer.getByRole("button", { name: "Archive" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("cell", { name: "Clothing" })).toHaveCount(0);

  for (const [path, row] of [
    ["customers", "Mona Adel"],
    ["travelers", "ahmed hassan"],
    ["flights", "TK690"],
    ["tickets", "ahmed hassan"],
  ]) {
    await page.goto(`/en/${path}`);
    await expect(rowsWithMenus).toHaveCount(0);
    await page.locator("table").getByText(row, { exact: true }).first().click();
    await expect(drawer.getByRole("button", { name: "Edit", exact: true })).toBeVisible();
    await expect(drawer.getByRole("button", { name: "Archive" })).toBeVisible();
  }
  await page.screenshot({ path: info.outputPath("ticket.png") });

  // A shipment can be archived from the board too.
  await page.goto("/en/shipments");
  await page.getByRole("button", { name: "Mona Adel", exact: true }).click();
  await drawer.getByRole("button", { name: "Archive" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Mona Adel", exact: true })).toHaveCount(0);

  const invited = `editor-${Date.now()}@test.invalid`;
  await api.post("/team/invitations", { data: { email: invited, role: "editor" } });
  await page.goto("/en/team");
  await expect(rowsWithMenus).toHaveCount(0);
});
