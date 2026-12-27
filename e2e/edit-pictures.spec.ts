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

test("a picture is turned, cropped and saved, and a removed one leaves storage", async ({
  page,
}, info) => {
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
  // To the left: what was on the right is now on top.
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
  expect(top[2]).toBeGreaterThan(200);
  expect(top[0]).toBeLessThan(60);
  // The old picture is gone from storage, not only hidden.
  expect((await page.request.get(before)).status()).toBe(404);

  // Cropped by two corners, one with the mouse and one with the keyboard, to its upper part.
  await viewer.getByRole("button", { name: "Crop" }).click();
  const drag = async (name: string, dx: number, dy: number) => {
    const at = (await viewer.getByRole("button", { name }).boundingBox())!;
    const [x, y] = [at.x + at.width / 2, at.y + at.height / 2];
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + dx, y + dy, { steps: 5 });
    await page.mouse.up();
  };
  const shown = (await picture.boundingBox())!;
  // From a tenth inside the edges to the very corner, and past it: it stops there.
  await drag("Corner 1", -shown.width, -shown.height);
  await viewer.getByRole("button", { name: "Corner 4" }).focus();
  for (let i = 0; i < 8; i++) await page.keyboard.press("ArrowRight");
  for (let i = 0; i < 20; i++) await page.keyboard.press("ArrowUp");
  await page.screenshot({ path: info.outputPath("crop.png"), animations: "disabled" });
  await page.setViewportSize({ width: 375, height: 740 });
  await page.screenshot({ path: info.outputPath("crop-phone.png"), animations: "disabled" });
  await page.setViewportSize({ width: 1280, height: 720 });
  await viewer.getByRole("button", { name: "Save" }).click();
  await expect(viewer.getByRole("button", { name: "Save" })).toHaveCount(0);
  // The whole width, and half of the height.
  await expect.poll(shape).toBe("400x600");
  expect((await page.request.get(src)).status()).toBe(404);
  const cropped = (await picture.getAttribute("src"))!;

  await viewer.getByRole("button", { name: "Remove" }).click();
  const asking = page.getByRole("dialog", { name: "Remove this?" });
  await expect(asking.getByText(/one\.jpg will be deleted for good/)).toBeVisible();
  await asking.getByRole("button", { name: "Remove", exact: true }).click();
  await expect(viewer).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(drawer.getByRole("img", { name: "one.jpg" })).toHaveCount(0);
  await expect(drawer.getByText("Show removed")).toHaveCount(0);
  expect((await page.request.get(cropped)).status()).toBe(404);
});
