import { expect, test } from "@playwright/test";
import { expectNoSidewaysScroll, seedCompany, signIn, watchErrors } from "./helpers";

test("reports count stock sold, lost and left, and the dashboard what orders owe", async ({
  page,
}, info) => {
  test.setTimeout(120_000);
  const { api, email } = await seedCompany();
  const errors = watchErrors(page);
  const send = async (path: string, data: object) => {
    const res = await api.post(path, { data });
    expect(res.ok(), `${path}: ${await res.text()}`).toBeTruthy();
    return res.json();
  };
  const [ticket] = (await (await api.get("/tickets")).json()).items;
  const [customer] = (await (await api.get("/customers")).json()).items;
  const money = { costAmount: 100_00, costCurrency: "EGP", paidShareAmount: 100_00 };
  const patched = await api.patch(`/tickets/${ticket.id}`, { data: money });
  expect(patched.ok(), await patched.text()).toBeTruthy();

  // 10 kg came on the ticket at 100 a kg, and 2 kg were here before.
  const { id: productId } = await send("/products", { name: "Biscuit", unit: "kg" });
  const lot = { productId, cost: { amount: 100_00, currency: "EGP" } };
  const legId = ticket.legs[0].id;
  const fresh = await send("/stock", { ...lot, ticketLegId: legId, quantity: 10 });
  await send(`/stock/${fresh.id}/arrive`, { quantity: 10 });
  const old = await send("/stock", { ...lot, ticketLegId: null, quantity: 2 });
  const order = (stockLotId: string, quantity: number) =>
    send("/orders", {
      customerId: customer.id,
      currency: "EGP",
      lines: [{ stockLotId, quantity, price: 200_00 }],
    });
  const pay = (id: string, amount: number) =>
    send(`/orders/${id}/payments`, { amount, currency: "EGP", rates: [], paidOn: "2030-04-01" });
  await pay((await order(fresh.id, 5)).id, 400_00);
  await order(fresh.id, 0.5);
  await send(`/stock/${fresh.id}/losses`, { quantity: 1, reason: "expired" });
  await pay((await order(old.id, 1)).id, 200_00);

  await signIn(page, email);
  const owed = page.getByRole("region", { name: "Orders to collect" });
  await expect(owed.getByRole("link", { name: /Unpaid/ })).toContainText(/EGP.100\.00/);
  const partly = owed.getByRole("link", { name: /Partially paid/ });
  await expect(partly).toContainText(/EGP.600\.00/);
  await owed.scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath("dashboard.png") });
  await partly.click();
  await expect(page).toHaveURL(/\/en\/orders\?status=partial$/);
  await expect(page.getByRole("combobox", { name: "State" })).toHaveValue("partial");
  await expect(page.getByRole("row", { name: /#\d/ })).toHaveCount(1);

  // 1,000 sold, less the ticket (100), what it cost (500) and what was lost (100).
  await page.goto("/en/reports");
  const month = page.getByRole("row", { name: /With unsold stock: 1/ });
  await expect(month).toContainText(/EGP.300\.00/);
  await expect(month).toContainText(/EGP.100\.00 lost/);
  await expect(month).toContainText(/Not final, unsold stock: EGP.400\.00/);
  await page.screenshot({ path: info.outputPath("months.png") });
  await page.getByRole("button", { name: "By trip" }).click();
  await page.getByRole("row", { name: /ahmed hassan/i }).click();
  const drawer = page.getByRole("dialog");
  await expect(drawer.getByText(/The profit is not final/)).toContainText(/EGP.400\.00/);
  await expect(drawer.getByRole("region", { name: "Stock" })).toContainText(
    /Biscuit 10 kg.*Sold 5 kg for EGP.1,000\.00 · Lost 1 kg · Left 4 kg · in unpaid orders 0\.5 kg/,
  );
  await page.screenshot({ path: info.outputPath("trip.png") });
  await page.keyboard.press("Escape");
  await expect(drawer).toHaveCount(0);

  // What came without a ticket is counted on its own.
  await page.getByRole("button", { name: "Stock without a ticket" }).click();
  await expect(page.getByRole("row", { name: /April 2030/ })).toContainText(/EGP.200\.00/);
  await expect(page.getByText("Unsold stock cost")).toBeVisible();
  await expect(page.getByRole("definition")).toHaveText([/EGP.100\.00/, /EGP.100\.00/]);
  await page.screenshot({ path: info.outputPath("loose.png") });

  // On a phone, in Arabic.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/ar/reports");
  await expect(page.getByText(/غير نهائي/).first()).toBeVisible();
  await expectNoSidewaysScroll(page);
  await page.getByRole("button", { name: "مخزون بدون تذكرة" }).click();
  await expect(page.getByText("الربح حتى الآن")).toBeVisible();
  await expectNoSidewaysScroll(page);
  await page.screenshot({ path: info.outputPath("phone-ar.png"), fullPage: true });
  expect(errors).toEqual([]);
});
