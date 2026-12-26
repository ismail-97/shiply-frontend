import { expect, test } from "@playwright/test";
import { seedCompany, signIn } from "./helpers";

// A made-up microphone, so a recording can be tried without one.
test.use({
  permissions: ["microphone"],
  launchOptions: {
    args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"],
  },
});

let company: Awaited<ReturnType<typeof seedCompany>>;
test.beforeAll(async () => {
  company = await seedCompany();
});

test("a computer offers no camera button, in the files or in the chat", async ({ page }) => {
  await signIn(page, company.email);
  await page.goto("/en/shipments");
  await page.getByRole("button", { name: "Mona Adel", exact: true }).click();
  const drawer = page.getByRole("dialog");
  await expect(drawer.getByText("1 Nile St")).toBeVisible();
  await expect(drawer.getByRole("button", { name: "Add files" })).toBeVisible();
  await expect(drawer.getByRole("button", { name: "Take photo" })).toHaveCount(0);

  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: /^Team chat: .*Mona Adel/ }).click();
  await expect(drawer.getByRole("button", { name: "Attach files" })).toBeVisible();
  await expect(drawer.getByRole("button", { name: "Take photo" })).toHaveCount(0);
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
