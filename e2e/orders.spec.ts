import { expect, test, type Locator, type Page } from "@playwright/test";
import { PASSWORD, expectNoSidewaysScroll, seedCompany, signIn, watchErrors } from "./helpers";

const pickFrom = async (page: Page, scope: Locator, label: string, option: string | RegExp) => {
  await scope.getByRole("combobox", { name: label, exact: true }).click();
  await page.getByRole("option", { name: option }).click();
};

type Api = Awaited<ReturnType<typeof seedCompany>>["api"];
const send = async (api: Api, path: string, data: object) => {
  const res = await api.post(path, { data });
  expect(res.ok(), `${path}: ${await res.text()}`).toBeTruthy();
  return res.json();
};

/** Biscuits: 1 kg from before the system was used, and 10 kg that came on the ticket. */
async function seedStock(api: Api) {
  const product = await send(api, "/products", { name: "Biscuit", unit: "kg" });
  const [ticket] = (await (await api.get("/tickets")).json()).items;
  const lot = {
    productId: product.id,
    cost: { amount: 100_00, currency: "EGP" },
    price: { amount: 200_00, currency: "EGP" },
  };
  // The newer one is entered first: the order must still take the old one before it.
  const ticketLegId = ticket.legs[0].id;
  const fresh = await send(api, "/stock", { ...lot, ticketLegId, quantity: 10 });
  await send(api, `/stock/${fresh.id}/arrive`, { quantity: 10 });
  await send(api, "/stock", { ...lot, ticketLegId: null, quantity: 1 });
  await send(api, "/products", { name: "Perfume" });
}

test("an order takes the oldest stock, is changed, paid, partly returned and refunded", async ({
  page,
}, info) => {
  test.setTimeout(120_000);
  const { api, email } = await seedCompany();
  await seedStock(api);
  const errors = watchErrors(page);
  await signIn(page, email);
  await page.getByRole("link", { name: "Orders", exact: true }).click();
  await page.getByRole("button", { name: "New order" }).click();
  const form = page.getByRole("dialog", { name: "New order" });
  await form.getByRole("button", { name: "Create", exact: true }).click();
  await expect(form.getByText("Choose a customer, and give each product")).toBeVisible();
  await pickFrom(page, form, "Customer", "Mona Adel");
  await pickFrom(page, form, "Product", "Perfume");
  await expect(form.getByText("None of this product is in stock.")).toBeVisible();
  await form.getByRole("combobox", { name: "Product", exact: true }).click();
  await page.getByRole("option", { name: "Biscuit" }).click();

  // Five kg: the old kg first, the rest from the ticket.
  await expect(form.getByText("In stock: 11 kg")).toBeVisible();
  await expect(form.getByLabel("Selling price per kg (EGP)")).toHaveValue("200");
  const old = form.getByLabel(/^No ticket/);
  const fresh = form.getByLabel(/^ahmed hassan/);
  await form.getByLabel("Quantity (kg)").fill("5");
  await expect(old).toHaveValue("1");
  await expect(fresh).toHaveValue("4");
  await expect(form.getByText(/EGP.1,000\.00/)).toBeVisible();
  await form.getByLabel("Quantity (kg)").fill("12");
  await form.getByRole("button", { name: "Create", exact: true }).click();
  await expect(form.getByText("The quantity does not fit")).toBeVisible();
  // The person decides otherwise.
  await old.fill("0");
  await fresh.fill("5");
  await expect(form.getByLabel("Quantity (kg)")).toHaveValue("5");
  await page.screenshot({ path: info.outputPath("form.png") });
  await form.getByRole("button", { name: "Create", exact: true }).click();
  await expect(form).toHaveCount(0);
  const row = page.getByRole("row", { name: /Mona Adel/ });
  await expect(row).toContainText("Unpaid");
  await expect(row).toContainText("Biscuit 5 kg");

  // Not paid yet, so it can change; what it holds itself counts as free.
  await row.click();
  const drawer = page.getByRole("dialog").first();
  await drawer.getByRole("button", { name: "Edit", exact: true }).click();
  const edit = page.getByRole("dialog", { name: "Edit order" });
  await expect(edit.getByText("In stock: 11 kg")).toBeVisible();
  await expect(edit.getByLabel(/^ahmed hassan/)).toHaveValue("5");
  await edit.getByLabel("Quantity (kg)").fill("6");
  await expect(edit.getByLabel(/^No ticket/)).toHaveValue("1");
  await edit.getByRole("button", { name: "Save changes" }).click();
  await expect(edit).toHaveCount(0);
  const goods = drawer.getByRole("region", { name: "Goods" });
  await expect(goods.getByText(/^5 kg · /)).toBeVisible();
  await expect(goods.getByText(/^1 kg · /)).toBeVisible();

  await drawer.getByRole("button", { name: "Record payment" }).click();
  const pay = page.getByRole("dialog", { name: "Record payment" });
  await pay.getByRole("button", { name: "Pay the full balance" }).click();
  await expect(pay.getByLabel("Amount")).toHaveValue("1200");
  await pay.getByRole("button", { name: "Record payment" }).click();
  await expect(pay).toHaveCount(0);
  await expect(drawer.getByText("Paid", { exact: true }).first()).toBeVisible();
  await expect(drawer.getByRole("button", { name: "Edit", exact: true })).toHaveCount(0);

  // One kg of the ticket's comes back spoiled.
  await drawer.getByRole("button", { name: "Return goods" }).click();
  const back = page.getByRole("dialog", { name: "Return goods" });
  await back.getByLabel(/ahmed hassan/).fill("1");
  await back.getByRole("button", { name: "Return goods" }).click();
  await expect(back.getByRole("alert")).toContainText("Choose what happens to the goods");
  await back.getByLabel("What happens to the goods?").selectOption("Lost: Expired");
  await page.screenshot({ path: info.outputPath("return.png") });
  await back.getByRole("button", { name: "Return goods" }).click();
  await expect(back).toHaveCount(0);
  const returns = drawer.getByRole("region", { name: "Returns" });
  await expect(returns.getByText(/Lost: Expired/)).toBeVisible();
  await expect(goods.getByText("To give back")).toBeVisible();
  await page.screenshot({ path: info.outputPath("drawer.png") });

  await drawer.getByRole("button", { name: "Give money back" }).click();
  const refund = page.getByRole("dialog", { name: "Give money back" });
  await refund.getByRole("button", { name: "Give all of it back" }).click();
  await expect(refund.getByLabel("Amount")).toHaveValue("200");
  await refund.getByRole("button", { name: "Give money back" }).click();
  await expect(refund).toHaveCount(0);
  await expect(drawer.getByText(/Given back: EGP.200\.00/)).toBeVisible();
  await expect(drawer.getByRole("button", { name: "Give money back" })).toHaveCount(0);

  // The rest is cancelled, back to the stock.
  await drawer.getByRole("button", { name: "Cancel order" }).click();
  const cancel = page.getByRole("dialog", { name: "Cancel order" });
  await cancel.getByLabel("What happens to the goods?").selectOption("Back to the stock");
  await cancel.getByRole("button", { name: "Cancel order" }).click();
  await expect(cancel).toHaveCount(0);
  await expect(drawer.getByText("Cancelled", { exact: true })).toBeVisible();
  await expect(drawer.getByRole("button", { name: "Give money back" })).toBeVisible();
  const { items } = await (await api.get("/stock?state=available&sort=created")).json();
  expect(items.map((l: { remaining: number }) => l.remaining)).toEqual([9, 1]);

  await page.goto("/en/payments");
  await expect(page.getByRole("row", { name: /Order #1 · Mona Adel/ })).toHaveCount(2);
  await expect(page.getByRole("row", { name: /-EGP.200\.00/ })).toHaveCount(1);
  await page.screenshot({ path: info.outputPath("payments.png") });

  // On a phone, in Arabic.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/ar/orders");
  await expect(page.getByRole("heading", { name: "الطلبات" })).toBeVisible();
  await expectNoSidewaysScroll(page);
  await page.getByRole("button", { name: "طلب جديد" }).click();
  const arabic = page.getByRole("dialog", { name: "طلب جديد" });
  await pickFrom(page, arabic, "المنتج", "Biscuit");
  await arabic.getByLabel("الكمية (كجم)").fill("3");
  await expectNoSidewaysScroll(page);
  await page.screenshot({ path: info.outputPath("phone-ar.png") });
  expect(errors).toEqual([]);
});

test("orders are not for editors", async ({ page }) => {
  const { api, inviteEditor } = await seedCompany();
  const { email, link } = await inviteEditor();
  const token = new URL(link).searchParams.get("token");
  await api.post("/invitations/register", {
    data: { token, fullName: "Editor", password: PASSWORD },
  });
  await signIn(page, email);
  await expect(page.getByRole("link", { name: "Shipments", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Orders", exact: true })).toHaveCount(0);
  await page.goto("/en/orders");
  await expect(page).toHaveURL(/\/en\/dashboard$/);
});
