import { expect, test } from "@playwright/test";
import { expectNoSidewaysScroll, seedCompany, signIn, watchErrors } from "./helpers";

test("a person's own picture shows in the menu and in the assignee circles", async ({
  page,
}, info) => {
  const { api, email } = await seedCompany();
  const { user } = await (await api.get("/auth/me")).json();
  const shipment = (await (await api.get("/shipments")).json()).items[0];
  const assigned = await api.patch(`/shipments/${shipment.id}`, {
    data: { assigneeIds: [user.id] },
  });
  expect(assigned.ok()).toBeTruthy();

  await signIn(page, email);
  const errors = watchErrors(page);
  await page.goto("/en/shipments");
  const account = page.getByRole("button", { name: "Account" });
  const circle = page.getByRole("img", { name: "Assigned to Owner" });
  await expect(circle).toHaveText("O");
  await expect(account).toHaveText("O");

  // Wide and large: it is cut to a small square before it is sent.
  const url = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1600;
    canvas.height = 800;
    const context = canvas.getContext("2d")!;
    context.fillStyle = "seagreen";
    context.fillRect(0, 0, 1600, 800);
    return canvas.toDataURL("image/png");
  });
  await account.click();
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("menuitem", { name: "Add profile picture" }).click();
  await (
    await chooser
  ).setFiles({
    name: "me.png",
    mimeType: "image/png",
    buffer: Buffer.from(url.split(",")[1], "base64"),
  });

  // At once, without loading the board again.
  const picture = circle.locator("img");
  await expect(picture).toBeVisible();
  await expect(account.locator("img")).toBeVisible();
  const size = () =>
    picture.evaluate((i: HTMLImageElement) => [i.naturalWidth, i.naturalHeight].join("x"));
  await expect.poll(size).toBe("256x256");
  await page.screenshot({ path: info.outputPath("board.png"), animations: "disabled" });

  // And from the server, for everyone else.
  await page.reload();
  await expect.poll(size).toBe("256x256");
  const [again] = (await (await api.get("/shipments")).json()).items;
  const stored = again.assignees[0].avatarUrl;
  expect((await page.request.get(stored)).status()).toBe(200);
  await page.goto("/ar/shipments");
  await expect(page.locator("[role=img] img")).toBeVisible();
  await expectNoSidewaysScroll(page);

  await page.goto("/en/shipments");
  await account.click();
  await page.screenshot({ path: info.outputPath("menu.png"), animations: "disabled" });
  await page.getByRole("menuitem", { name: "Remove profile picture" }).click();
  await expect(circle).toHaveText("O");
  await expect(account).toHaveText("O");
  expect((await page.request.get(stored)).status()).toBe(404);
  expect(errors).toEqual([]);
});
