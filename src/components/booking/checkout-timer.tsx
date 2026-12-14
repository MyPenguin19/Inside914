import { CartHoldTimer as Countdown } from "./cart-hold-timer";

// All callers have already read the private hold for this request. Send the
// first timestamp with the HTML so hydration starts at the same second.
export function CartHoldTimer(props: { expiresAt: string; extensionUsed?: boolean }) {
  // eslint-disable-next-line react-hooks/purity
  return <Countdown {...props} initialNow={Date.now()} />;
}
