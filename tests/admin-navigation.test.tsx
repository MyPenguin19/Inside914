import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

vi.mock("next/navigation", () => ({ usePathname: () => "/admin" }));
vi.mock("next/link", () => ({ default: ({ href, children, onNavigate, ...props }: import("react").AnchorHTMLAttributes<HTMLAnchorElement> & { onNavigate?: () => void }) =>
  <a {...props} href={href} onClick={event => { event.preventDefault(); onNavigate?.(); }}>{children}</a> }));
import { AdminNav, ADMIN_NAV } from "@/components/admin/admin-nav";

afterEach(cleanup);
function setup() {
  render(<><AdminNav account={<button>Sign out</button>} /><button>Outside</button></>);
  const toggle = screen.getByRole("button", { name: "Menu" });
  fireEvent.click(toggle);
  return toggle;
}

test.each([...ADMIN_NAV, { href: "/admin/routes", label: "Route planner" }, { href: "/admin/zones", label: "Advertising areas" }, { href: "/admin/settings", label: "Settings" }])(
  "a touch tap keeps $label available until navigation", ({ href, label }) => {
    const toggle = setup();
    const link = screen.getByRole("link", { name: label });
    fireEvent.pointerDown(link, { pointerType: "touch" });
    fireEvent.blur(toggle, { relatedTarget: null });
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(link.getAttribute("href")).toBe(href);
    fireEvent.click(link);
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
  },
);

test("outside taps, keyboard focus outside and Escape still close the menu", () => {
  const toggle = setup();
  const link = screen.getByRole("link", { name: "Business directory" });
  fireEvent.blur(toggle, { relatedTarget: link });
  expect(toggle.getAttribute("aria-expanded")).toBe("true");
  fireEvent.blur(link, { relatedTarget: screen.getByRole("button", { name: "Outside" }) });
  expect(toggle.getAttribute("aria-expanded")).toBe("false");
  fireEvent.click(toggle);
  fireEvent.pointerDown(screen.getByRole("button", { name: "Outside" }));
  expect(toggle.getAttribute("aria-expanded")).toBe("false");
  fireEvent.click(toggle);
  link.focus();
  fireEvent.keyDown(link, { key: "Escape" });
  expect(toggle.getAttribute("aria-expanded")).toBe("false");
  expect(document.activeElement).toBe(toggle);
});
