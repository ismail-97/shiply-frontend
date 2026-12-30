import { expect, test } from "@playwright/test";
import { expectNoSidewaysScroll, seedCompany, signIn, watchErrors } from "./helpers";

test.use({ viewport: { width: 390, height: 844 } });

const PIXEL = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

test("each flight of a ticket has its own files, which can move to the other", async ({
  page,
}, info) => {
  test.setTimeout(120_000);
  const { api, email, airlineId } = await seedCompany();
  const json = async (path: string) => (await api.get(path)).json();
  const ticket = (await json("/tickets")).items[0];
  const back = await (
    await api.post("/flights", {
      data: {
        ...{ airlineId, flightNumber: "TK691", originCountry: "EG", originCity: "Cairo" },
        ...{ destinationCountry: "TR", destinationCity: "Istanbul" },
        ...{ departsAt: "2030-03-20T14:30", arrivesAt: "2030-03-20T15:45" },
      },
    })
  ).json();
  const [out] = ticket.legs;
  const legs = [{ id: out.id, flightId: out.flight.id }, { flightId: back.id }];
  expect((await api.patch(`/tickets/${ticket.id}`, { data: { legs } })).ok()).toBeTruthy();

  const errors = watchErrors(page);
  await signIn(page, email);
  await page.goto("/en/tickets");
  await page.getByText("ahmed hassan", { exact: true }).first().click();
  const drawer = page.getByRole("dialog").first();
  const flight = (number: string) =>
    drawer
      .locator("section")
      .filter({ has: page.getByRole("heading", { name: number }) })
      .last();
  const first = flight("TK690");
  const second = flight("TK691");
  await expect(first.getByText("No files yet.")).toBeVisible();
  await expect(first.getByRole("button", { name: "Move to another flight" })).toHaveCount(0);

  const add = (name: string, mimeType: string) => ({ name, mimeType, buffer: PIXEL });
  await first
    .locator("input[type=file]:not([capture])")
    .setInputFiles([add("out.png", "image/png"), add("back.png", "image/png")]);
  await first.locator("input[type=file]:not([capture])").setInputFiles({
    ...{ name: "ticket.pdf", mimeType: "application/pdf" },
    buffer: Buffer.from("%PDF-1.4\n%%EOF"),
  });
  await expect(first.getByText("ticket.pdf")).toBeVisible();
  await expect(first.getByRole("button", { name: /^View / })).toHaveCount(2);
  await expect(second.getByText("No files yet.")).toBeVisible();

  await first.getByRole("button", { name: "Move to another flight" }).click();
  const picker = page.getByRole("dialog", { name: "Move to another flight" });
  await expect(picker.getByText("TK691 · Cairo → Istanbul")).toBeVisible();
  const move = picker.getByRole("button", { name: "Move", exact: true });
  await expect(move).toBeDisabled();
  await picker.getByRole("checkbox", { name: "back.png" }).check();
  await picker.getByRole("checkbox", { name: "ticket.pdf" }).check();
  await page.screenshot({ path: info.outputPath("move.png"), animations: "disabled" });
  await move.click();
  await expect(picker).toHaveCount(0);
  await expect(second.getByText("ticket.pdf")).toBeVisible();
  await expect(second.getByRole("button", { name: "View back.png" })).toBeVisible();
  await expect(first.getByText("ticket.pdf")).toHaveCount(0);
  await expect(first.getByRole("button", { name: /^View / })).toHaveCount(1);
  await second.scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath("flights.png"), animations: "disabled" });
  await expectNoSidewaysScroll(page);
  expect(errors).toEqual([]);
});
