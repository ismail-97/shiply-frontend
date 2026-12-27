import { expect, test } from "@playwright/test";
import { expectNoSidewaysScroll, seedCompany, signIn, watchErrors } from "./helpers";
import { sampleExport } from "./import-export";

test("a WhatsApp export becomes a ticket after questions and a preview", async ({ page }, info) => {
  test.setTimeout(120_000);
  const company = await seedCompany();
  await signIn(page, company.email);
  const errors = watchErrors(page);
  await page.goto("/en/tickets");
  await page.getByRole("button", { name: "Import from WhatsApp" }).click();
  await page.locator("input[type=file][accept*=zip]").setInputFiles({
    name: "WhatsApp Chat with Salma.zip",
    mimeType: "application/zip",
    buffer: sampleExport(),
  });

  // Nothing is chosen for the person: going on without answers is refused.
  await page.getByRole("button", { name: "Preview" }).click();
  await expect(page.getByText(/Questions still without an answer/)).toBeVisible();

  // Only a matching record is offered, so the seeded traveler is not.
  await expect(page.getByText(/already saved/)).toHaveCount(0);

  const question = (title: string) => page.getByRole("group", { name: title });
  await page.getByLabel("New: Salma Nour").check();
  await question("Who is the traveler?").getByLabel("Yes").check();
  await page.getByLabel("Yes, it is correct").check();
  const amounts = question("What is each amount?").getByRole("listitem");
  await amounts.filter({ hasText: "كاش" }).getByLabel("Do not add").check();
  await amounts.filter({ hasText: "تيكيت" }).getByLabel("Ticket price").check();
  await amounts.filter({ hasText: "اكرامية" }).getByLabel("Other cost").check();
  await page.getByLabel("All of it").check();
  await page.getByLabel('"ali" in the chat is').selectOption({ label: `Owner · ${company.email}` });
  await page.getByLabel('"Sami" in the chat is').selectOption("none");
  await question("The agreement").getByLabel("Our pieces").selectOption("2");
  await page.screenshot({ path: info.outputPath("questions.png"), fullPage: true });
  await page.getByRole("button", { name: "Preview" }).click();

  await expect(page.getByLabel("Flight number")).toHaveValue("MS738");
  await page.getByLabel("Booking reference").fill("EDITED1");
  // The answer to the costs is the message right above it.
  const received = page
    .getByRole("group", { name: /^Chat \(/ })
    .getByRole("listitem")
    .filter({ hasText: "received" });
  await received.getByRole("button", { name: "Reply to the one above" }).click();
  await expect(received.getByRole("button", { name: "Remove the reply link" })).toBeVisible();
  await page.screenshot({ path: info.outputPath("preview.png"), fullPage: true });
  await expectNoSidewaysScroll(page);
  await page.getByRole("button", { name: "Create", exact: true }).click();
  await expect(page.getByText("Everything was created.")).toBeVisible();

  await page.screenshot({ path: info.outputPath("done.png") });
  await page.getByRole("button", { name: "Close" }).last().click();
  await page
    .getByRole("cell", { name: /^Salma Nour/ })
    .getByText("Salma Nour")
    .first()
    .click();
  const drawer = page.getByRole("dialog");
  await expect(drawer.getByText("EDITED1")).toBeVisible();
  await expect(drawer.getByText("اكرامية عامل", { exact: true })).toBeVisible();
  await expect(drawer.getByText("ticket.pdf")).toBeVisible();
  await page.screenshot({ path: info.outputPath("imported-ticket.png") });
  await page.keyboard.press("Escape");
  await expect(drawer).toHaveCount(0);
  await page.getByRole("button", { name: /^Team chat: Salma Nour/ }).click();
  await expect(drawer.getByText("received", { exact: true })).toBeVisible();
  await expect(drawer.getByText("Sami", { exact: true })).toBeVisible();
  await expect(drawer.getByText("Owner", { exact: true }).first()).toBeVisible();
  await expect(drawer.getByText(/from WhatsApp/).first()).toBeVisible();
  await expect(
    drawer
      .getByRole("listitem")
      .filter({ hasText: "received" })
      .getByRole("button", { name: "Go to the original message" }),
  ).toContainText("11000");
  await page.screenshot({ path: info.outputPath("imported-chat.png") });

  // The same export again: the traveler, flight and ticket are found, not made twice.
  await page.getByRole("button", { name: "Close" }).click();
  await page.getByRole("button", { name: "Import from WhatsApp" }).click();
  await page.screenshot({ path: info.outputPath("upload.png") });
  await page.locator("input[type=file][accept*=zip]").setInputFiles({
    name: "WhatsApp Chat with Salma.zip",
    mimeType: "application/zip",
    // Bigger than a proxy's usual 10 MB limit, as a chat with videos is.
    buffer: sampleExport([["video.mp4", Buffer.alloc(11 * 1024 * 1024)]]),
  });
  await expect(page.getByText(/Not imported.*video\.mp4/)).toBeVisible();
  await expect(page.getByLabel("Salma Nour (already saved)")).toBeVisible();
  await expect(
    page.getByText("This flight is already saved and will be used as it is."),
  ).toBeVisible();
  // Leaving half-way is confirmed first.
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Discard" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(errors).toEqual([]);
});
