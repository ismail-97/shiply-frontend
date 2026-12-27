import { expect, test } from "@playwright/test";
import { seedCompany, signIn } from "./helpers";

test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });

let company: Awaited<ReturnType<typeof seedCompany>>;
test.beforeAll(async () => {
  company = await seedCompany();
});

test("on a phone a tap opens a shipment and a long press moves it", async ({ page }, info) => {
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
  // On a phone the files can come from the camera; both ways to add one are icons.
  const camera = drawer.getByRole("button", { name: "Take photo" });
  await expect(camera).toBeVisible();
  await expect(camera).toHaveText("");
  await expect(drawer.getByRole("button", { name: "Add files" })).toHaveText("");
  await camera.scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath("files.png"), animations: "disabled" });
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

test("a lifted card follows the finger, steps one stage at a time and lands at once", async ({
  page,
}) => {
  const own = await seedCompany();
  await signIn(page, own.email);
  await page.goto("/en/shipments");
  const strip = page.locator("[data-board-strip]");
  const columns = page.locator("section[data-drop-status]");
  const name = { name: "Mona Adel", exact: true };
  const card = columns.nth(0).locator("li", { has: page.getByRole("button", name) });
  await expect(card).toBeVisible();
  const place = (await card.boundingBox())!;
  const cdp = await page.context().newCDPSession(page);
  const touch = (type: "touchStart" | "touchMove" | "touchEnd", x?: number, y?: number) =>
    cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: x === undefined ? [] : [{ x, y: y! }],
    });
  const scrolled = () => strip.evaluate((el) => el.scrollLeft);
  const start = { x: place.x + place.width / 2, y: place.y + 20 };
  const lift = async () => {
    await touch("touchStart", start.x, start.y);
    await expect(page.locator("body > li")).toBeVisible();
  };

  // The copy under the finger is where the finger is on the next frame, not trailing behind it.
  await lift();
  const ghost = page.locator("body > li");
  const before = (await ghost.boundingBox())!;
  await touch("touchMove", start.x + 100, start.y + 50);
  const after = await ghost.evaluate(
    (el) =>
      new Promise<number>((resolve) =>
        requestAnimationFrame(() =>
          requestAnimationFrame(() => resolve(el.getBoundingClientRect().x)),
        ),
      ),
  );
  expect(Math.abs(after - before.x - 100)).toBeLessThan(2);

  // Held at the edge, the board waits, then moves by exactly one column, and waits again.
  const step = await columns.evaluateAll(
    (all) => all[1].getBoundingClientRect().left - all[0].getBoundingClientRect().left,
  );
  // Every place the board comes to rest at, with how long it stayed there.
  const rests = strip.evaluate(
    (el) =>
      new Promise<{ at: number; ms: number }[]>((resolve) => {
        const seen: { at: number; ms: number }[] = [];
        const began = performance.now();
        let since = began;
        let last = el.scrollLeft;
        const look = () => {
          const now = performance.now();
          if (el.scrollLeft !== last || now - began > 2000) {
            if (now - since > 150) seen.push({ at: last, ms: now - since });
            last = el.scrollLeft;
            since = now;
          }
          if (now - began > 2000) resolve(seen);
          else requestAnimationFrame(look);
        };
        look();
      }),
  );
  await touch("touchMove", 380, start.y + 50);
  const stops = await rests;
  expect(stops.length).toBeGreaterThanOrEqual(2);
  stops.slice(0, 2).forEach((s, i) => expect(Math.abs(s.at - i * step)).toBeLessThan(3));
  expect(stops[0].ms).toBeGreaterThan(350);

  // Away from the edge it stops.
  await touch("touchMove", 200, start.y + 50);
  await page.waitForTimeout(700);
  const rest = await scrolled();
  await page.waitForTimeout(1200);
  expect(await scrolled()).toBe(rest);
  // Let go outside every column: nothing moves.
  await touch("touchMove", 200, 5);
  await expect(page.locator("[data-touch-over]")).toHaveCount(0);
  await touch("touchEnd");
  await expect(ghost).toHaveCount(0);
  await strip.evaluate((el) => el.scrollTo({ left: 0, behavior: "instant" }));
  await expect.poll(scrolled).toBe(0);

  const dropOnNext = async () => {
    const next = (await columns.nth(1).boundingBox())!;
    await lift();
    await touch("touchMove", next.x + 40, start.y + 50);
    await expect(columns.nth(1)).toHaveAttribute("data-touch-over", "");
    await touch("touchEnd");
  };
  // A refused move puts the card back; until the answer it is already in its new column.
  let answer = () => {};
  const waiting = new Promise<void>((resolve) => (answer = resolve));
  await page.route("**/shipments/*/status", async (route) => {
    await waiting;
    await route.fulfill({ status: 500, json: {} });
  });
  await dropOnNext();
  await expect(columns.nth(1).getByRole("button", name)).toBeVisible();
  await expect(columns.nth(0).getByRole("button", name)).toHaveCount(0);
  answer();
  await expect(columns.nth(0).getByRole("button", name)).toBeVisible();
  await expect(columns.nth(1).getByRole("button", name)).toHaveCount(0);
  await page.unroute("**/shipments/*/status");

  // An accepted one stays, also after the board is loaded again.
  const saved = page.waitForResponse((r) => r.url().endsWith("/status") && r.ok());
  await dropOnNext();
  await saved;
  await page.reload();
  await expect(columns.nth(1).getByRole("button", name)).toBeVisible();
  await expect(columns.nth(0).getByRole("button", name)).toHaveCount(0);
});
