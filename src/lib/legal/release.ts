// Owner requested the card-free invoice workflow on December 7, 2026.
// Existing reservations retain their original terms; no automatic collection is enabled.
export const RESERVATION_POLICY = {
  version: "2026-12-07-invoice-1",
  effectiveDate: "2026-12-07",
  approvedForReservations: true,
} as const;
