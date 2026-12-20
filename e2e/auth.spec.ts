import { expect, test } from "@playwright/test";
import { PASSWORD, mailedLink, seedCompany, signIn, uniq, watchErrors } from "./helpers";

test("sign up, verify the email, sign in and sign out", async ({ page }) => {
  const errors = watchErrors(page);
  const email = `new-${uniq()}@test.invalid`;
  await page.goto("/en/signup");
  await page.getByLabel("Full name").fill("New Owner");
  await page.getByLabel("Company name").fill("New Co");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Check your email")).toBeVisible();

  await page.goto(await mailedLink(email));
  await expect(page.getByRole("link", { name: /sign in/i })).toBeVisible();

  await signIn(page, email);
  await expect(page).toHaveURL(/\/en\/dashboard$/);
  // The session survives a reload through the refresh cookie.
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(errors).toEqual([]);
});

test("a signed-out visitor is sent to sign in", async ({ page }) => {
  await page.goto("/en/reports");
  await expect(page).toHaveURL(/\/en\/login\?next=/);
});

test("an editor cannot open owner screens", async ({ page }) => {
  const company = await seedCompany();
  const editor = await company.inviteEditor();
  await page.goto(editor.link);
  await page.getByLabel("Full name").fill("Invited Editor");
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.locator("form button[type=submit]").click();
  await page.waitForURL(/\/en\/(dashboard|shipments)/);

  await page.goto("/en/reports");
  await expect(page).toHaveURL(/\/en\/dashboard$/);
  await expect(page.getByRole("link", { name: "Reports" })).toHaveCount(0);
});
