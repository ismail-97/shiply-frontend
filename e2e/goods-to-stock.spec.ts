import { expect, test } from "@playwright/test";
import { expectNoSidewaysScroll, seedCompany, signIn, watchErrors } from "./helpers";

test("old goods become stock, and old stock gets its ticket", async ({ page }, info) => {
  test.setTimeout(120_000);
  const { api, email } = await seedCompany();
  const errors = watchErrors(page);
  const send = async (path: string, data: object) => {
    const res = await api.post(path, { data });
    expect(res.ok(), `${path}: ${await res.text()}`).toBeTruthy();
    return res.json();
  };
  const [ticket] = (await (await api.get("/tickets")).json()).items;
  const { id: productId } = await send("/products", { name: "Biscuit", unit: "kg" });
  const cost = { amount: 100_00, currency: "EGP" };

  // The old way: a customer called "goods", whose shipment was even marked as paid.
  const customer = await send("/customers", { name: "goods" });
  const shipment = await send("/shipments", {
    customerId: customer.id,
    ticketLegId: ticket.legs[0].id,
    goods: { currency: "EGP", lines: [{ productId, quantity: 10, price: 200_00, cost }] },
  });
  await api.patch(`/shipments/${shipment.id}/status`, { data: { status: "arrived" } });
  const pay = { amount: 500_00, currency: "EGP", rates: [], paidOn: "2030-04-01" };
  const payment = await send(`/shipments/${shipment.id}/payments`, pay);

  await signIn(page, email);
  await page.goto(`/en/shipments/${shipment.id}`);
  const goods = page.getByRole("region", { name: "Goods" });
  await goods.getByRole("button", { name: "Move to stock" }).click();
  const move = page.getByRole("dialog", { name: "Move to stock" });
  await expect(move.getByText(/Void its payments first/)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(move).toHaveCount(0);
  await send(`/payments/${payment.id}/void`, { reason: "Not sold" });
  await page.reload();

  // Part of it first.
  await goods.getByRole("button", { name: "Move to stock" }).click();
  await expect(move.getByLabel("Quantity (kg)")).toHaveValue("10");
  await expect(move.getByText(/it will be archived/)).toBeVisible();
  await move.getByLabel("Quantity (kg)").fill("11");
  await move.getByRole("button", { name: "Move to stock" }).click();
  await expect(move.getByText("This line has fewer goods than that.")).toBeVisible();
  await move.getByLabel("Quantity (kg)").fill("4");
  await expect(move.getByText(/it will be archived/)).toHaveCount(0);
  await page.screenshot({ path: info.outputPath("move.png") });
  await move.getByRole("button", { name: "Move to stock" }).click();
  await expect(move).toHaveCount(0);
  await expect(goods.getByText(/^6 kg · /)).toBeVisible();

  // Then the rest, from the list: the empty shipment is archived and its drawer closes.
  await page.goto("/en/shipments");
  await page.getByText("goods", { exact: true }).first().click();
  const drawer = page.getByRole("dialog").first();
  await drawer.getByRole("button", { name: "Move to stock" }).click();
  await page.screenshot({ path: info.outputPath("move-all.png") });
  await move.getByRole("button", { name: "Move to stock" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByText("goods", { exact: true })).toHaveCount(0);

  // Stock from before the system was used, linked to the ticket and taken off again.
  await send("/stock", { productId, ticketLegId: null, quantity: 2, cost });
  await page.goto("/en/stock");
  await expect(page.getByRole("row", { name: /ahmed hassan/ })).toHaveCount(2);
  await page.getByRole("row", { name: /No ticket/ }).click();
  const lot = page.getByRole("dialog").first();
  await lot.getByRole("button", { name: "Link to a ticket" }).click();
  const link = page.getByRole("dialog", { name: "Link to a ticket" });
  await expect(link.getByRole("button", { name: "Save changes" })).toBeDisabled();
  await link.getByRole("combobox", { name: "Came with" }).click();
  await page.getByRole("option", { name: /ahmed hassan/ }).click();
  await expect(link.getByText(/moves to that ticket's profit/)).toBeVisible();
  await page.screenshot({ path: info.outputPath("link.png") });
  await link.getByRole("button", { name: "Save changes" }).click();
  await expect(link).toHaveCount(0);
  await expect(lot.getByText(/ahmed hassan/)).toBeVisible();
  await lot.getByRole("button", { name: "Change ticket" }).click();
  const change = page.getByRole("dialog", { name: "Change ticket" });
  await expect(change.getByRole("combobox", { name: "Came with" })).toContainText("ahmed hassan");
  await page.keyboard.press("Escape");
  const { items } = await (await api.get(`/stock?ticketId=${ticket.id}`)).json();
  expect(items.map((l: { quantity: number }) => l.quantity).sort()).toEqual([2, 4, 6]);

  // On a phone, in Arabic.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/ar/stock");
  await page
    .getByRole("row", { name: /Biscuit/ })
    .first()
    .click();
  await page.getByRole("button", { name: "تغيير التذكرة" }).click();
  await expect(page.getByRole("dialog", { name: "تغيير التذكرة" })).toBeVisible();
  await expectNoSidewaysScroll(page);
  await page.screenshot({ path: info.outputPath("phone-ar.png") });
  expect(errors).toEqual([]);
});
