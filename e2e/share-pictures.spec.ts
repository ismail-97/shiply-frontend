import { expect, test, type Page } from "@playwright/test";
import { seedCompany, signIn } from "./helpers";

test.use({ viewport: { width: 390, height: 844 } });

const PIXEL = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

type Shares = { shares: string[][]; refuse: string | null };

/** Stands in for the phone's share menu: keeps what was sent, or refuses once. */
async function fakeShareMenu(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as Shares;
    w.shares = [];
    w.refuse = null;
    Object.assign(navigator, {
      canShare: () => true,
      share: async ({ files }: { files: File[] }) => {
        if (w.refuse) {
          const name = w.refuse;
          w.refuse = null;
          throw new DOMException("refused", name);
        }
        if (files.some((f) => f.size === 0)) throw new Error("empty file");
        w.shares.push(files.map((f) => f.name));
      },
    });
  });
}
const shares = (page: Page) => page.evaluate(() => (window as unknown as Shares).shares);
const refuseOnce = (page: Page, name: string) =>
  page.evaluate((n) => void ((window as unknown as Shares).refuse = n), name);

test("pictures of a shipment, and of a whole ticket leg, go to the share menu", async ({
  page,
}, info) => {
  test.setTimeout(120_000);
  const { api, email } = await seedCompany();
  const json = async (path: string, data?: object) => {
    const res = await (data ? api.post(path, { data }) : api.get(path));
    expect(res.ok(), `${path}: ${res.status()}`).toBeTruthy();
    return res.json();
  };
  const upload = async (targetId: string, fileName: string, targetType = "shipment") => {
    const { id, uploadUrl } = await json("/attachments", {
      ...{ targetType, targetId, fileName },
      ...{ contentType: "image/png", size: PIXEL.length },
    });
    // Not through `api`: storage refuses the sign-in header it adds.
    const put = await fetch(uploadUrl, {
      method: "PUT",
      headers: { "Content-Type": "image/png" },
      body: new Uint8Array(PIXEL),
    });
    expect(put.ok, await put.text()).toBeTruthy();
    await json(`/attachments/${id}/complete`, {});
  };
  const mona = (await json("/shipments")).items[0];
  const sami = await json("/customers", { name: "Sami Ali" });
  const second = await json("/shipments", { customerId: sami.id, ticketLegId: mona.leg.id });
  for (let i = 1; i <= 12; i++) await upload(mona.id, `mona-${i}.png`);
  await upload(second.id, "sami-1.png");

  await fakeShareMenu(page);
  await signIn(page, email);
  await page.goto("/en/shipments");
  await page.getByRole("button", { name: "Mona Adel", exact: true }).click();
  const drawer = page.getByRole("dialog").first();
  await drawer.getByRole("button", { name: "Share pictures" }).click();
  const picker = page.getByRole("dialog", { name: "Share pictures" });
  const send = picker.getByRole("button", { name: "Share pictures" });
  await expect(picker.getByText("12 selected")).toBeVisible();
  await page.screenshot({ path: info.outputPath("shipment.png"), animations: "disabled" });

  // The browser wants a fresh tap, or the person backs out: nothing is lost.
  await refuseOnce(page, "NotAllowedError");
  await send.click();
  await expect(picker.getByText("The pictures are ready. Tap share again.")).toBeVisible();
  await refuseOnce(page, "AbortError");
  await send.click();
  await expect(picker.getByText("12 selected")).toBeVisible();
  expect(await shares(page)).toEqual([]);

  // Ten fit in one share; the next tap sends the rest.
  await send.click();
  await expect(picker.getByText("2 left to share. Tap share again.")).toBeVisible();
  await send.click();
  await expect(picker.getByText("0 selected")).toBeVisible();
  await expect(send).toBeDisabled();
  const sent = await shares(page);
  expect(sent.map((s) => s.length)).toEqual([10, 2]);
  expect(new Set(sent.flat()).size).toBe(12);

  // Filtered or searched shipments share theirs together; without either there is no button.
  await page.goto("/en/shipments");
  await expect(page.getByRole("button", { name: "Sami Ali", exact: true })).toBeVisible();
  const header = page.locator("header").getByRole("button", { name: "Share pictures" });
  await expect(header).toHaveCount(0);
  await api.patch(`/shipments/${second.id}/status`, { data: { status: "prepared" } });
  await page.goto("/en/shipments?status=drafted,prepared");
  await header.click();
  await expect(picker.getByText("0 selected")).toBeVisible();
  await expect(
    picker.getByRole("checkbox", { name: /^(Mona|Sami) .*TK690 · .10 Mar 2030.$/ }),
  ).toHaveCount(2);
  await page.screenshot({ path: info.outputPath("filtered.png"), animations: "disabled" });
  await picker.getByRole("button", { name: "Close" }).click();
  await page.screenshot({ path: info.outputPath("header.png"), animations: "disabled" });
  await page.goto("/en/shipments?status=prepared");
  await header.click();
  await picker.getByRole("checkbox", { name: "Select all" }).check();
  await expect(picker.getByText("1 selected")).toBeVisible();
  await send.click();
  await expect(picker.getByText("0 selected")).toBeVisible();
  expect(await shares(page)).toEqual([["sami-1.png"]]);

  // On a ticket leg nothing is picked at first, and a customer is picked in one tap.
  await page.goto("/en/tickets");
  await page.getByText("ahmed hassan", { exact: true }).first().click();
  await page.getByRole("dialog").first().getByRole("button", { name: "Share pictures" }).click();
  await expect(picker.getByText("0 selected")).toBeVisible();
  await expect(send).toBeDisabled();
  await picker.getByRole("checkbox", { name: "Sami Ali" }).check();
  await expect(picker.getByText("1 selected")).toBeVisible();
  await page.screenshot({ path: info.outputPath("leg.png"), animations: "disabled" });
  await send.click();
  await expect(picker.getByText("0 selected")).toBeVisible();
  expect(await shares(page)).toEqual([["sami-1.png"]]);
  await picker.getByRole("checkbox", { name: "Select all" }).check();
  await expect(picker.getByText("13 selected")).toBeVisible();

  // The ticket's own files share their pictures too, all picked.
  const ticket = (await json("/tickets")).items[0];
  await upload(ticket.id, "ticket-1.png", "ticket");
  await page.goto("/en/tickets");
  await page.getByText("ahmed hassan", { exact: true }).first().click();
  // The innermost one: the flight's box has the files' own section in it.
  const files = drawer
    .locator("section")
    .filter({ has: page.getByRole("heading", { name: "Files", exact: true }) })
    .last();
  await files.getByRole("button", { name: "Share pictures" }).click();
  await expect(picker.getByText("1 selected")).toBeVisible();
  await send.click();
  await expect(picker.getByText("0 selected")).toBeVisible();
  expect(await shares(page)).toEqual([["ticket-1.png"]]);
  await picker.getByRole("button", { name: "Close" }).click();
  await files.scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath("ticket.png"), animations: "disabled" });
});

test("a browser that cannot share pictures shows no button", async ({ page }) => {
  const { email } = await seedCompany();
  await page.addInitScript(() => Object.assign(navigator, { canShare: undefined }));
  await signIn(page, email);
  await page.goto("/en/tickets");
  await page.getByText("ahmed hassan", { exact: true }).first().click();
  const drawer = page.getByRole("dialog");
  await expect(drawer.getByRole("button", { name: "Add files" })).toBeVisible();
  await expect(drawer.getByRole("button", { name: "Share pictures" })).toHaveCount(0);
});
