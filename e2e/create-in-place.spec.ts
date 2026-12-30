import { expect, test, type Locator, type Page } from "@playwright/test";
import { PASSWORD, expectNoSidewaysScroll, seedCompany, signIn, watchErrors } from "./helpers";

const pickFrom = async (page: Page, scope: Locator, label: string, option: string | RegExp) => {
  await scope.getByRole("combobox", { name: label, exact: true }).click();
  await page.getByRole("option", { name: option }).click();
};

test("everything a shipment needs is created from its own form", async ({ page }, info) => {
  test.setTimeout(150_000);
  const { email, api } = await seedCompany();
  const errors = watchErrors(page);
  await signIn(page, email);
  await page.goto("/en/shipments");
  await page.getByRole("button", { name: "New shipment" }).click();
  const form = page.getByRole("dialog", { name: "New shipment" });
  const create = (title: string) => page.getByRole("dialog", { name: title });
  const submit = (title: string) =>
    create(title).getByRole("button", { name: "Create", exact: true }).click();

  await form.getByRole("button", { name: "New customer" }).click();
  await create("New customer").getByLabel("Name", { exact: true }).fill("Huda Samir");
  await submit("New customer");
  await expect(create("New customer")).toHaveCount(0);
  // The shipment's own form was not sent along.
  await expect(form.getByRole("alert")).toHaveCount(0);
  await expect(form.getByRole("combobox", { name: "Customer" })).toHaveText("Huda Samir");

  // A new traveler comes with a ticket, which is what the shipment rides on.
  await form.getByRole("button", { name: "New traveler or ticket" }).click();
  const ticket = create("New traveler or ticket");
  await ticket.getByRole("button", { name: "New traveler" }).click();
  await create("New traveler").last().getByLabel("Name", { exact: true }).fill("Omar Fathy");
  await page.screenshot({ path: info.outputPath("traveler.png"), animations: "disabled" });
  await create("New traveler").last().getByRole("button", { name: "Create", exact: true }).click();
  await expect(ticket.getByRole("combobox", { name: "Traveler" })).toHaveText("Omar Fathy");
  await expect(ticket.getByRole("button", { name: "New flight" })).toBeVisible();
  await pickFrom(page, ticket, "Flight", /TK690/);
  await page.screenshot({ path: info.outputPath("ticket.png"), animations: "disabled" });
  await ticket.getByRole("button", { name: "Create", exact: true }).click();
  await expect(ticket).toHaveCount(0);
  await expect(form.getByRole("combobox", { name: "Flight" })).toContainText("Omar Fathy");

  await form.getByRole("button", { name: "Add item" }).click();
  await form.getByRole("button", { name: "New category" }).click();
  await create("New category").getByLabel("Name", { exact: true }).fill("Books");
  await submit("New category");
  const books = form.getByRole("group", { name: "Books" });
  await expect(books.getByRole("combobox", { name: "Category" })).toHaveValue(/.+/);
  // Unfinished rows cannot be folded away.
  await expect(books.getByRole("button", { name: "Done" })).toBeDisabled();
  await books.getByLabel("Weight (kg)").fill("2.5");
  await expect(books.getByLabel("Weight (kg)")).toBeVisible();
  // Adding another folds the finished one.
  await form.getByRole("button", { name: "Add item" }).click();
  await expect(books).toContainText("× 1 · 2.5 kg");
  await expect(form.getByLabel("Weight (kg)")).toHaveCount(1);
  await form
    .getByRole("group", { name: "Category" })
    .getByRole("button", { name: "Remove" })
    .click();
  await page
    .getByRole("dialog", { name: "Remove this?" })
    .getByRole("button", { name: "Remove" })
    .click();

  await form.getByRole("button", { name: "Add goods" }).click();
  await form.getByRole("button", { name: "New product" }).click();
  const product = create("New product");
  await product.getByLabel("Product", { exact: true }).fill("Honey");
  await product.getByLabel("Selling price per piece", { exact: true }).fill("30");
  await submit("New product");
  const honey = form.getByRole("group", { name: "Honey" });
  await expect(honey.getByLabel("Selling price per piece (EGP)")).toHaveValue("30");
  await honey.getByLabel("Quantity").fill("2");
  await honey.getByRole("button", { name: "Done" }).click();
  await expect(honey).toContainText("60.00");
  await honey.scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath("brief.png"), animations: "disabled" });
  await page.setViewportSize({ width: 390, height: 844 });
  await expectNoSidewaysScroll(page);
  await honey.scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath("brief-phone.png"), animations: "disabled" });
  await form.getByRole("button", { name: "Create", exact: true }).click();
  await expect(form).toHaveCount(0);

  const { items } = await (await api.get("/shipments?q=Huda")).json();
  expect(items).toMatchObject([
    {
      customer: { name: "Huda Samir" },
      leg: { travelerName: "Omar Fathy" },
      items: [{ categoryName: "Books", weightKg: 2.5 }],
      goods: [{ productName: "Honey", quantity: 2 }],
    },
  ]);
  // Books have no price yet, and the card says so.
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(page.locator("li", { hasText: "Huda Samir" }).getByText("No price")).toBeVisible();
  await page.screenshot({ path: info.outputPath("cards.png"), animations: "disabled" });
  expect(errors).toEqual([]);
});

test("an editor is offered only what they may create", async ({ page }) => {
  test.setTimeout(120_000);
  const company = await seedCompany();
  const { email, link } = await company.inviteEditor();
  await company.api.post("/invitations/register", {
    data: {
      token: new URL(link).searchParams.get("token"),
      fullName: "Sara Nabil",
      password: PASSWORD,
    },
  });
  await signIn(page, email);
  await page.goto("/en/shipments");
  await page.getByRole("button", { name: "New shipment" }).click();
  const form = page.getByRole("dialog", { name: "New shipment" });
  await expect(form.getByRole("button", { name: "New traveler or ticket" })).toBeVisible();
  await form.getByRole("button", { name: "Add item" }).click();
  await expect(form.getByRole("button", { name: /^New (customer|category|product)$/ })).toHaveCount(
    0,
  );
});
