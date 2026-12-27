import { expect, test } from "@playwright/test";
import { PASSWORD, expectNoSidewaysScroll, seedCompany, signIn, watchErrors } from "./helpers";

test("assignees are picked on create, shown as circles, and decide what an editor sees", async ({
  page,
  browser,
}, info) => {
  test.setTimeout(60_000);
  const company = await seedCompany();
  for (const name of ["Omar Fathy", "Hala Samir", "Nour Ali"])
    await company.api.post("/customers", { data: { name } });
  const { email, link } = await company.inviteEditor();
  await company.api.post("/invitations/register", {
    data: {
      token: new URL(link).searchParams.get("token"),
      fullName: "Sara Nabil",
      password: PASSWORD,
    },
  });

  await signIn(page, company.email);
  const errors = watchErrors(page);
  await page.goto("/en/shipments");
  const card = (name: string) =>
    page.getByRole("listitem").filter({ has: page.getByRole("button", { name, exact: true }) });

  // Bulk: the same people on every one.
  await page.getByRole("button", { name: "New shipment" }).click();
  const dialog = page.getByRole("dialog", { name: "New shipment" });
  await dialog.getByRole("radio", { name: "Bulk create" }).check();
  await dialog.getByRole("combobox", { name: "Flight" }).click();
  await page.getByRole("option", { name: /ahmed hassan/i }).click();
  await dialog.getByRole("combobox", { name: "Customers" }).click();
  for (const name of ["Omar Fathy", "Hala Samir"]) await page.getByRole("option", { name }).click();
  await page.keyboard.press("Escape");
  await dialog.getByRole("combobox", { name: "Assignees" }).click();
  for (const name of ["Owner", "Sara Nabil"]) await page.getByRole("option", { name }).click();
  await page.keyboard.press("Escape");
  await page.screenshot({ path: info.outputPath("bulk.png") });
  await dialog.getByRole("button", { name: "Create 2 shipments" }).click();
  const both = "Assigned to Owner, Sara Nabil";
  await expect(card("Omar Fathy").getByRole("img", { name: both })).toHaveText("OSN");
  await expect(card("Hala Samir").getByRole("img", { name: both })).toBeVisible();

  // One at a time.
  await page.getByRole("button", { name: "New shipment" }).click();
  await dialog.getByRole("radio", { name: "One shipment" }).check();
  await dialog.getByRole("combobox", { name: "Customer", exact: true }).click();
  await page.getByRole("option", { name: "Nour Ali" }).click();
  await dialog.getByRole("combobox", { name: "Flight" }).click();
  await page.getByRole("option", { name: /ahmed hassan/i }).click();
  await dialog.getByRole("combobox", { name: "Assignees" }).click();
  await page.getByRole("option", { name: "Owner" }).click();
  await page.keyboard.press("Escape");
  await dialog.getByRole("button", { name: "Create", exact: true }).click();
  await expect(card("Nour Ali").getByRole("img", { name: "Assigned to Owner" })).toBeVisible();
  await page.screenshot({ path: info.outputPath("board.png") });

  const context = await browser.newContext();
  const editor = await context.newPage();
  await signIn(editor, email);
  await editor.goto("/en/shipments");
  await expect(editor.getByRole("button", { name: "Hala Samir", exact: true })).toBeVisible();
  await expect(editor.getByText("Nour Ali")).toHaveCount(0);
  await expect(editor.getByText("Mona Adel")).toHaveCount(0);
  await editor.getByRole("button", { name: "Omar Fathy", exact: true }).click();
  const drawer = editor.getByRole("dialog");
  await expect(drawer.getByRole("heading", { name: "Status history" })).toBeVisible();

  // The owner takes them off while they have it open.
  await page.getByRole("button", { name: "Omar Fathy", exact: true }).click();
  const detail = page.getByRole("dialog");
  await detail.getByRole("button", { name: "Edit", exact: true }).click();
  await detail.getByRole("button", { name: "Remove Sara Nabil" }).click();
  await detail.getByRole("button", { name: "Save" }).click();
  await expect(drawer.getByText(/you are not assigned to it/)).toBeVisible();
  await expect(drawer.getByRole("heading", { name: "Status history" })).toHaveCount(0);
  await editor.screenshot({ path: info.outputPath("taken-off.png") });
  await context.close();

  await page.goto("/ar/shipments");
  await expect(page.getByRole("img", { name: "المكلفون: Owner, Sara Nabil" })).toBeVisible();
  await expectNoSidewaysScroll(page);
  await page.screenshot({ path: info.outputPath("board-ar.png") });
  expect(errors).toEqual([]);
});
