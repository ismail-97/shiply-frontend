import { expect, test } from "@playwright/test";
import { seedCompany, signIn } from "./helpers";

test("a long list scrolls inside its table, ten rows to a page", async ({ page }, info) => {
  test.setTimeout(120_000);
  const company = await seedCompany();
  for (let i = 1; i <= 12; i++) {
    const res = await company.api.post("/customers", { data: { name: `Customer ${i}` } });
    expect(res.ok()).toBeTruthy();
  }
  await signIn(page, company.email);
  await page.goto("/en/customers");
  await expect(page.getByText("1–10 of 13")).toBeVisible();
  await expect(page.getByRole("row")).toHaveCount(11); // the header and ten customers

  const table = page.locator("table").locator("xpath=..");
  await expect.poll(() => table.evaluate((e) => e.scrollHeight > e.clientHeight)).toBe(true);
  // The page itself does not scroll.
  const page_ = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  expect(page_).toBeLessThanOrEqual(0);
  await page.screenshot({ path: info.outputPath("scroll.png") });

  await table.evaluate((e) => e.scrollTo(0, e.scrollHeight));
  await expect(page.getByRole("columnheader").first()).toBeInViewport();
});
