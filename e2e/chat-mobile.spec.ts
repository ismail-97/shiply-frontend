import { expect, test } from "@playwright/test";
import { seedCompany, signIn } from "./helpers";

test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

let company: Awaited<ReturnType<typeof seedCompany>>;
test.beforeAll(async () => {
  company = await seedCompany();
});

// A one-pixel picture, enough to be taken as a photo.
const PIXEL = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

test("on a phone the composer is slim, a swipe answers and a photo comes from the camera", async ({
  page,
}) => {
  await signIn(page, company.email);
  await page.goto("/en/shipments");
  await page.getByRole("button", { name: /^Team chat: .*Mona Adel/ }).click();
  const chat = page.getByRole("dialog");
  const box = chat.locator("textarea");

  // Nothing written: the microphone. Something written: the arrow, with no word on it.
  await expect(chat.getByRole("button", { name: "Record a voice message" })).toBeVisible();
  await expect(chat.getByRole("button", { name: "Send" })).toHaveCount(0);
  await box.fill("Weighed it: 12 kg");
  await expect(chat.getByRole("button", { name: "Record a voice message" })).toHaveCount(0);
  const send = chat.getByRole("button", { name: "Send" });
  await expect(send).toHaveText("");
  expect((await box.boundingBox())!.width).toBeGreaterThan(200);
  await send.click();
  const first = chat.getByRole("listitem").filter({ hasText: "Weighed it: 12 kg" });
  await expect(first).toBeVisible();
  await expect(chat.getByRole("button", { name: "Record a voice message" })).toBeVisible();

  // There is no reply button on a phone; sliding the message answers it.
  await expect(first.getByRole("button", { name: /^Reply to/ })).toBeHidden();
  const cdp = await page.context().newCDPSession(page);
  const touch = (type: "touchStart" | "touchMove" | "touchEnd", x?: number, y?: number) =>
    cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: x === undefined ? [] : [{ x, y: y! }],
    });
  const at = (await first.boundingBox())!;
  const y = at.y + at.height / 2;
  // A short slide is not enough.
  await touch("touchStart", at.x + 20, y);
  for (let i = 1; i <= 4; i++) await touch("touchMove", at.x + 20 + i * 8, y);
  await touch("touchEnd");
  await expect(chat.getByText(/^Replying to/)).toHaveCount(0);
  // A long one is, once the first message has slid back.
  await page.waitForTimeout(400);
  await touch("touchStart", at.x + 20, y);
  for (let i = 1; i <= 10; i++) await touch("touchMove", at.x + 20 + i * 10, y);
  await touch("touchEnd");
  await expect(chat.getByText(/^Replying to/)).toBeVisible();
  await expect(box).toBeFocused();
  await box.fill("Got it");
  await chat.getByRole("button", { name: "Send" }).click();
  await expect(
    chat
      .getByRole("listitem")
      .filter({ hasText: "Got it" })
      .getByRole("button", { name: "Go to the original message" }),
  ).toContainText("Weighed it: 12 kg");

  // The camera is there on a phone: the photo waits next to the message.
  await chat
    .locator("input[capture]")
    .setInputFiles({ name: "camera.png", mimeType: "image/png", buffer: PIXEL });
  await expect(chat.getByText(/camera\.png|photo.*\.jpg/)).toBeVisible();
  await expect(chat.getByRole("button", { name: "Take photo" })).toBeVisible();
});
