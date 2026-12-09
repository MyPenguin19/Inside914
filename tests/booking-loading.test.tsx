import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { BookingLoading } from "@/components/booking/booking-loading";

afterEach(cleanup);

test.each([
  { step: 2 as const, title: "Add your artwork", message: "Loading your selected areas…" },
  { step: 3 as const, title: "Your business details", message: "Loading your business details…" },
  { step: 4 as const, title: "Save your card. Pay $0 today.", message: "Preparing your reservation summary…" },
])("step $step remains identifiable while private data loads", props => {
  render(<BookingLoading {...props} />);
  expect(screen.getByRole("heading", { level: 1, name: props.title })).toBeTruthy();
  expect(screen.getByRole("status").textContent).toBe(props.message);
  expect(screen.getByRole("navigation", { name: "Booking progress" })).toBeTruthy();
  expect(screen.queryByRole("button")).toBeNull();
});
