import { expect, test } from "@playwright/test";
import { seedCompany, signIn } from "./helpers";

test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });

let company: Awaited<ReturnType<typeof seedCompany>>;
test.beforeAll(async () => {
  company = await seedCompany();
});

test("on a phone a tap opens a shipment and a long press moves it", async ({ page }) => {
  await signIn(page, company.email);
  await page.goto("/en/shipments");
  const columns = page.locator("section[data-drop-status]");
  const card = page.locator("li", {
    has: page.getByRole("button", { name: "Mona Adel", exact: true }),
  });
  const source = columns.filter({ has: card });
  await expect(card).toBeVisible();
  const from = await source.getAttribute("data-drop-status");
  // Fixed to the column the card starts in; `source` follows the card.
  const origin = page.locator(`section[data-drop-status="${from}"]`);

  // A tap opens the drawer and moves nothing.
  const place = (await card.boundingBox())!;
  await page.touchscreen.tap(place.x + place.width / 2, place.y + place.height * 0.45);
  const drawer = page.getByRole("dialog");
  await expect(drawer.getByText("1 Nile St")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(drawer).toHaveCount(0);
  await expect(
    source.locator("li", { has: page.getByRole("button", { name: "Mona Adel" }) }),
  ).toHaveCount(1);

  // Holding lifts the card; the finger then carries it to the next column.
  const next = columns.nth(
    (await columns.evaluateAll(
      (all, f) => all.findIndex((c) => c.getAttribute("data-drop-status") === f),
      from,
    )) + 1,
  );
  const target = (await next.boundingBox())!;
  const cdp = await page.context().newCDPSession(page);
  const touch = (type: "touchStart" | "touchMove" | "touchEnd", x?: number, y?: number) =>
    cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: x === undefined ? [] : [{ x, y: y! }],
    });
  const start = { x: place.x + place.width / 2, y: place.y + 20 };
  const dropAt = { x: Math.min(target.x + 60, 370), y: target.y + 200 };
  await touch("touchStart", start.x, start.y);
  await page.waitForTimeout(600);
  for (let i = 1; i <= 10; i++)
    await touch(
      "touchMove",
      start.x + ((dropAt.x - start.x) * i) / 10,
      start.y + ((dropAt.y - start.y) * i) / 10,
    );
  await expect(next).toHaveAttribute("data-touch-over", "");
  await touch("touchEnd");

  await expect(drawer).toHaveCount(0);
  await expect(next.getByRole("button", { name: "Mona Adel", exact: true })).toBeVisible();
  await expect(origin.getByRole("button", { name: "Mona Adel", exact: true })).toHaveCount(0);
});
