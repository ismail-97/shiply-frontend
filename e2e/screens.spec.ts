import { expect, test } from "@playwright/test";
import { expectNoSidewaysScroll, seedCompany, signIn, watchErrors } from "./helpers";

const SCREENS = [
  "dashboard",
  "shipments",
  "flights",
  "tickets",
  "customers",
  "travelers",
  "categories",
  "airlines",
  "baggage-types",
  "pricing",
  "payments",
  "reports",
  "team",
  "settings",
];
// A 1x1 PNG.
const PIXEL = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==",
  "base64",
);

let company: Awaited<ReturnType<typeof seedCompany>>;
test.beforeAll(async () => {
  company = await seedCompany();
});

for (const [lang, dir] of [
  ["en", "ltr"],
  ["ar", "rtl"],
  ["tr", "ltr"],
]) {
  test(`every screen renders in ${lang}`, async ({ page }, info) => {
    test.setTimeout(180_000);
    await signIn(page, company.email);
    const errors = watchErrors(page);
    for (const screen of SCREENS) {
      await test.step(screen, async () => {
        await page.goto(`/${lang}/${screen}`);
        await expect(page.locator("html")).toHaveAttribute("dir", dir);
        await expect(page.locator("main h1")).toBeVisible();
        await page.waitForLoadState("networkidle");
        await expect(page.locator("main [role=alert]")).toHaveCount(0);
        await expectNoSidewaysScroll(page);
        await page.screenshot({ path: info.outputPath(`${lang}-${screen}.png`), fullPage: true });
      });
    }
    expect(errors).toEqual([]);
  });
}

test("the main screens fit a phone", async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await signIn(page, company.email);
  for (const screen of ["shipments", "customers", "reports"]) {
    await page.goto(`/ar/${screen}`);
    await expect(page.locator("main h1")).toBeVisible();
    await page.waitForLoadState("networkidle");
    await page.screenshot({ path: info.outputPath(`phone-${screen}.png`), fullPage: true });
    await expectNoSidewaysScroll(page);
  }
});

test("a shipment opens with its file preview and live chat", async ({ page }, info) => {
  await signIn(page, company.email);
  const errors = watchErrors(page);
  await page.goto("/en/shipments");
  await page.getByRole("button", { name: "Mona Adel" }).click();
  const drawer = page.getByRole("dialog");
  await expect(drawer.getByText("1 Nile St")).toBeVisible();

  // Straight to storage and back: proves the upload, the preview and the page's content rules.
  await drawer
    .locator("input[type=file]")
    .setInputFiles({ name: "parcel.png", mimeType: "image/png", buffer: PIXEL });
  const preview = drawer.getByRole("img", { name: "parcel.png" });
  await expect(preview).toBeVisible();
  await expect.poll(() => preview.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBe(1);

  const chat = drawer.locator("textarea").last();
  await chat.fill("Packed and ready");
  await chat.press("Enter");
  await expect(drawer.getByText("Packed and ready", { exact: true })).toBeVisible();
  await page.screenshot({ path: info.outputPath("shipment-drawer.png") });
  expect(errors).toEqual([]);
});

test("a ticket has its own chat", async ({ page }, info) => {
  await signIn(page, company.email);
  const errors = watchErrors(page);
  await page.goto("/en/tickets");
  await page.getByRole("cell", { name: /^ahmed hassan/i }).click();
  const drawer = page.getByRole("dialog");
  const chat = drawer.locator("textarea").last();
  await chat.fill("Seat confirmed");
  await chat.press("Enter");
  await expect(drawer.getByText("Seat confirmed", { exact: true })).toBeVisible();
  await page.screenshot({ path: info.outputPath("ticket-drawer.png") });
  expect(errors).toEqual([]);
});
