import { expect, test } from "@playwright/test";
import { seedCompany, signIn } from "./helpers";

// A made-up webcam, so the live view can be tried without a camera.
test.use({
  permissions: ["camera"],
  launchOptions: {
    args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"],
  },
});

let company: Awaited<ReturnType<typeof seedCompany>>;
test.beforeAll(async () => {
  company = await seedCompany();
});

test("a computer's camera takes a photo for a shipment and for its chat", async ({ page }) => {
  await signIn(page, company.email);
  await page.goto("/en/shipments");
  await page.getByRole("button", { name: "Mona Adel", exact: true }).click();
  const drawer = page.getByRole("dialog");
  await expect(drawer.getByText("1 Nile St")).toBeVisible();

  // Files: the live view opens, the photo is taken, and it shows among the files.
  await drawer.getByRole("button", { name: "Take photo" }).first().click();
  const camera = page.getByRole("dialog", { name: "Take photo" });
  const capture = camera.getByRole("button", { name: "Capture" });
  await expect(capture).toBeEnabled();
  await capture.click();
  await expect(camera).toHaveCount(0);
  await expect(drawer.getByRole("img", { name: /^photo.*\.jpg$/ })).toBeVisible();

  // Chat: the photo waits next to the message until it is sent.
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: /^Team chat: .*Mona Adel/ }).click();
  const chat = page.getByRole("dialog");
  await chat.getByRole("button", { name: "Take photo" }).click();
  await page
    .getByRole("dialog", { name: "Take photo" })
    .getByRole("button", { name: "Capture" })
    .click();
  await expect(chat.getByText(/photo.*\.jpg/)).toBeVisible();
});

test("a voice message is recorded, sent and played in the chat", async ({ page }) => {
  await signIn(page, company.email);
  await page.goto("/en/shipments");
  await page.getByRole("button", { name: /^Team chat: .*Mona Adel/ }).click();
  const drawer = page.getByRole("dialog");

  await drawer.getByRole("button", { name: "Record a voice message" }).click();
  await expect(drawer.getByRole("timer")).toBeVisible();
  await page.waitForTimeout(1500);
  await drawer.getByRole("button", { name: "Stop and keep the recording" }).click();
  await expect(drawer.getByRole("timer")).toHaveCount(0);
  await expect(drawer.getByText(/voice-\d+\.weba/)).toBeVisible();
  await drawer.getByRole("button", { name: "Send" }).click();
  await expect(drawer.locator("audio")).toHaveCount(1);

  // A recording can be thrown away before it is kept.
  await drawer.getByRole("button", { name: "Record a voice message" }).click();
  await drawer.getByRole("button", { name: "Discard the recording" }).click();
  await expect(drawer.getByRole("timer")).toHaveCount(0);
  await expect(drawer.getByText(/voice-\d+\.weba/)).toHaveCount(0);
});
