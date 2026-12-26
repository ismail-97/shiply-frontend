import { expect, test } from "@playwright/test";
import { seedCompany, signIn } from "./helpers";

test("a return flight starts with the baggage of the first flight", async ({ page }) => {
  test.setTimeout(120_000);
  const company = await seedCompany();
  await signIn(page, company.email);
  await page.goto("/en/tickets");
  await page.getByRole("button", { name: "New ticket" }).click();
  const dialog = page.getByRole("dialog", { name: "New ticket" });

  const outbound = dialog.getByRole("group", { name: "Flight" });
  await outbound.getByLabel("Add baggage type").selectOption({ index: 1 });
  await outbound.getByLabel("Total pieces").fill("3");
  await dialog.getByRole("button", { name: "Add return flight" }).click();

  const back = dialog.getByRole("group", { name: "Return" });
  await expect(back.getByLabel("Total pieces")).toHaveValue("3");
  // It is a copy: the first flight keeps its own, and the return can change.
  await back.getByLabel("Total pieces").fill("2");
  await expect(
    dialog.getByRole("group", { name: "Outbound" }).getByLabel("Total pieces"),
  ).toHaveValue("3");
});

test("the return follows the first flight's baggage until it is edited", async ({ page }) => {
  test.setTimeout(120_000);
  const company = await seedCompany();
  await signIn(page, company.email);
  await page.goto("/en/tickets");
  await page.getByRole("button", { name: "New ticket" }).click();
  const dialog = page.getByRole("dialog", { name: "New ticket" });

  // Return first, baggage after: the return still gets it.
  await dialog.getByRole("button", { name: "Add return flight" }).click();
  const out = dialog.getByRole("group", { name: "Outbound" });
  const back = dialog.getByRole("group", { name: "Return" });
  await out.getByLabel("Add baggage type").selectOption({ index: 1 });
  await out.getByLabel("Total pieces").fill("4");
  await expect(back.getByLabel("Total pieces")).toHaveValue("4");

  // Once the return's own baggage is changed, it is left alone.
  await back.getByLabel("Total pieces").fill("2");
  await out.getByLabel("Total pieces").fill("5");
  await expect(back.getByLabel("Total pieces")).toHaveValue("2");
});
