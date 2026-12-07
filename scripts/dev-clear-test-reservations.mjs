// Deletes development TEST reservations (fake "devtest" Stripe ids) and their artwork files.
// Refuses to run against anything but a local Supabase stack (the hosted project is production).
// Usage: npm run dev:clear-test-reservations
import { existsSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const allowed = ["127.0.0.1", "localhost"];
let host = "";
try {
  host = new URL(url).hostname;
} catch {}
if (!allowed.includes(host)) {
  console.error(`Refusing: ${host || "no database"} is not a local development database.`);
  process.exit(1);
}
if (!process.env.SUPABASE_SECRET_KEY) {
  console.error("SUPABASE_SECRET_KEY is required (in .env.local).");
  process.exit(1);
}

const admin = createClient(url, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
const { data: bookings, error } = await admin.from("bookings").select("id").or("is_test.eq.true,stripe_customer_id.like.cus_devtest_%");
if (error) throw error;
const ids = (bookings ?? []).map((b) => b.id);
if (ids.length) {
  const { data: art } = await admin.from("booking_artwork").select("storage_path").in("booking_id", ids);
  if (art?.length) await admin.storage.from("artwork").remove(art.map((a) => a.storage_path));
  const { error: invoiceError } = await admin.from("manual_invoices").delete().in("booking_id", ids);
  if (invoiceError) throw invoiceError;
  const { error: deleteError } = await admin.from("bookings").delete().in("id", ids);
  if (deleteError) throw deleteError;
}
console.log(`Removed ${ids.length} test reservation(s) from ${host}.`);
