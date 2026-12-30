import { expect, test } from "@playwright/test";
import { expectNoSidewaysScroll, seedCompany, signIn, watchErrors } from "./helpers";
import { sampleGoodsExport } from "./import-export";

const FILE = {
  name: "WhatsApp Chat with Hala Samir - Nour - 13.zip",
  mimeType: "application/zip",
  buffer: sampleGoodsExport(),
};

test("a WhatsApp export becomes a priced shipment", async ({ page }, info) => {
  test.setTimeout(120_000);
  const company = await seedCompany();
  await signIn(page, company.email);
  const errors = watchErrors(page);
  await page.goto("/en/shipments");
  await page.getByRole("button", { name: "Import from WhatsApp" }).click();
  await page.locator("input[type=file][accept*=zip]").setInputFiles(FILE);

  await page.getByRole("button", { name: "Preview" }).click();
  await expect(page.getByText(/Questions still without an answer/)).toBeVisible();

  const question = (title: string) => page.getByRole("group", { name: title });
  await page.getByLabel("New: Hala Samir").check();
  const amounts = question("What is each amount?").getByRole("listitem");
  await amounts.filter({ hasText: "عمولة" }).getByLabel("Fee").check();
  await amounts.filter({ hasText: "550" }).getByLabel("Price per kg").check();
  const flight = page.getByLabel("Flight", { exact: true });
  await flight.click();
  await page.getByRole("option", { name: /ahmed hassan\W+ - \W*10 Mar 2030/i }).click();
  await page.getByLabel('"ali" in the chat is').selectOption({ label: `Owner · ${company.email}` });
  await page.getByLabel('"Sami" in the chat is').selectOption("none");
  await page.screenshot({ path: info.outputPath("goods-questions.png"), fullPage: true });
  await page.getByRole("button", { name: "Preview" }).click();

  await expect(page.getByLabel("Weight (kg)")).toHaveValue("6.25");
  await page.getByRole("combobox", { name: "Category" }).selectOption({ label: "Clothes" });
  await expect(page.getByText(/The chat states .*4,435.*4,437\.50/)).toBeVisible();
  await page.getByRole("button", { name: "Add the difference" }).click();
  await expect(page.getByText(/Total:.*4,435/)).toBeVisible();
  // Pictures: one stays in the files section, the other becomes a message from its sender.
  const review = page.getByRole("group", { name: /^Chat \(/ }).getByRole("listitem");
  await expect(page.getByText(/Sent by Sami · \W*9 Dec 2026, 6:10\sAM/)).toBeVisible();
  await expect(review.filter({ hasText: "IMG-2.jpg" })).toHaveCount(0);
  await page.getByLabel("Where IMG-2.jpg goes").selectOption("chat");
  await expect(review.filter({ hasText: "IMG-2.jpg" })).toHaveCount(1);

  // Two messages of the same minute can swap places; others have no arrows.
  await expect(review.nth(3)).toContainText("20 قطعة");
  await review.nth(3).getByRole("button", { name: "Move down" }).click();
  await expect(review.nth(3)).toContainText("الحساب 4435");
  await review.nth(4).getByRole("button", { name: "Move up" }).click();
  await expect(review.nth(3)).toContainText("20 قطعة");
  await expect(review.nth(0).getByRole("button", { name: "Move up" })).toHaveCount(0);

  // Marking replies: pick one from the list, and a removed message takes its replies with it.
  const received = review.filter({ hasText: "received" });
  await received.getByRole("button", { name: "Reply to…" }).click();
  await page.getByRole("searchbox", { name: "Search the earlier messages" }).fill("4435");
  await page.getByRole("button", { name: /4435/ }).click();
  await expect(received.getByRole("button", { name: "Remove the reply link" })).toBeVisible();
  // The answer quotes that message too, so the message itself is the first match.
  await review
    .filter({ hasText: "الحساب 4435" })
    .first()
    .getByRole("button", { name: "Remove", exact: true })
    .click();
  await page
    .getByRole("dialog", { name: "Remove this?" })
    .getByRole("button", { name: "Remove" })
    .click();
  await expect(page.getByText(/Reply links cleared.*: 1/)).toBeVisible();
  await expect(received.getByRole("button", { name: "Remove the reply link" })).toHaveCount(0);
  await received.getByRole("button", { name: "Reply to the one above" }).click();
  await page.screenshot({ path: info.outputPath("goods-preview.png"), fullPage: true });
  await expectNoSidewaysScroll(page);
  await page.getByRole("button", { name: "Create", exact: true }).click();
  await expect(page.getByText("Everything was created.")).toBeVisible();

  await page.getByRole("button", { name: "Close" }).last().click();
  await page.getByRole("button", { name: "Hala Samir", exact: true }).click();
  const drawer = page.getByRole("dialog");
  await expect(drawer.getByText(/4,435/).first()).toBeVisible();
  await expect(drawer.getByRole("button", { name: "View IMG-1.jpg" })).toBeVisible();
  await expect(drawer.getByRole("button", { name: "View IMG-2.jpg" })).toHaveCount(0);
  // Several pictures open as a grid; one of them opens the carousel, which says who sent it.
  await drawer.getByRole("button", { name: "View IMG-1.jpg" }).click();
  const grid = page.getByRole("dialog", { name: "Pictures (2)" });
  await expect(grid.getByRole("button", { name: "View IMG-1.jpg" })).toBeVisible();
  await grid.getByRole("button", { name: "View IMG-3.jpg" }).click();
  await expect(
    page.getByRole("dialog", { name: "IMG-3.jpg" }).getByText(/Sent by Sami/),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(grid).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(grid).toHaveCount(0);
  await page.screenshot({ path: info.outputPath("imported-shipment.png") });
  await page.keyboard.press("Escape");
  await expect(drawer).toHaveCount(0);
  await page.getByRole("button", { name: /^Team chat: .*Hala Samir/ }).click();
  await expect(drawer.getByText("received", { exact: true })).toBeVisible();
  await expect(
    drawer
      .getByRole("listitem")
      .filter({ hasText: "received" })
      .getByRole("button", { name: "Go to the original message" }),
  ).toBeVisible();

  // The picture sent in the chat is a message of its own; the pictures of the record are one click away.
  await expect(drawer.getByRole("img", { name: "IMG-2.jpg" })).toBeAttached();
  await drawer.getByRole("button", { name: "Pictures" }).click();
  await expect(page.getByRole("dialog", { name: "Pictures (2)" })).toBeVisible();
  await page.keyboard.press("Escape");

  // Answering the picture quotes it with a thumbnail, not only the word "Attachment".
  const picture = drawer
    .getByRole("listitem")
    .filter({ has: page.getByRole("img", { name: "IMG-2.jpg" }) })
    .first();
  await picture.hover();
  await picture.getByRole("button", { name: /^Reply to/ }).click();
  await expect(drawer.getByText(/^Replying to/)).toBeVisible();
  await drawer.locator("textarea").fill("Nice one");
  await drawer.locator("textarea").press("Enter");
  const answer = drawer.getByRole("listitem").filter({ hasText: "Nice one" });
  await expect(
    answer.getByRole("button", { name: "Go to the original message" }).locator("img"),
  ).toBeAttached();

  // An owner can still link the messages of a chat that was imported without replies.
  const second = drawer.getByRole("listitem").filter({ hasText: "الوزن 6250" });
  await second.hover();
  await second.getByRole("button", { name: "Mark as a reply to…" }).click();
  await page.getByRole("searchbox", { name: "Search the earlier messages" }).fill("2350");
  await page.getByRole("button", { name: /2350/ }).click();
  const quote = second.getByRole("button", { name: "Go to the original message" });
  await expect(quote).toContainText("2350");
  await second.getByRole("button", { name: "Change the message it answers" }).click();
  await page.getByRole("button", { name: "Remove the reply link" }).click();
  await expect(quote).toHaveCount(0);
  await page.screenshot({ path: info.outputPath("imported-chat.png") });
  await page.keyboard.press("Escape");

  // The same export again: the customer and their shipment on the flight are found.
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Import from WhatsApp" }).click();
  await page.locator("input[type=file][accept*=zip]").setInputFiles(FILE);
  await page.getByLabel("Hala Samir (already saved)").check();
  await amounts.filter({ hasText: "عمولة" }).getByLabel("Do not add").check();
  await amounts.filter({ hasText: "550" }).getByLabel("Do not add").check();
  await flight.click();
  await page.getByRole("option", { name: /ahmed hassan\W+ - \W*10 Mar 2030/i }).click();
  await page.getByLabel('"ali" in the chat is').selectOption("none");
  await page.getByLabel('"Sami" in the chat is').selectOption("none");
  await page.getByRole("button", { name: "Preview" }).click();
  await expect(page.getByText(/already has a shipment on this flight/)).toBeVisible();
  expect(errors).toEqual([]);
});
