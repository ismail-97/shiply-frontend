import { expect, test } from "@playwright/test";
import { PASSWORD, expectNoSidewaysScroll, seedCompany, signIn, watchErrors } from "./helpers";

test("the shipment drawer shows the newest message, marked until it is read", async ({
  page,
  browser,
}, info) => {
  const company = await seedCompany();
  const { api } = company;
  const { email, link } = await company.inviteEditor();
  const token = new URL(link).searchParams.get("token");
  await api.post("/invitations/register", {
    data: { token, fullName: "Sara Nabil", password: PASSWORD },
  });
  const team = await (await api.get("/shipments/assignee-options?q=Sara")).json();
  const mona = (await (await api.get("/shipments")).json()).items[0];
  await api.patch(`/shipments/${mona.id}`, { data: { assigneeIds: [team.items[0].id] } });

  const errors = watchErrors(page);
  await signIn(page, company.email);
  await page.goto("/en/shipments");
  await page.getByRole("button", { name: "Mona Adel", exact: true }).click();
  const drawer = page.getByRole("dialog").first();
  const preview = drawer.getByRole("button", { name: /^Team chat: / });
  await expect(preview).toContainText("No messages yet.");
  const items = drawer.getByRole("heading", { name: "Items" });
  expect((await preview.boundingBox())!.y).toBeLessThan((await items.boundingBox())!.y);

  // Someone else writes, from a phone, while the drawer is open.
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const sara = await context.newPage();
  await signIn(sara, email);
  await sara.goto("/en/shipments");
  await sara.getByRole("button", { name: "Mona Adel", exact: true }).click();
  await sara.getByRole("button", { name: /^Team chat: / }).click();
  const box = sara.getByRole("dialog").last().locator("textarea");
  const text = `The customer called: ${"please deliver it before noon ".repeat(6)}`.trim();
  await box.fill(text);
  await box.press("Enter");

  await expect(preview).toContainText("Sara Nabil");
  await expect(preview).toContainText(text);
  await expect(preview).toHaveAccessibleName(/1 unread messages$/);
  await page.screenshot({ path: info.outputPath("unread.png"), animations: "disabled" });

  // Opening it reads it.
  await preview.click();
  const chat = page.getByRole("dialog").last();
  await expect(chat.getByRole("listitem").filter({ hasText: text })).toBeVisible();
  await chat.getByRole("button", { name: "Close" }).click();
  await expect(preview).not.toHaveAccessibleName(/unread/);
  await page.screenshot({ path: info.outputPath("read.png"), animations: "disabled" });

  // The writer's own message is never unread, and a long one stays on its line.
  await sara.getByRole("dialog").last().getByRole("button", { name: "Close" }).click();
  const own = sara.getByRole("button", { name: /^Team chat: / });
  await expect(own).toContainText(text);
  await expect(own).not.toHaveAccessibleName(/unread/);
  await expectNoSidewaysScroll(sara);
  await sara.screenshot({ path: info.outputPath("phone.png"), animations: "disabled" });
  await context.close();
  expect(errors).toEqual([]);
});
