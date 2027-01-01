import { expect, test, type Locator } from "@playwright/test";
import { PASSWORD, expectNoSidewaysScroll, seedCompany, signIn, watchErrors } from "./helpers";

const top = async (of: Locator) => (await of.boundingBox())!.y;

test("notes stand before the chat, say who wrote them, and take messages from it", async ({
  page,
  browser,
}, info) => {
  test.setTimeout(120_000);
  const company = await seedCompany();
  const { api } = company;
  const { email, link } = await company.inviteEditor();
  const token = new URL(link).searchParams.get("token");
  await api.post("/invitations/register", {
    data: { token, fullName: "Sara Nabil", password: PASSWORD },
  });
  const team = await (await api.get("/shipments/assignee-options?q=Sara")).json();
  const mona = (await (await api.get("/shipments")).json()).items[0];
  await api.patch(`/shipments/${mona.id}`, {
    data: { assigneeIds: [team.items[0].id], notes: "Typed in the form" },
  });

  const errors = watchErrors(page);
  await signIn(page, company.email);
  await page.goto("/en/shipments");
  await page.getByRole("button", { name: "Mona Adel", exact: true }).click();
  const drawer = page.getByRole("dialog").first();
  const notes = drawer.getByRole("region", { name: "Notes" });
  const preview = drawer.getByRole("button", { name: /^Team chat: / });
  await expect(notes.getByRole("listitem")).toHaveText(["OwnerTyped in the form"]);
  expect(await top(notes)).toBeLessThan(await top(preview));

  await notes.getByRole("textbox", { name: "Write a note" }).fill("Gate code is 42");
  await notes.getByRole("button", { name: "Add note" }).click();
  const own = notes.getByRole("listitem").filter({ hasText: "Gate code is 42" });
  await expect(own).toContainText("Owner");
  await expect(own.getByRole("button", { name: "Move back to the chat" })).toHaveCount(0);

  // A teammate writes in the chat from a phone; the owner moves it to the notes.
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const sara = await context.newPage();
  await signIn(sara, email);
  await sara.goto("/en/shipments");
  await sara.getByRole("button", { name: "Mona Adel", exact: true }).click();
  await sara.getByRole("button", { name: /^Team chat: / }).click();
  const theirs = sara.getByRole("dialog").last();
  for (const text of ["Deliver before noon", "On my way"]) {
    await theirs.locator("textarea").fill(text);
    await theirs.locator("textarea").press("Enter");
    await expect(theirs.getByRole("listitem").filter({ hasText: text })).toBeVisible();
  }
  await sara.screenshot({ path: info.outputPath("phone-chat.png"), animations: "disabled" });

  await preview.click();
  const chat = page.getByRole("dialog").last();
  const message = chat.getByRole("listitem").filter({ hasText: "Deliver before noon" });
  await message.hover();
  await page.screenshot({ path: info.outputPath("chat.png"), animations: "disabled" });
  await message.getByRole("button", { name: "Move to notes" }).click();
  await expect(message).toHaveCount(0);
  await expect(chat.getByRole("listitem").filter({ hasText: "On my way" })).toBeVisible();
  await chat.getByRole("button", { name: "Close" }).click();

  const moved = notes.getByRole("listitem").filter({ hasText: "Deliver before noon" });
  await expect(moved).toContainText("Sara Nabil");
  await expect(moved).toContainText("Moved from the chat by Owner");
  await page.screenshot({ path: info.outputPath("notes.png"), animations: "disabled" });

  // It left the open chat on the phone too, and is in the notes there.
  await expect(theirs.getByRole("listitem").filter({ hasText: "Deliver" })).toHaveCount(0);
  await theirs.getByRole("button", { name: "Close" }).click();
  const onPhone = sara.getByRole("region", { name: "Notes" });
  await expect(onPhone).toContainText("Deliver before noon");
  // She may remove her own, not the owner's.
  await expect(onPhone.getByRole("button", { name: "Remove note" })).toHaveCount(1);
  await expectNoSidewaysScroll(sara);
  await sara.screenshot({ path: info.outputPath("phone-notes.png"), animations: "disabled" });

  await moved.getByRole("button", { name: "Move back to the chat" }).click();
  await expect(moved).toHaveCount(0);
  await preview.click();
  await expect(message).toBeVisible();
  await chat.getByRole("button", { name: "Close" }).click();
  await own.getByRole("button", { name: "Remove note" }).click();
  await page.getByRole("button", { name: "Remove", exact: true }).click();
  await expect(own).toHaveCount(0);
  await context.close();

  // A ticket has both as well, in the same order.
  await page.goto("/en/tickets");
  await page.locator("table").getByText("ahmed hassan", { exact: true }).click();
  await expect(notes).toContainText("No notes yet.");
  expect(await top(notes)).toBeLessThan(await top(preview));
  await preview.click();
  await chat.locator("textarea").fill("Seat 12A");
  await chat.locator("textarea").press("Enter");
  const seat = chat.getByRole("listitem").filter({ hasText: "Seat 12A" });
  await seat.hover();
  await seat.getByRole("button", { name: "Move to notes" }).click();
  await expect(seat).toHaveCount(0);
  await chat.getByRole("button", { name: "Close" }).click();
  await expect(notes.getByRole("listitem")).toContainText(["Seat 12A"]);
  await page.screenshot({ path: info.outputPath("ticket.png"), animations: "disabled" });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/ar/shipments");
  await page.getByRole("button", { name: "Mona Adel", exact: true }).click();
  await expect(drawer.getByRole("region", { name: "ملاحظات" })).toBeVisible();
  await expectNoSidewaysScroll(page);
  await page.screenshot({ path: info.outputPath("ar.png"), animations: "disabled" });
  expect(errors).toEqual([]);
});
