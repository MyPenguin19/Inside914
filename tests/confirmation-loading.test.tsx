// @vitest-environment node
import { renderToReadableStream } from "react-dom/server";
import { beforeEach, expect, test, vi } from "vitest";

const { context, outbox, after, admin } = vi.hoisted(() => ({
  context: vi.fn(), outbox: vi.fn(), after: vi.fn(), admin: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("next/server", () => ({ after }));
vi.mock("@/lib/checkout/context", () => ({ loadCheckoutContext: context }));
vi.mock("@/lib/email/outbox", () => ({ processOutboxForBooking: outbox }));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: admin }));
vi.mock("@/components/site-header", () => ({ SiteHeader: () => <header>Inside914</header> }));
vi.mock("@/components/site-footer", () => ({ SiteFooter: () => <footer>Contact us</footer> }));
vi.mock("@/components/checkout/reservation-summary", () => ({ ReservationSummary: () => <section>Reservation summary</section> }));

import ConfirmedPage from "@/app/book/confirmed/page";

beforeEach(() => {
  vi.clearAllMocks();
  admin.mockReturnValue({ authorized: true });
  context.mockResolvedValue({ kind: "ok", booking: { id: "booking", status: "reserved" }, view: {
    businessName: "Local business", reference: "IN914-TEST", priceCents: 44900,
    artworkDeadline: "2099-01-03T20:00:00Z", campaign: { taken: 1, total: 10 }, email: "test@example.com",
  } });
});

async function pageHtml() {
  const stream = await renderToReadableStream(<ConfirmedPage />, { onError: () => {} });
  return new Response(stream).text();
}

test("a confirmed customer's page renders before the email provider runs", async () => {
  outbox.mockImplementation(() => new Promise(() => {}));
  const html = await pageHtml();
  expect(html).toContain("Your advertising space is reserved.");
  expect(html).toContain("Reservation summary");
  expect(admin).not.toHaveBeenCalled();
  expect(outbox).not.toHaveBeenCalled();
  expect(after).toHaveBeenCalledOnce();
  outbox.mockResolvedValue(undefined);
  await after.mock.calls[0][0]();
  expect(outbox).toHaveBeenCalledWith({ authorized: true }, "booking");
});

test.each([
  { kind: "blocked", reason: "no_hold" },
  { kind: "ok", booking: { status: "held" }, view: {} },
])("unconfirmed or inaccessible bookings never schedule an email", async result => {
  context.mockResolvedValue(result);
  if (result.kind === "blocked") expect(await pageHtml()).not.toContain("Your advertising space is reserved.");
  else await expect(pageHtml()).rejects.toMatchObject({ digest: "NEXT_REDIRECT;replace;/book/details;307;" });
  expect(after).not.toHaveBeenCalled();
  expect(admin).not.toHaveBeenCalled();
  expect(outbox).not.toHaveBeenCalled();
});

test("an email retry failure cannot turn the confirmation response into an error", async () => {
  outbox.mockRejectedValue(new Error("provider offline"));
  expect(await pageHtml()).toContain("Your advertising space is reserved.");
  await expect(after.mock.calls[0][0]()).resolves.toBeUndefined();
});
