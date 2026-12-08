import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ContactForm } from "@/components/checkout/contact-form";

afterEach(() => { cleanup(); sessionStorage.clear(); });

test("returning from artwork restores the saved category without clearing other edits", async () => {
  const initial = { businessName: "Local Shop", contactName: "Alex", email: "alex@example.com", phone: "9145550123", website: "", category: "" };
  const categories = [{ id: "barber", name: "Barber" }, { id: "bakery", name: "Bakery" }];
  const action = vi.fn(async () => ({ errors: { email: "Enter a valid email address." } }));
  const view = render(<ContactForm action={action} initial={initial} categories={categories} directoryOptIn={false} />);
  fireEvent.change(screen.getByLabelText(/Your name/), { target: { value: "Alex Updated" } });
  // Next can reuse the form when Back navigation supplies newly saved server values.
  const saved = { ...initial, category: "barber" };
  view.rerender(<ContactForm action={action} initial={saved} categories={categories} directoryOptIn />);
  expect(screen.getByRole("combobox", { name: /Type of business/ })).toHaveProperty("value", "barber");
  expect(screen.getByLabelText(/Your name/)).toHaveProperty("value", "Alex Updated");
  expect(screen.getByRole("checkbox")).toHaveProperty("checked", true);

  // A validation response must preserve a customer's unsaved category/consent changes.
  fireEvent.change(screen.getByRole("combobox"), { target: { value: "bakery" } });
  fireEvent.click(screen.getByRole("checkbox"));
  fireEvent.click(screen.getByRole("button", { name: "Continue to save card" }));
  await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText(/Email/)));
  expect(screen.getByRole("combobox")).toHaveProperty("value", "bakery");
  expect(screen.getByRole("checkbox")).toHaveProperty("checked", false);
  expect(screen.getByLabelText(/Your name/)).toHaveProperty("value", "Alex Updated");
});

test("a validation error focuses the first problem without erasing contact details", async () => {
  const initial = { businessName: "Local Shop", contactName: "Alex", email: "alex@", phone: "9145550123", website: "", category: "" };
  const action = vi.fn(async () => ({ values: initial, errors: { email: "Enter a valid email address." } }));
  render(<ContactForm action={action} initial={initial} hideCategory />);
  fireEvent.click(screen.getByRole("button", { name: "Continue to save card" }));
  await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText(/Email/)));
  expect(screen.getByLabelText(/Business name/)).toHaveProperty("value", "Local Shop");
  expect(screen.getByLabelText(/Your name/)).toHaveProperty("value", "Alex");
  expect(screen.getByLabelText(/Phone/)).toHaveProperty("value", "9145550123");
  expect(screen.queryByLabelText(/Type of business/)).toBeNull();
});
