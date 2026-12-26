import { expect, test } from "@playwright/test";
import { seedCompany, signIn, watchErrors } from "./helpers";

test("a saved flight number fills in a new flight, except its dates", async ({ page }, info) => {
  test.setTimeout(120_000);
  const company = await seedCompany();
  const errors = watchErrors(page);
  await signIn(page, company.email);
  await page.goto("/en/flights");

  // Templates are kept in a section of the page itself.
  await page.getByRole("button", { name: "Flight templates" }).click();
  await page.getByRole("button", { name: "New template" }).click();
  const tpl = page.getByRole("dialog", { name: "New template" });
  await tpl.getByRole("combobox", { name: "Airline" }).click();
  await page.getByRole("option", { name: "Turkish" }).click();
  await tpl.getByLabel("Flight number").fill("tk 691");
  const from = tpl.getByRole("group", { name: "From" });
  await from.getByLabel("Country").selectOption("TR");
  await from.getByLabel("City").fill("Istanbul");
  const to = tpl.getByRole("group", { name: "To" });
  await to.getByLabel("Country").selectOption("EG");
  await to.getByLabel("City").fill("Cairo");
  await tpl.getByLabel("Departure time").fill("23:10");
  await tpl.getByLabel("Arrival time").fill("01:20");
  await tpl.getByLabel("Arrives", { exact: true }).selectOption("1");
  await tpl.getByRole("button", { name: "Create" }).click();
  await expect(page.getByRole("cell", { name: "TK691 Turkish" })).toBeVisible();
  await expect(page.getByText("23:10 → 01:20 (+1)")).toBeVisible();

  // A taken number is refused.
  await page.getByRole("button", { name: "New template" }).click();
  await tpl.getByRole("combobox", { name: "Airline" }).click();
  await page.getByRole("option", { name: "Turkish" }).click();
  await tpl.getByLabel("Flight number").fill("TK691");
  await from.getByLabel("Country").selectOption("TR");
  await from.getByLabel("City").fill("Istanbul");
  await to.getByLabel("Country").selectOption("EG");
  await to.getByLabel("City").fill("Cairo");
  await tpl.getByLabel("Departure time").fill("10:00");
  await tpl.getByLabel("Arrival time").fill("11:00");
  await tpl.getByRole("button", { name: "Create" }).click();
  await expect(tpl.getByText("This flight number is already saved.")).toBeVisible();
  await tpl.getByRole("button", { name: "Cancel" }).click();

  // A new flight: type a few characters, pick the saved number.
  await page.getByRole("button", { name: "New flight" }).click();
  const flight = page.getByRole("dialog", { name: "New flight" });
  await flight.getByRole("combobox", { name: "Flight number" }).fill("tk69");
  await page.screenshot({ path: info.outputPath("picker.png") });
  await page.getByRole("option", { name: /TK691/ }).click();

  await expect(flight.getByRole("combobox", { name: "Airline" })).toHaveText("Turkish");
  await expect(flight.getByLabel("Flight number")).toHaveValue("TK691");
  await expect(flight.getByRole("group", { name: "From" }).getByLabel("City")).toHaveValue(
    "Istanbul",
  );
  await expect(flight.getByRole("group", { name: "To" }).getByLabel("City")).toHaveValue("Cairo");
  await expect(flight.getByLabel("Departure time")).toHaveValue("23:10");
  await expect(flight.getByLabel("Arrival time")).toHaveValue("01:20");
  // Dates are left for the person, and the arrival follows the departure.
  await expect(flight.getByRole("textbox", { name: "Departure date" })).toHaveValue("");
  await expect(flight.getByRole("textbox", { name: "Arrival date" })).toHaveValue("");
  await flight.getByRole("textbox", { name: "Departure date" }).fill("05/04/2030");
  await expect(flight.getByRole("textbox", { name: "Arrival date" })).toHaveValue("06/04/2030");
  // Every filled field can still be changed.
  await flight.getByLabel("Departure time").fill("23:30");
  await page.screenshot({ path: info.outputPath("filled.png") });
  await flight.getByRole("button", { name: "Create" }).click();
  await expect(flight).toHaveCount(0);

  await page.getByRole("combobox", { name: "Period" }).selectOption("all");
  await expect(page.getByRole("cell", { name: /TK691/ }).first()).toBeVisible();
  expect(errors.filter((e) => !e.includes("409"))).toEqual([]);
});
