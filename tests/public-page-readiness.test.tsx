import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { Database } from "@/lib/supabase/database.types";

const { checkout, rpc } = vi.hoisted(() => ({ checkout: vi.fn(), rpc: vi.fn() }));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("@/components/site-header", () => ({ SiteHeader: () => <header>Inside914</header> }));
vi.mock("@/components/site-footer", () => ({ SiteFooter: () => <footer>Contact us</footer> }));
vi.mock("@/components/booking/category-checkout", () => ({ CategoryCheckout: checkout }));
vi.mock("@/lib/supabase/public", () => ({ createPublicClient: () => ({ rpc }) }));

import AreasPage from "@/app/areas/page";
import MultiPage from "@/app/book/multi/page";
import DirectoryPage, { generateMetadata } from "@/app/directory/page";

type Entries = Database["public"]["Functions"]["public_directory_entries"]["Returns"];
const entries: Entries = [{ id: "company", business_name: "Local plumber", category_id: "plumbing", category_name: "Plumbing", description: "Drain repairs", website: "https://example.com", areas: ["Central Westchester"] }];
const directoryProps = (query: Record<string, string | undefined> = {}) => ({ params: Promise.resolve({}), searchParams: Promise.resolve(query) });
test("directory pagination links, metadata and structured data agree without carrying search parameters", async () => {
  rpc.mockResolvedValue({ data: Array.from({ length: 49 }, (_, i) => ({ ...entries[0], id: String(i) })) });
  const props = directoryProps({ page: "2", utm_source: "newsletter" });
  const url = "https://inside914.com/directory?page=2";
  const metadata = await generateMetadata(props);
  expect(metadata.alternates?.canonical).toBe(url);
  expect(metadata.openGraph).toMatchObject({ url });
  expect(metadata.title).toMatchObject({ absolute: expect.stringContaining("Page 2") });
  expect(metadata.robots).toBeUndefined();
  const { container } = render(await DirectoryPage(props));
  expect(container.querySelector('a[href="/directory?page=3"]')).toBeTruthy();
  expect(container.querySelector('a[href*="page=1"]')).toBeNull();
  const [schema, crumbs] = JSON.parse(container.querySelector('script[type="application/ld+json"]')!.textContent!);
  expect(schema.url).toBe(url);
  expect(schema.mainEntity.itemListElement[0].position).toBe(25);
  expect(crumbs.itemListElement.at(-1).item).toBe(url);
});

test.each([{ q: "drain" }, { category: "plumbing" }, { area: "Central" }, { page: "999" }])("searches and missing pages stay out of the index (%j)", async params => {
  rpc.mockResolvedValue({ data: entries });
  const meta = await generateMetadata(directoryProps(params));
  expect(meta.alternates?.canonical).toBe("https://inside914.com/directory");
  expect(meta.robots).toMatchObject({ index: false });
});

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>(done => { resolve = done; });
  return { promise, resolve };
}

beforeEach(() => { checkout.mockReset(); rpc.mockReset(); });
afterEach(cleanup);

test.each([
  ["advertising areas", () => AreasPage()],
  ["invited areas", () => MultiPage({ searchParams: Promise.resolve({ invite: "invitation" }) })],
] as const)("%s waits for current inventory before revealing the page", async (_, load) => {
  const inventory = deferred<React.ReactElement>();
  checkout.mockReturnValue(inventory.promise);
  let ready = false;
  const response = load().then(page => { ready = true; return page; });
  await Promise.resolve();
  expect(ready).toBe(false);
  inventory.resolve(<section>Central Westchester · $449 front / $399 back</section>);
  render(await response);
  expect(screen.getByText(/Central Westchester · \$449 front/)).toBeTruthy();
  expect(screen.queryByText(/Checking|Loading advertising areas/)).toBeNull();
});

test("directory reveals its search and results together after the eligibility read", async () => {
  const result = deferred<{ data: Entries; error: null }>();
  rpc.mockReturnValue(result.promise);
  let ready = false;
  const response = DirectoryPage(directoryProps()).then(page => { ready = true; return page; });
  await Promise.resolve();
  expect(ready).toBe(false);
  result.resolve({ data: entries, error: null });
  render(await response);
  expect(screen.getByRole("search")).toBeTruthy();
  expect(screen.getByRole("heading", { name: "Local plumber" })).toBeTruthy();
  expect(screen.queryByText(/Loading local businesses/)).toBeNull();
});

test("a newly hidden company disappears on the next directory response without cached listings", async () => {
  rpc.mockResolvedValueOnce({ data: entries, error: null });
  const first = render(await DirectoryPage(directoryProps()));
  expect(screen.getByRole("heading", { name: "Local plumber" })).toBeTruthy();
  first.unmount();
  rpc.mockResolvedValueOnce({ data: [], error: null });
  render(await DirectoryPage(directoryProps()));
  expect(screen.queryByRole("heading", { name: "Local plumber" })).toBeNull();
  expect(screen.getByText("Our local business community is growing.")).toBeTruthy();
  expect(rpc).toHaveBeenCalledTimes(2);
  expect(rpc).toHaveBeenLastCalledWith("public_directory_entries");
});

test("directory filters still apply before the complete response is rendered", async () => {
  rpc.mockResolvedValue({ data: entries, error: null });
  render(await DirectoryPage(directoryProps({ category: "bakery" })));
  expect(screen.getByText("No businesses match your search.")).toBeTruthy();
  expect(screen.queryByRole("heading", { name: "Local plumber" })).toBeNull();
  expect(screen.getByRole("link", { name: "Clear filters" })).toBeTruthy();
});

test("failed directory reads return a complete page with an honest error", async () => {
  rpc.mockResolvedValue({ data: null, error: { message: "offline" } });
  render(await DirectoryPage(directoryProps()));
  expect(screen.getByRole("heading", { name: "Discover local businesses." })).toBeTruthy();
  expect(screen.getByRole("alert").textContent).toContain("We couldn’t load the directory");
  expect(screen.queryByText("Our local business community is growing.")).toBeNull();
});
