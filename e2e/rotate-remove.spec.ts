import { expect, test, type Page } from "@playwright/test";
import { seedCompany, signIn } from "./helpers";

let company: Awaited<ReturnType<typeof seedCompany>>;
test.beforeAll(async () => {
  company = await seedCompany();
});

/** A wide picture: red on the left, blue on the right. */
async function widePicture(page: Page): Promise<Buffer> {
  const url = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 400;
    const context = canvas.getContext("2d")!;
    context.fillStyle = "red";
    context.fillRect(0, 0, 600, 400);
    context.fillStyle = "blue";
    context.fillRect(600, 0, 600, 400);
    return canvas.toDataURL("image/jpeg");
  });
  return Buffer.from(url.split(",")[1], "base64");
}

test("a picture is turned and saved, and a removed one leaves storage", async ({ page }, info) => {
  await signIn(page, company.email);
  await page.goto("/en/shipments");
  await page.getByRole("button", { name: "Mona Adel", exact: true }).click();
  const drawer = page.getByRole("dialog");
  await expect(drawer.getByText("1 Nile St")).toBeVisible();
  const buffer = await widePicture(page);
  await drawer
    .locator("input[type=file]")
    .setInputFiles(
      ["one.jpg", "two.jpg"].map((name) => ({ name, mimeType: "image/jpeg", buffer })),
    );
  await expect(drawer.getByRole("img", { name: "two.jpg" })).toBeVisible();
  await expect(drawer.getByRole("button", { name: "Add files" })).toBeEnabled();

  await drawer.getByRole("button", { name: "View one.jpg" }).click();
  const grid = page.getByRole("dialog", { name: /^Pictures \(/ });
  await page.screenshot({ path: info.outputPath("grid.png"), animations: "disabled" });
  await grid.getByRole("button", { name: "View one.jpg" }).click();
  const viewer = page.getByRole("dialog", { name: "one.jpg" });
  const picture = viewer.getByRole("img", { name: "one.jpg" });
  const shape = () =>
    picture.evaluate((i: HTMLImageElement) => [i.naturalWidth, i.naturalHeight].join("x"));
  await expect.poll(shape).toBe("1200x400");
  const before = (await picture.getAttribute("src"))!;
  expect((await page.request.get(before)).status()).toBe(200);

  // Cancel leaves it as it was.
  await viewer.getByRole("button", { name: "Rotate" }).click();
  await viewer.getByRole("button", { name: "Cancel" }).click();
  await expect(viewer.getByRole("button", { name: "Save" })).toHaveCount(0);

  await viewer.getByRole("button", { name: "Rotate" }).click();
  await page.screenshot({ path: info.outputPath("turned.png"), animations: "disabled" });
  const box = (await picture.boundingBox())!;
  expect(box.height).toBeGreaterThan(box.width);
  await page.setViewportSize({ width: 375, height: 740 });
  await page.screenshot({ path: info.outputPath("turned-phone.png"), animations: "disabled" });
  await page.setViewportSize({ width: 1280, height: 720 });
  await viewer.getByRole("button", { name: "Save" }).click();
  await expect(viewer.getByRole("button", { name: "Save" })).toHaveCount(0);
  await expect.poll(shape).toBe("400x1200");
  await page.screenshot({ path: info.outputPath("saved.png"), animations: "disabled" });
  // Clockwise: what was on the left is now on top.
  const src = (await picture.getAttribute("src"))!;
  const top = await page.evaluate(async (url) => {
    const bitmap = await createImageBitmap(await (await fetch(url, { cache: "no-store" })).blob());
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const context = canvas.getContext("2d")!;
    context.drawImage(bitmap, 0, 0);
    return [...context.getImageData(200, 100, 1, 1).data];
  }, src);
  expect(top[0]).toBeGreaterThan(200);
  expect(top[2]).toBeLessThan(60);
  // The old picture is gone from storage, not only hidden.
  expect((await page.request.get(before)).status()).toBe(404);

  await viewer.getByRole("button", { name: "Remove" }).click();
  const asking = page.getByRole("dialog", { name: "Remove this?" });
  await expect(asking.getByText(/one\.jpg will be deleted for good/)).toBeVisible();
  await asking.getByRole("button", { name: "Remove", exact: true }).click();
  await expect(viewer).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(drawer.getByRole("img", { name: "one.jpg" })).toHaveCount(0);
  await expect(drawer.getByText("Show removed")).toHaveCount(0);
  expect((await page.request.get(src)).status()).toBe(404);
});
