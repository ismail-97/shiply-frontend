import { expect, test } from "@playwright/test";
import { expectNoSidewaysScroll, seedCompany, signIn, watchErrors } from "./helpers";

test.use({ viewport: { width: 390, height: 844 } });

const PIXEL = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);
const picture = (name: string) => ({ name, mimeType: "image/png", buffer: PIXEL });

test("files chosen while recording a payment are kept with it", async ({ page }, info) => {
  const { api, email } = await seedCompany();
  const [mona] = (await (await api.get("/shipments")).json()).items;
  const { lines } = await (await api.get(`/shipments/${mona.id}/price`)).json();
  const overrides = [{ categoryId: lines[0].categoryId, unit: "unit", amount: 100_00 }];
  await api.put(`/shipments/${mona.id}/pricing`, { data: { overrides } });

  const errors = watchErrors(page);
  await signIn(page, email);
  await page.goto("/en/shipments");
  await page.getByRole("button", { name: "Mona Adel", exact: true }).click();
  const drawer = page.getByRole("dialog").first();
  const openForm = () => drawer.getByRole("button", { name: "Record payment" }).click();
  const form = page.getByRole("dialog", { name: "Record payment" });
  const input = form.locator("input[type=file]:not([capture])");

  await openForm();
  await input.setInputFiles([picture("slip.png"), picture("wrong.png")]);
  await input.setInputFiles({
    ...{ name: "receipt.pdf", mimeType: "application/pdf" },
    buffer: Buffer.from("%PDF-1.4\n%%EOF"),
  });
  await input.setInputFiles({ name: "n.txt", mimeType: "text/plain", buffer: Buffer.from("no") });
  await expect(form.getByText(/^n\.txt: Only JPG/)).toBeVisible();
  await form.getByRole("button", { name: "Remove: wrong.png" }).click();
  await expect(form.getByRole("listitem")).toHaveCount(2);
  await form.getByLabel("Amount").fill("400");
  await form.getByRole("listitem").last().scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath("form.png"), animations: "disabled" });
  await expectNoSidewaysScroll(page);
  await form.getByRole("button", { name: "Record payment" }).click();
  await expect(form).toHaveCount(0);

  const payments = drawer.locator("section", {
    has: page.getByRole("heading", { name: "Payments", exact: true }),
  });
  await payments.getByRole("button", { name: "Files" }).click();
  const kept = page.getByRole("dialog").last();
  await expect(kept.getByRole("button", { name: "View slip.png" })).toBeVisible();
  await expect(kept.getByText("receipt.pdf")).toBeVisible();
  await page.screenshot({ path: info.outputPath("kept.png"), animations: "disabled" });
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(1);

  // A failed upload never records the payment twice.
  await page.route("**/attachments", (route) =>
    route.request().method() === "POST" ? route.abort() : route.fallback(),
  );
  await openForm();
  await form.getByLabel("Amount").fill("100");
  await input.setInputFiles(picture("late.png"));
  await form.getByRole("button", { name: "Record payment" }).click();
  await expect(page.getByText(/files weren't added: late\.png/)).toBeVisible();
  await expect(form).toHaveCount(0);
  await expect(payments.getByRole("listitem")).toHaveCount(2);
  expect(errors.filter((e) => !/Failed to load resource|ERR_FAILED/.test(e))).toEqual([]);
});
