"use client";
import { useActionState, useEffect, useState } from "react";
import { openPrivateReservation, recoverReservation } from "@/app/reservation/actions";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/field";

export function ReservationAccess({ recovery = false }: { recovery?: boolean }) {
  const [token, setToken] = useState<string | null>(null);
  const [state, action, pending] = useActionState(recoverReservation, {});
  const [error, setError] = useState("");
  const [opening, setOpening] = useState(false);

  // The fragment is private to the browser. Keep a common heading in the
  // server HTML and avoid showing a recovery form to a private-link holder.
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const value = window.location.hash.slice(1);
      if (value) window.history.replaceState(null, "", window.location.pathname);
      setToken(value);
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <section className="space-y-4">
      <h1 className="public-title">Your private reservation</h1>
      {token === null ? null : token ? (
        <>
          <p>This link is for you. Keep it private.</p>
          <Button disabled={opening} onClick={async () => {
            setOpening(true);
            try {
              const result = await openPrivateReservation(token, recovery);
              setError(result.message ?? "");
            } catch {
              setError("Connection interrupted. Please try again.");
            } finally {
              setOpening(false);
            }
          }}>{opening ? "Opening…" : "Open reservation"}</Button>
          {error && <p role="alert">{error} <a href="/reservation/recover" className="content-link">Request another link</a></p>}
        </>
      ) : (
        <form action={action} className="space-y-4">
          <p>Enter the email and reference from your reservation.</p>
          <p className="text-sm text-muted">Both fields are required.</p>
          <TextField id="email" name="email" type="email" autoComplete="email" label="Email" required />
          <TextField id="reference" name="reference" label="Reservation reference" required />
          <Button type="submit" disabled={pending}>{pending ? "Requesting…" : "Email a private link"}</Button>
          {state.message && <p role="status">{state.message}</p>}
        </form>
      )}
    </section>
  );
}
