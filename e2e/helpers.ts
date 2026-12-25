import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { expect, request, type APIRequestContext, type Page } from "@playwright/test";
import { BACKEND_LOG, BACKEND_URL } from "./env";

export const PASSWORD = "correct horse battery";
export const uniq = () => randomUUID().slice(0, 8);

/** The link in the latest email to `email`. Development backends print mail instead of sending it. */
export async function mailedLink(email: string): Promise<string> {
  let link: string | undefined;
  await expect
    .poll(async () => {
      const lines = (await readFile(BACKEND_LOG, "utf8")).split("\n");
      const line = lines.findLast((l) => l.includes(`-> ${email} `));
      link = line?.match(/https?:\/\/[^"]+/)?.[0];
      return link;
    })
    .toBeTruthy();
  return link!;
}

export async function signIn(page: Page, email: string): Promise<void> {
  await page.goto("/en/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL((url) => !url.pathname.endsWith("/login"));
}

async function send<T>(api: APIRequestContext, path: string, data: object): Promise<T> {
  const res = await api.post(path, { data });
  expect(res.ok(), `${path}: ${res.status()} ${await res.text()}`).toBeTruthy();
  return (res.status() === 204 ? undefined : await res.json()) as T;
}

interface Id {
  id: string;
}

/** A verified company with a flight, a ticket, a customer and one shipment on it. */
export async function seedCompany() {
  const email = `owner-${uniq()}@test.invalid`;
  const anonymous = await request.newContext({ baseURL: BACKEND_URL });
  await send(anonymous, "/auth/signup", {
    fullName: "Owner",
    email,
    password: PASSWORD,
    companyName: `Co ${uniq()}`,
  });
  const token = new URL(await mailedLink(email)).searchParams.get("token");
  await send(anonymous, "/auth/verify-email", { token });
  const { accessToken } = await send<{ accessToken: string }>(anonymous, "/auth/login", {
    email,
    password: PASSWORD,
  });
  const api = await request.newContext({
    baseURL: BACKEND_URL,
    extraHTTPHeaders: { Authorization: `Bearer ${accessToken}` },
  });

  const airline = await send<Id>(api, "/airlines", { name: "Turkish" });
  const traveler = await send<Id>(api, "/travelers", { name: "ahmed hassan" });
  const flight = await send<Id>(api, "/flights", {
    airlineId: airline.id,
    flightNumber: "TK690",
    originCountry: "TR",
    originCity: "Istanbul",
    destinationCountry: "EG",
    destinationCity: "Cairo",
    departsAt: "2030-03-10T14:30",
    arrivesAt: "2030-03-10T15:45",
  });
  const ticket = await send<{ legs: Id[] }>(api, "/tickets", {
    travelerId: traveler.id,
    legs: [{ flightId: flight.id }],
  });
  const category = await send<Id>(api, "/categories", { name: "Clothes" });
  const customer = await send<{ id: string; name: string; addresses: Id[]; phones: Id[] }>(
    api,
    "/customers",
    {
      name: "Mona Adel",
      phones: [{ number: "+201000000000" }],
      addresses: [{ countryCode: "EG", city: "Cairo", line: "1 Nile St" }],
    },
  );
  await send(api, "/shipments", {
    customerId: customer.id,
    ticketLegId: ticket.legs[0].id,
    addressId: customer.addresses[0].id,
    phoneId: customer.phones[0].id,
    items: [{ categoryId: category.id, description: "Shirts", quantity: 10, weightKg: 12.5 }],
  });

  const inviteEditor = async () => {
    const editor = `editor-${uniq()}@test.invalid`;
    await send(api, "/team/invitations", { email: editor, role: "editor" });
    return { email: editor, link: await mailedLink(editor) };
  };
  return { email, inviteEditor, api, airlineId: airline.id };
}

/** Collects what a person would never see but should not happen: script errors and blocked content. */
export function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    // The first session check of a signed-out visitor is a 401 by design.
    if (m.type() === "error" && !m.text().includes("401")) errors.push(m.text());
  });
  return errors;
}

/** The page itself must never scroll sideways; wide content scrolls inside its own box. */
export async function expectNoSidewaysScroll(page: Page): Promise<void> {
  const extra = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(extra).toBeLessThanOrEqual(0);
}
