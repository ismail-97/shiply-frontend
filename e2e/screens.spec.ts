import { crc32, deflateSync } from "node:zlib";
import { expect, test } from "@playwright/test";
import { expectNoSidewaysScroll, seedCompany, signIn, watchErrors } from "./helpers";

const SCREENS = [
  "dashboard",
  "shipments",
  "flights",
  "tickets",
  "customers",
  "travelers",
  "categories",
  "goods",
  "stock",
  "orders",
  "airlines",
  "baggage-types",
  "pricing",
  "payments",
  "reports",
  "team",
  "settings",
];
// A 1x1 PNG.
const PIXEL = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==",
  "base64",
);

/** A plain grey picture of any size, to see how a large photo is shown. */
function picture(width: number, height: number): Buffer {
  const chunk = (type: string, data: Buffer) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0);
    body.copy(out, 4);
    out.writeUInt32BE(crc32(body), body.length + 4);
    return out;
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 0], 8); // 8-bit greyscale
  const rows = Buffer.alloc((width + 1) * height, 160);
  for (let y = 0; y < height; y++) rows[y * (width + 1)] = 0;
  return Buffer.concat([
    Buffer.from("89504e470d0a1a0a", "hex"),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(rows)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

let company: Awaited<ReturnType<typeof seedCompany>>;
test.beforeAll(async () => {
  company = await seedCompany();
});

for (const [lang, dir] of [
  ["en", "ltr"],
  ["ar", "rtl"],
  ["tr", "ltr"],
]) {
  test(`every screen renders in ${lang}`, async ({ page }, info) => {
    test.setTimeout(180_000);
    await signIn(page, company.email);
    const errors = watchErrors(page);
    for (const screen of SCREENS) {
      await test.step(screen, async () => {
        await page.goto(`/${lang}/${screen}`);
        await expect(page.locator("html")).toHaveAttribute("dir", dir);
        await expect(page.locator("main h1")).toBeVisible();
        await page.waitForLoadState("networkidle");
        await expect(page.locator("main [role=alert]")).toHaveCount(0);
        await expectNoSidewaysScroll(page);
        await page.screenshot({ path: info.outputPath(`${lang}-${screen}.png`), fullPage: true });
      });
    }
    expect(errors).toEqual([]);
  });
}

test("the main screens fit a phone", async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await signIn(page, company.email);
  for (const screen of ["shipments", "customers", "reports"]) {
    await page.goto(`/ar/${screen}`);
    await expect(page.locator("main h1")).toBeVisible();
    await page.waitForLoadState("networkidle");
    await page.screenshot({ path: info.outputPath(`phone-${screen}.png`), fullPage: true });
    await expectNoSidewaysScroll(page);
  }
});

test("a shipment opens with its file preview and live chat", async ({ page }, info) => {
  await signIn(page, company.email);
  const errors = watchErrors(page);
  await page.goto("/en/shipments");
  await page.getByRole("button", { name: "Mona Adel", exact: true }).click();
  const drawer = page.getByRole("dialog");
  await expect(drawer.getByText("1 Nile St")).toBeVisible();
  await expect(drawer.getByRole("heading").first()).toHaveText(
    /10 Mar 2030\W+ - \W*ahmed hassan\W+ - \W*Mona Adel/i,
  );
  // The drawer's heading is the only place the customer is named.
  await expect(drawer.getByText("Mona Adel")).toHaveCount(1);

  // Editing happens in the same panel.
  await drawer.getByRole("button", { name: "Edit", exact: true }).click();
  await expect(drawer.getByRole("button", { name: "Save" })).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(1);
  await page.screenshot({ path: info.outputPath("drawer-edit.png") });
  // The search box is inside the dropdown, and works inside the drawer.
  await drawer.getByRole("combobox", { name: "Customer" }).click();
  const list = page.getByRole("dialog", { name: "Customer" });
  await list.getByRole("searchbox").fill("Mona");
  await expect(list.getByRole("option", { name: "Mona Adel" })).toBeVisible();
  await page.screenshot({ path: info.outputPath("dropdown.png") });
  await list.getByRole("searchbox").press("Escape");
  await expect(list).toHaveCount(0);
  await expect(drawer.getByRole("button", { name: "Save" })).toBeVisible();
  for (const gone of ["Notes", "Delivery address", "Quantity"]) {
    await expect(drawer.getByLabel(gone)).toHaveCount(0);
  }
  await drawer.getByRole("button", { name: "Cancel" }).click();
  await expect(drawer.getByText("1 Nile St")).toBeVisible();

  // The pencils edit one section where it stands.
  await drawer.getByRole("button", { name: "Edit: Items" }).click();
  // Saved items are one line each until their own pencil opens them.
  await expect(drawer.getByText("× 10 · 12.5 kg")).toBeVisible();
  await expect(drawer.getByLabel("Quantity")).toHaveCount(0);
  await drawer.getByRole("button", { name: "Edit: Clothes · Shirts" }).click();
  await expect(drawer.getByLabel("Quantity")).toHaveValue("10");
  await expect(drawer.getByLabel("Delivery address")).toHaveCount(0);
  // Removing asks first.
  const ask = page.getByRole("dialog", { name: "Remove this?" });
  await drawer.getByRole("button", { name: "Remove", exact: true }).click();
  await page.screenshot({ path: info.outputPath("confirm-remove.png") });
  await ask.getByRole("button", { name: "Cancel" }).click();
  await expect(drawer.getByLabel("Quantity")).toHaveCount(1);
  await drawer.getByRole("button", { name: "Remove", exact: true }).click();
  await ask.getByRole("button", { name: "Remove" }).click();
  await expect(drawer.getByLabel("Quantity")).toHaveCount(0);
  await drawer.getByRole("button", { name: "Cancel" }).click();
  await drawer.getByRole("button", { name: "Edit: Items" }).click();
  await page.screenshot({ path: info.outputPath("edit-items.png") });
  await drawer.getByRole("button", { name: "Save" }).click();
  await expect(drawer.getByRole("button", { name: "Edit: Items" })).toBeVisible();
  await drawer.getByRole("button", { name: "Edit: Delivery" }).click();
  await expect(drawer.getByLabel("Delivery address")).toBeVisible();
  await expect(drawer.getByLabel("Quantity")).toHaveCount(0);
  await page.screenshot({ path: info.outputPath("edit-delivery.png") });
  await drawer.getByRole("button", { name: "Save" }).click();
  await expect(drawer.getByRole("button", { name: "Edit: Delivery" })).toBeVisible();
  await expect(drawer.getByText("1 Nile St")).toBeVisible();

  // Straight to storage and back: proves the upload, the preview and the page's content rules.
  await drawer
    .locator("input[type=file]:not([capture])")
    .setInputFiles({ name: "parcel.png", mimeType: "image/png", buffer: PIXEL });
  const preview = drawer.getByRole("img", { name: "parcel.png" });
  await expect(preview).toBeVisible();
  await expect.poll(() => preview.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBe(1);

  // A thumbnail opens a window that steps through the images.
  await drawer
    .locator("input[type=file]:not([capture])")
    .setInputFiles({ name: "label.png", mimeType: "image/png", buffer: PIXEL });
  await expect(drawer.getByRole("img", { name: "label.png" })).toBeVisible();
  await preview.hover();
  await page.screenshot({ path: info.outputPath("thumbnails.png") });
  // Several pictures open as a grid; one of them opens the carousel.
  await drawer.getByRole("button", { name: "View parcel.png" }).click();
  const grid = page.getByRole("dialog", { name: /^Pictures \(/ });
  await page.screenshot({ path: info.outputPath("grid.png") });
  await grid.getByRole("button", { name: "View parcel.png" }).click();
  const viewer = page.getByRole("dialog", { name: /\.png$/ });
  const first = await viewer.getByRole("heading").textContent();
  await page.screenshot({ path: info.outputPath("carousel.png") });
  await viewer.getByRole("button", { name: "Next image" }).click();
  await expect(viewer.getByRole("heading")).not.toHaveText(first!);
  await page.keyboard.press("ArrowLeft");
  await expect(viewer.getByRole("heading")).toHaveText(first!);

  // The pieces a picture shows are counted here and labelled on the picture.
  await viewer.getByLabel("Number of pieces").fill("12");
  await viewer.getByLabel("Number of pieces").press("Enter");
  await expect(viewer.getByText("12 Pieces")).toBeVisible();
  await viewer.getByLabel("Number of pieces").fill("1");
  await viewer.getByLabel("Number of pieces").press("Enter");
  await expect(viewer.getByText("1 Piece", { exact: true })).toBeVisible();
  await viewer.getByLabel("Number of pieces").fill("");
  await viewer.getByLabel("Number of pieces").press("Enter");
  await expect(viewer.getByText(/Pieces?$/)).toHaveCount(0);
  await viewer.getByLabel("Number of pieces").fill("12");
  await viewer.getByLabel("Number of pieces").press("Enter");
  await expect(viewer.getByText("12 Pieces")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(viewer).toHaveCount(0);
  await expect(grid.getByText("12 Pieces")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(grid).toHaveCount(0);
  await expect(drawer.getByText("12 Pieces")).toBeVisible();

  // Four thumbnails at most; the grid and the window still hold every image.
  await drawer
    .locator("input[type=file]:not([capture])")
    .setInputFiles(
      ["a.png", "b.png", "c.png"].map((name) => ({ name, mimeType: "image/png", buffer: PIXEL })),
    );
  const thumbnails = drawer.getByRole("button", { name: /^View .*\.png/ });
  await expect(drawer.getByText("+1", { exact: true })).toBeVisible();
  await expect(thumbnails).toHaveCount(4);
  await thumbnails.last().click();
  await expect(grid.getByRole("button", { name: /^View .*\.png/ })).toHaveCount(5);
  await grid
    .getByRole("button", { name: /^View .*\.png/ })
    .nth(3)
    .click();
  await expect(viewer.getByText("4 of 5")).toBeVisible();
  await viewer.getByRole("button", { name: "Next image" }).click();
  await expect(viewer.getByText("5 of 5")).toBeVisible();
  await expect(viewer.getByRole("img", { name: "parcel.png" })).toBeInViewport();
  await page.screenshot({ path: info.outputPath("carousel-last.png"), animations: "disabled" });
  await page.keyboard.press("Escape");
  await expect(viewer).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(grid).toHaveCount(0);

  // A computer has no camera button: only a phone does.
  await expect(drawer.getByRole("button", { name: "Take photo" })).toHaveCount(0);

  await expect(drawer.getByRole("textbox", { name: "Write a message" })).toHaveCount(0);
  await page.screenshot({ path: info.outputPath("shipment-drawer.png") });
  await page.keyboard.press("Escape");
  await expect(drawer).toHaveCount(0);

  // City names follow the screen's language.
  await page.goto("/ar/shipments");
  await page.getByRole("button", { name: "Mona Adel", exact: true }).click();
  await expect(drawer.getByText("اسطنبول")).toBeVisible();
  await expect(drawer.getByText("القاهرة")).toBeVisible();
  await expect(drawer.getByRole("heading").first()).toHaveText(
    /Mona Adel\W+ - \W*ahmed hassan\W+ - .*2030/i,
  );
  await page.screenshot({ path: info.outputPath("drawer-ar.png") });
  await page.goto("/en/shipments");

  await page.getByRole("button", { name: /^Team chat: .*Mona Adel/ }).click();
  const window = page.getByRole("dialog");
  const chat = window.locator("textarea");
  await chat.fill("Packed and ready");
  await chat.press("Enter");
  await expect(window.getByRole("listitem").getByText("Packed and ready")).toBeVisible();
  await chat.fill("Second one");
  await chat.press("Enter");
  await expect(window.getByText("Second one", { exact: true })).toBeVisible();
  // One date for the two of them.
  await expect(window.getByText(/^\W*\d{1,2} [A-Z][a-z]{2} \d{4}\W*$/)).toHaveCount(1);
  await page.screenshot({ path: info.outputPath("shipment-chat.png") });
  // Clicking inside the window must not open the card behind it.
  await window.getByText("Second one", { exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(1);
  expect(errors).toEqual([]);
});

test("a ticket has its own chat", async ({ page }, info) => {
  await signIn(page, company.email);
  const errors = watchErrors(page);
  await page.goto("/en/tickets");
  await page.getByRole("button", { name: /^Team chat: ahmed hassan/i }).click();
  const drawer = page.getByRole("dialog");
  const chat = drawer.locator("textarea");
  // One line is as tall as the round button beside it; a long message makes the box grow.
  const send = drawer.getByRole("button", { name: "Record a voice message" });
  const height = async (of: typeof chat) => (await of.boundingBox())!.height;
  expect(await height(chat)).toBe(await height(send));
  await chat.fill("line\n".repeat(6));
  expect(await height(chat)).toBeGreaterThan(100);
  await page.screenshot({ path: info.outputPath("ticket-chat-long.png") });
  await chat.fill("Seat confirmed");
  await chat.press("Enter");
  await expect(drawer.getByRole("listitem").getByText("Seat confirmed")).toBeVisible();

  // Files go with or without text: a picture shows in place, a document downloads.
  const attach = drawer.locator('input[type="file"]:not([capture])');
  await attach.setInputFiles({ name: "page.html", mimeType: "text/html", buffer: PIXEL });
  await expect(drawer.getByText("this type of file can't be sent", { exact: false })).toBeVisible();
  await attach.setInputFiles([
    { name: "seat.png", mimeType: "image/png", buffer: picture(2400, 1800) },
    { name: "clip.mp4", mimeType: "video/mp4", buffer: PIXEL },
    { name: "list.xlsx", mimeType: "", buffer: PIXEL },
    { name: "wrong.pdf", mimeType: "application/pdf", buffer: PIXEL },
  ]);
  await drawer.getByRole("button", { name: "Remove wrong.pdf" }).click();
  await page.getByRole("button", { name: "Remove", exact: true }).click();
  await expect(drawer.getByText("wrong.pdf")).toBeHidden();
  await attach.setInputFiles({ name: "cam.png", mimeType: "image/png", buffer: PIXEL });
  await expect(drawer.getByText("cam.png")).toBeVisible();
  await expect(drawer.getByRole("button", { name: "Take photo" })).toHaveCount(0);
  await drawer.getByRole("button", { name: "Send" }).click();

  const sent = drawer.getByRole("listitem").filter({ hasText: "list.xlsx" }).first();
  await expect(sent.getByRole("img", { name: "seat.png" })).toBeVisible();
  await expect(sent.locator("video")).toBeVisible();
  // A large photo is shown at a comfortable size, keeping its shape.
  const shown = sent.getByRole("img", { name: "seat.png" });
  await expect.poll(async () => (await shown.boundingBox())!.height).toBe(288);
  expect((await shown.boundingBox())!.width).toBe(384);
  await expect(drawer.getByRole("button", { name: "Remove list.xlsx" })).toBeHidden();
  await page.screenshot({ path: info.outputPath("ticket-chat.png") });
  await sent.getByRole("button", { name: "View seat.png" }).click();
  await page
    .getByRole("dialog", { name: /^Pictures \(/ })
    .getByRole("button", { name: "View seat.png" })
    .click();
  // Downloading saves the file and opens no tab.
  const viewer = page.getByRole("dialog", { name: "seat.png" });
  const saved = page.waitForEvent("download");
  await viewer.getByRole("button", { name: "Download seat.png" }).click();
  expect((await saved).suggestedFilename()).toBe("seat.png");
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: /^Pictures \(/ })).toHaveCount(0);
  for (const name of ["list.xlsx", "clip.mp4", "seat.png"]) {
    const next = page.waitForEvent("download");
    await sent.getByRole("button", { name: `Download ${name}` }).click();
    expect((await next).suggestedFilename()).toBe(name);
  }
  expect(page.context().pages()).toHaveLength(1);
  expect(errors).toEqual([]);
});
