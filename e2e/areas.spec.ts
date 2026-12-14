import { expect, test } from "@playwright/test";

test("area catalog presents four areas without a category requirement", async ({ page }) => {
  await page.goto("/areas");
  await expect(page.getByRole("heading", { name: "Choose your areas." })).toBeVisible();
  await expect(page.getByLabel("Choose your business category")).toHaveCount(0);
  for (const area of ["Central", "Southern", "Northern", "Eastern"]) {
    await expect(page.getByRole("checkbox", { name: new RegExp(`${area} Westchester`) })).toBeVisible();
  }
  for (const id of ["00000000-0000-4000-8000-000000000102", "00000000-0000-4000-8000-000000000999"]) {
    await page.goto(`/editions/${id}`);
    await expect(page).toHaveURL(/\/areas$/);
  }
});

test("area selection fits mobile through desktop", async ({ page }) => {
  for (const width of [320, 375, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/areas");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("group", { name: "Choose areas on the Westchester map" })).toBeVisible();
    // Avoid mutating input styles while the streamed controls are hydrating.
    await page.screenshot({ path: `test-results/area-map-${width}.png`, fullPage: true, caret: "initial" });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
});

// Retired account features must not accidentally return as the route tree is cleaned up.
test("old customer account and dashboard links redirect to areas", async ({ page }) => {
  for (const path of ["/account/login", "/account/signup", "/account/callback", "/dashboard", "/dashboard/recurring/example"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/areas$/);
  }
});

test("each area shows its communities without expanding anything", async ({ page }) => {
  for (const width of [375, 1440]) {
    await page.setViewportSize({ width, height: 840 });
    for (const route of ["/book/multi", "/areas"]) {
      await page.goto(route);
      await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
      await expect(page.getByRole("checkbox")).toHaveCount(4);
      const areas = page.getByRole("group", { name: "Select one or more areas" });
      for (const names of [/Greenburgh, .*Mount Kisco/, /Yonkers, .*Pelham/, /Cortlandt, .*North Salem/, /Rye \(town\), .*Pound Ridge/]) {
        await expect(areas.getByText(names)).toBeVisible();
      }
      await expect(areas.locator("details, summary, [aria-expanded]")).toHaveCount(0);
      await expect(page.getByRole("main").getByText(/View towns and details|Mailing details|Map & population source/)).toHaveCount(0);
      if (width === 375) {
        const next = await page.getByRole("region", { name: "Selection and next step" }).boundingBox();
        const map = await page.getByRole("group", { name: "Choose areas on the Westchester map" }).boundingBox();
        expect(next!.y + next!.height).toBeLessThan(map!.y);
      }
    }
  }
});
