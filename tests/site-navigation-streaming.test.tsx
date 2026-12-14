import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { MARKETING_NAV } from "@/lib/marketing-content";

const route = vi.hoisted(() => ({ ready: false, pending: Promise.resolve() as Promise<void> }));
vi.mock("next/navigation", () => ({ usePathname: () => {
  if (!route.ready) throw route.pending;
  return "/pricing";
} }));
const { SiteHeader } = await import("@/components/site-header");

afterEach(cleanup);
beforeEach(() => { route.ready = true; });

test("a touch tap with no next focus target does not hide Directory before its click", () => {
  render(<SiteHeader />);
  const menu = screen.getByRole("banner").querySelector("details")!;
  const toggle = menu.querySelector("summary")!;
  menu.open = true;
  toggle.focus();
  const directory = within(menu).getByRole("link", { name: "Directory" });
  fireEvent.pointerDown(directory, { pointerType: "touch" });
  // Mobile Safari can blur the summary without focusing the tapped link.
  fireEvent.blur(toggle, { relatedTarget: null });
  expect(menu.open).toBe(true);
  expect(directory.getAttribute("href")).toBe("/directory");
  directory.addEventListener("click", event => event.preventDefault());
  fireEvent.click(directory);
  expect(menu.open).toBe(false);
});

test.each(["pointerDown", "click"] as const)("outside %s dismisses the menu even when its target cannot receive focus", event => {
  render(<><SiteHeader /><main>Page content</main></>);
  const menu = screen.getByRole("banner").querySelector("details")!;
  menu.open = true;
  fireEvent[event](screen.getByRole("main"), { pointerType: "touch" });
  expect(menu.open).toBe(false);
});

test("keyboard focus inside stays open, outside focus and Escape dismiss it", () => {
  render(<><SiteHeader /><button>Outside</button></>);
  const menu = screen.getByRole("banner").querySelector("details")!;
  const toggle = menu.querySelector("summary")!;
  const directory = within(menu).getByRole("link", { name: "Directory" });
  menu.open = true;
  fireEvent.blur(toggle, { relatedTarget: directory });
  expect(menu.open).toBe(true);
  fireEvent.blur(directory, { relatedTarget: screen.getByRole("button", { name: "Outside" }) });
  expect(menu.open).toBe(false);
  menu.open = true;
  directory.focus();
  fireEvent.keyDown(directory, { key: "Escape" });
  expect(menu.open).toBe(false);
  expect(document.activeElement).toBe(toggle);
});

test.each(MARKETING_NAV)("mobile $label keeps its destination and closes after activation", ({ label, href }) => {
  render(<SiteHeader />);
  const menu = screen.getByRole("banner").querySelector("details")!;
  menu.open = true;
  const link = within(menu).getByRole("link", { name: label });
  expect(link.getAttribute("href")).toBe(href);
  link.addEventListener("click", event => event.preventDefault());
  fireEvent.click(link);
  expect(menu.open).toBe(false);
});

test("desktop keeps the areas action outside the menu and mobile lists it once", () => {
  render(<SiteHeader />);
  const nav = screen.getByRole("navigation", { name: "Main" });
  const menu = nav.querySelector("details")!;
  expect(menu.querySelectorAll('a[href="/areas"]')).toHaveLength(1);
  const action = within(nav).getByRole("link", { name: "Explore Areas" });
  expect(menu.contains(action)).toBe(false);
  expect(action.getAttribute("href")).toBe("/areas");
});

test("an open mobile menu and its focus survive delayed route information", async () => {
  let finish!: () => void;
  route.ready = false;
  route.pending = new Promise<void>(resolve => { finish = resolve; });
  render(<SiteHeader />);
  const header = screen.getByRole("banner");
  const menu = header.querySelector("details")!;
  const toggle = menu.querySelector("summary")!;
  // Native details can be opened before a streamed route boundary resolves.
  menu.open = true;
  toggle.focus();
  await act(async () => { route.ready = true; finish(); await route.pending; });
  await waitFor(() => expect(header.querySelector('a[href="/pricing"]')?.getAttribute("aria-current")).toBe("page"));
  expect(header.querySelector("details")).toBe(menu);
  expect(menu.open).toBe(true);
  expect(document.activeElement).toBe(toggle);
});
