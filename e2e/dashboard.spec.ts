import { expect, test } from "@playwright/test";
import { expectNoSidewaysScroll, seedCompany, signIn, watchErrors } from "./helpers";

const pad = (n: number) => String(n).padStart(2, "0");

/** A wall-clock time `days` from today, in the browser's own calendar (the dashboard's "today"). */
function at(days: number, time: string): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${time}`;
}

test("the dashboard shows flights to prepare for, stages, payments and recent flights", async ({
  page,
}) => {
  const errors = watchErrors(page);
  const company = await seedCompany();
  const flight = (number: string, from: string, departsAt: string, arrivesAt: string) =>
    company.api.post("/flights", {
      data: {
        airlineId: company.airlineId,
        flightNumber: number,
        originCountry: "TR",
        originCity: from,
        destinationCountry: "EG",
        destinationCity: "Cairo",
        departsAt,
        arrivesAt,
      },
    });
  for (const res of [
    await flight("TK901", "Istanbul", at(0, "23:59"), at(1, "03:00")),
    await flight("TK902", "Ankara", at(1, "10:00"), at(1, "13:00")),
    await flight("TK903", "Izmir", at(-3, "10:00"), at(-3, "13:00")),
    await flight("TK904", "Bursa", at(2, "10:00"), at(2, "13:00")),
    await flight("TK905", "Adana", at(3, "10:00"), at(3, "13:00")),
    await flight("TK906", "Konya", at(4, "10:00"), at(4, "13:00")),
  ]) {
    expect(res.ok()).toBeTruthy();
  }

  await signIn(page, company.email);
  await expect(page).toHaveURL(/\/en\/dashboard$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Welcome");

  // The company and role cards are gone.
  await expect(page.getByText("Your role")).toHaveCount(0);

  // Flights to prepare for: today stands out, tomorrow is next, and the old one is not here.
  const upcoming = page.getByRole("region", { name: "Flights to prepare for" });
  const today = upcoming.getByRole("link", { name: /TK901/ });
  await expect(today).toContainText("Today");
  await expect(upcoming.getByRole("link", { name: /TK902/ })).toBeVisible();
  await expect(upcoming.getByRole("link", { name: /TK903/ })).toHaveCount(0);
  await expect(upcoming.getByText("1 today")).toBeVisible();

  // Three rows to start with, and an arrow that grows the list (the sixth is the seeded 2030 flight).
  await expect(upcoming.getByRole("link")).toHaveCount(3);
  await upcoming.getByRole("button", { name: /Show more/ }).click();
  await expect(upcoming.getByRole("link")).toHaveCount(6);
  await upcoming.getByRole("button", { name: /Show less/ }).click();
  await expect(upcoming.getByRole("link")).toHaveCount(3);

  // Shipments by stage: the seeded shipment is a draft, and Delivered is not shown.
  const stages = page.getByRole("region", { name: "Shipments by stage" });
  await expect(stages.getByRole("link", { name: /Drafted/ })).toContainText("1");
  await expect(stages.getByRole("link", { name: /Delivered/ })).toHaveCount(0);

  // Payments to collect: it has no payment yet, but a draft is not waited for.
  const payments = page.getByRole("region", { name: "Payments to collect" });
  await expect(payments.getByRole("link", { name: /Unpaid/ })).toContainText("0");
  await expect(payments.getByRole("link", { name: /Partially paid/ })).toContainText("0");

  // The last flights are listed, newest first, and open the flight.
  const recent = page.getByRole("region", { name: "Recent flights" });
  await expect(recent.getByRole("link", { name: /TK903/ })).toBeVisible();

  // Side by side on a wide screen: same top edge, upcoming first.
  const left = await upcoming.boundingBox();
  const right = await recent.boundingBox();
  expect(left!.x).toBeLessThan(right!.x);
  expect(Math.abs(left!.y - right!.y)).toBeLessThan(4);

  await expectNoSidewaysScroll(page);
  await page.setViewportSize({ width: 375, height: 800 });
  await expectNoSidewaysScroll(page);

  await today.click();
  await expect(page).toHaveURL(/\/en\/flights\/[0-9a-f-]+$/);
  expect(errors).toEqual([]);
});
