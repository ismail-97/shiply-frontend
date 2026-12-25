import { expect, test } from "@playwright/test";
import { seedCompany, signIn } from "./helpers";

const PDF = Buffer.from(
  "%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF\n",
);

let company: Awaited<ReturnType<typeof seedCompany>>;
test.beforeAll(async () => {
  company = await seedCompany();
});

test("a PDF opens in a preview, and can still be downloaded", async ({ page }) => {
  await signIn(page, company.email);
  await page.goto("/en/shipments");
  await page.getByRole("button", { name: "Mona Adel", exact: true }).click();
  const drawer = page.getByRole("dialog");
  await expect(drawer.getByText("1 Nile St")).toBeVisible();

  await drawer
    .locator("input[type=file]:not([capture])")
    .setInputFiles({ name: "invoice.pdf", mimeType: "application/pdf", buffer: PDF });
  await expect(drawer.getByRole("button", { name: "Preview invoice.pdf" })).toBeVisible();

  // Preview shows the file in a frame, with a way to save it from there.
  await drawer.getByRole("button", { name: "Preview invoice.pdf" }).click();
  const preview = page.getByRole("dialog", { name: "invoice.pdf" });
  await expect(preview.locator("iframe")).toHaveAttribute("src", /inline/);
  await expect(preview.getByRole("link", { name: "Open in a new tab" })).toBeVisible();
  const [saved] = await Promise.all([
    page.waitForEvent("download"),
    preview.getByRole("button", { name: "Download" }).click(),
  ]);
  expect(saved.suggestedFilename()).toBe("invoice.pdf");
  await preview.getByRole("button", { name: "Close" }).click();
  await expect(preview).toHaveCount(0);

  // The name opens the preview too; the download button saves without opening anything.
  await drawer.getByText("invoice.pdf").click();
  await expect(page.getByRole("dialog", { name: "invoice.pdf" })).toBeVisible();
  await page.keyboard.press("Escape");
  const [direct] = await Promise.all([
    page.waitForEvent("download"),
    drawer.getByRole("button", { name: "Download invoice.pdf" }).click(),
  ]);
  expect(direct.suggestedFilename()).toBe("invoice.pdf");
  await expect(page.getByRole("dialog", { name: "invoice.pdf" })).toHaveCount(0);

  // The same two choices in a chat.
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: /^Team chat: .*Mona Adel/ }).click();
  const chat = page.getByRole("dialog");
  await chat
    .locator("input[type=file]:not([capture])")
    .setInputFiles({ name: "invoice.pdf", mimeType: "application/pdf", buffer: PDF });
  await chat.getByRole("button", { name: "Send" }).click();
  await expect(chat.getByRole("button", { name: "Download invoice.pdf" })).toBeVisible();
  await chat.getByRole("button", { name: "Preview invoice.pdf" }).click();
  await expect(page.getByRole("dialog", { name: "invoice.pdf" }).locator("iframe")).toBeVisible();
});
