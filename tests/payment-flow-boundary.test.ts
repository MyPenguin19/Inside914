import { beforeEach, expect, test, vi } from "vitest";
vi.mock("server-only", () => ({}));
const mocks = vi.hoisted(() => ({ getStripe: vi.fn(), admin: vi.fn() }));
vi.mock("@/lib/checkout/stripe", () => ({ getStripe: mocks.getStripe }));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: mocks.admin }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => ({ value: "private-token" }) }) }));
vi.mock("@/lib/operations/notify-after", () => ({ notifyOwnerAfterResponse: vi.fn() }));
import { beginCartPayment } from "@/app/book/cart/actions";
import { beginPayment } from "@/app/(public)/actions/checkout";
import { startCartPayment } from "@/lib/booking/cart";
import { startPayment } from "@/lib/checkout/service";
import type { StripeClient } from "@/lib/checkout/stripe";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";

let flows: string[];
let grouped: boolean;
const write = vi.fn();
const stripe = { customers: { create: vi.fn(), update: vi.fn() }, setupIntents: { retrieve: vi.fn(), create: vi.fn() } };
const db = { from: (table: string) => {
  let single = false;
  const query = {
    select: () => query, eq: () => query, order: () => query, returns: () => query,
    update: (input: unknown) => { write(input); return query; },
    maybeSingle: () => { single = true; return query; },
    then: (resolve: (value: unknown) => void) => {
      const rows = flows.map((flow, i) => ({
        id: `booking-${i}`, cart_id: grouped ? "owned-cart" : null, edition_id: `edition-${i}`, payment_flow: flow,
        status: "pending", size: "standard", price_cents: 44900, pricing_mode: "launch", hold_expires_at: "2098-01-01", hold_extensions: 0,
        stripe_customer_id: "cus_existing", stripe_setup_intent_id: "seti_existing", reference: null,
        editions: { product_model: "legacy" }, booking_contacts: { business_name: "Fixture", email: "fixture@example.com" },
        booking_artwork: { status: "ready", crop_width: 1000 },
      }));
      return Promise.resolve({ data: table === "reservation_carts" ? { id: "owned-cart" } : single ? rows[0] : rows, error: null }).then(resolve);
    },
  };
  return query;
} } as unknown as SupabaseClient<Database>;

beforeEach(() => {
  vi.clearAllMocks();
  flows = ["manual_invoice"]; grouped = true;
  mocks.admin.mockReturnValue(db);
  mocks.getStripe.mockReturnValue(stripe);
  stripe.setupIntents.retrieve.mockResolvedValue({ id: "seti_existing", status: "requires_confirmation", client_secret: "fixture-secret" });
});

test.each([["manual_invoice"], ["saved_card", "manual_invoice"]])("direct legacy cart setup rejects invoice flow %j before Stripe or writes", async (...paymentFlows) => {
  flows = paymentFlows;
  expect(await startCartPayment(db, stripe as unknown as StripeClient, "private-token")).toEqual({ ok: false, reason: "invoice_required" });
  expect(write).not.toHaveBeenCalled();
  expect(stripe.setupIntents.retrieve).not.toHaveBeenCalled();
  expect(stripe.customers.create).not.toHaveBeenCalled();
});

test("cart action does not initialize Stripe for a card-free reservation", async () => {
  expect(await beginCartPayment()).toEqual({ ok: false, reason: "invoice_required" });
  expect(mocks.getStripe).not.toHaveBeenCalled();
  expect(write).not.toHaveBeenCalled();
});

test("single reservation setup and its action also enforce card-free bookings", async () => {
  grouped = false;
  expect(await startPayment(db, stripe as unknown as StripeClient, "private-token")).toEqual({ ok: false, reason: "invoice_required" });
  expect(await beginPayment()).toEqual({ ok: false, reason: "invoice_required" });
  expect(mocks.getStripe).not.toHaveBeenCalled();
  expect(stripe.customers.update).not.toHaveBeenCalled();
  expect(write).not.toHaveBeenCalled();
});

test.each([true, false])("historical saved-card checkout still works (cart: %s)", async cart => {
  grouped = cart; flows = ["saved_card"];
  expect(await (cart ? beginCartPayment() : beginPayment())).toMatchObject({ ok: true, clientSecret: "fixture-secret" });
  expect(mocks.getStripe).toHaveBeenCalledTimes(1);
  expect(stripe.setupIntents.retrieve).toHaveBeenCalledWith("seti_existing");
});
