import { expect, test } from "@playwright/test";
import { PASSWORD, expectNoSidewaysScroll, seedCompany, signIn } from "./helpers";

test("a long price and several assignees fit on a card, and items edit like goods", async ({
  page,
}, info) => {
  test.setTimeout(120_000);
  const { api, email, inviteEditor } = await seedCompany();
  for (const fullName of ["Sara Nabil", "Omar Fathy", "Ali Hassan", "Nour Adel"]) {
    const { link } = await inviteEditor();
    const token = new URL(link).searchParams.get("token");
    await api.post("/invitations/register", { data: { token, fullName, password: PASSWORD } });
  }
  const mona = (await (await api.get("/shipments")).json()).items[0];
  const { id: productId } = await (await api.post("/products", { data: { name: "Gold" } })).json();
  const team = await (await api.get("/shipments/assignee-options")).json();
  const saved = await api.patch(`/shipments/${mona.id}`, {
    data: {
      items: [],
      goods: { currency: "EGP", lines: [{ productId, quantity: 1, price: 1_234_567_850 }] },
      assigneeIds: team.items.map((a: { id: string }) => a.id),
    },
  });
  expect(saved.ok(), await saved.text()).toBeTruthy();
  await signIn(page, email);

  for (const [lang, width] of [
    ["en", 1280],
    ["ar", 1280],
    ["en", 390],
  ] as const) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(`/${lang}/shipments`);
    const card = page.locator("li", { hasText: "Mona Adel" });
    await expect(card.getByRole("img", { name: /Nour Adel/ })).toBeVisible();
    // Nothing sticks out of the card or lies on its neighbour.
    const spill = await card.evaluate((el) => {
      const box = el.getBoundingClientRect();
      return [...el.querySelectorAll("p, span, button")].filter((x) => {
        const r = x.getBoundingClientRect();
        return r.width > 0 && (r.left < box.left - 1 || r.right > box.right + 1);
      }).length;
    });
    expect(spill).toBe(0);
    await card.screenshot({ path: info.outputPath(`card-${lang}-${width}.png`) });
  }

  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/en/shipments");
    await page.getByRole("button", { name: "Mona Adel", exact: true }).click();
    const drawer = page.getByRole("dialog").first();
    await drawer.getByRole("button", { name: "Edit: Items" }).click();
    await drawer.getByRole("button", { name: "Add item" }).click();
    const row = drawer.getByRole("group", { name: "Category" });
    await expect(row.getByLabel("Description")).toBeVisible();
    await row.scrollIntoViewIfNeeded();
    await page.screenshot({ path: info.outputPath(`item-${width}.png`), animations: "disabled" });
    await expectNoSidewaysScroll(page);
  }
});
