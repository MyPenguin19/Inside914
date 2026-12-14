import { renderToStaticMarkup } from "react-dom/server";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { CartHoldTimer } from "@/components/booking/cart-hold-timer";
import { extendAreaCheckout } from "@/app/book/cart/actions";

vi.mock("@/app/book/cart/actions", () => ({ extendAreaCheckout: vi.fn() }));

afterEach(() => { cleanup(); vi.useRealTimers(); vi.clearAllMocks(); });

test("server markup contains the actual countdown before hydration", () => {
  const html = renderToStaticMarkup(
    <CartHoldTimer initialNow={Date.parse("2026-12-08T22:00:00Z")} expiresAt="2026-12-08T22:14:57Z" />
  );
  expect(html).toContain("14:57");
  expect(html).not.toContain("Loading");
});

test("restarting an expired hold shows the new deadline when navigation reuses the timer", () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-08T22:00:00Z"));
  const view = render(<CartHoldTimer initialNow={Date.now()} expiresAt="2026-12-08T21:59:00Z" extensionUsed />);
  expect(screen.getByText("Your hold expired. No reservation was confirmed.")).toBeTruthy();

  view.rerender(<CartHoldTimer initialNow={Date.now()} expiresAt="2026-12-08T22:30:00Z" />);
  expect(screen.queryByText("Your hold expired. No reservation was confirmed.")).toBeNull();
  expect(screen.getByText("30:00")).toBeTruthy();
  act(() => { vi.advanceTimersByTime(25 * 60 * 1000); });
  expect(screen.getByRole("button", { name: "Add 15 minutes for all areas" })).toBeTruthy();
});

test("a successful extension survives ordinary rerenders of the same hold", async () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-08T22:00:00Z"));
  vi.mocked(extendAreaCheckout).mockResolvedValue({ ok: true, expiresAt: "2026-12-08T22:19:00Z", message: "Checkout extended." });
  const view = render(<CartHoldTimer initialNow={Date.now()} expiresAt="2026-12-08T22:04:00Z" />);
  await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Add 15 minutes for all areas" })); });
  view.rerender(<CartHoldTimer initialNow={Date.now()} expiresAt="2026-12-08T22:04:00Z" />);
  expect(screen.getByText("19:00")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Add 15 minutes for all areas" })).toBeNull();
  expect(extendAreaCheckout).toHaveBeenCalledTimes(1);
});
