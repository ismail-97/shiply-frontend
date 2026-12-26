import { expect, test } from "@playwright/test";
import { seedCompany, signIn } from "./helpers";

let company: Awaited<ReturnType<typeof seedCompany>>;
test.beforeAll(async () => {
  company = await seedCompany();
});

test("a message can be answered, and the answer quotes it", async ({ page }) => {
  await signIn(page, company.email);
  await page.goto("/en/shipments");
  await page.getByRole("button", { name: /^Team chat: .*Mona Adel/ }).click();
  const chat = page.getByRole("dialog");
  const box = chat.locator("textarea");

  await box.fill("Weighed it: 12 kg");
  await box.press("Enter");
  const first = chat.getByRole("listitem").filter({ hasText: "Weighed it: 12 kg" });
  await expect(first).toBeVisible();
  await box.fill("Second message");
  await box.press("Enter");
  await expect(chat.getByRole("listitem").filter({ hasText: "Second message" })).toBeVisible();

  // Choosing a message shows what is being answered, and can be called off.
  await first.hover();
  await first.getByRole("button", { name: /^Reply to/ }).click();
  await expect(chat.getByText(/^Replying to/)).toBeVisible();
  await expect(box).toBeFocused();
  await chat.getByRole("button", { name: "Cancel reply" }).click();
  await expect(chat.getByText(/^Replying to/)).toHaveCount(0);

  // Sending the answer quotes the first message and clears the reply bar.
  await first.getByRole("button", { name: /^Reply to/ }).click();
  await box.fill("Thanks, got it");
  await box.press("Enter");
  const answer = chat.getByRole("listitem").filter({ hasText: "Thanks, got it" });
  const quote = answer.getByRole("button", { name: "Go to the original message" });
  await expect(quote).toContainText("Weighed it: 12 kg");
  await expect(chat.getByText(/^Replying to/)).toHaveCount(0);

  // The quote leads back to the message it answers.
  await quote.click();
  // The original comes first on the page; the answer repeats its text in the quote.
  await expect(first.first()).toBeInViewport();

  // A reload keeps the quote.
  await page.reload();
  await page.getByRole("button", { name: /^Team chat: .*Mona Adel/ }).click();
  await expect(
    page
      .getByRole("dialog")
      .getByRole("listitem")
      .filter({ hasText: "Thanks, got it" })
      .getByRole("button", { name: "Go to the original message" }),
  ).toContainText("Weighed it: 12 kg");
});
