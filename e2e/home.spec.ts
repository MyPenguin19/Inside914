import { expect, test } from "@playwright/test";

test("homepage: hero, pricing and how it works lead directly to the footer", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle("Westchester Postcard Advertising | Inside914");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Your Business.Westchester Mailboxes.");
  await expect(page.getByText(/Share a postcard with nine other local businesses/)).toBeVisible();
  await expect(page.getByText(/No credit card required/)).toBeVisible();
  await expect(page.getByRole("img", { name: /Front of the sample postcard/ })).toBeVisible();
  await expect(page.getByRole("link", { name: "Verified Mail" })).toHaveCount(0);
  await expect(page.locator("#verified-mail")).toHaveCount(0);
  await expect(page.getByText("How does mailing verification work?")).toHaveCount(0);
  await expect(page.getByText(/Reservations are not open yet/)).toHaveCount(0);

  await expect(page.locator("main h2")).toHaveText(["Pricing per area", "How it works"]);
  await expect(page.locator("main > #how-it-works:last-child")).toBeVisible();
  await expect(page.locator('main a[href="/areas"]')).toHaveCount(1);
  await expect(page.locator('main a[href^="/areas/"], main a[href="/faq"], main details')).toHaveCount(0);
  await expect(page.locator("#how-it-works li")).toHaveCount(4);
  await page.getByRole("main").getByRole("link", { name: "How it works", exact: true }).click();
  await expect(page).toHaveURL(/#how-it-works$/);
  await expect(page.locator("#how-title")).toBeInViewport({ ratio: 1 });
  const pricing = page.locator("#pricing");
  await expect(pricing.locator("dl > div").filter({ hasText: "Front" })).toContainText("$449");
  await expect(pricing.locator("dl > div").filter({ hasText: "Back" })).toContainText("$399");
  await expect(pricing).toContainText("10 advertising spaces");
  await expect(pricing).not.toContainText("Double");

  const footer = page.getByRole("contentinfo");
  for (const link of ["Advertising terms", "Reservation policy", "Privacy policy"]) {
    await expect(footer.getByRole("link", { name: link })).toBeVisible();
  }

  await page.getByRole("main").getByRole("link", { name: "Explore Advertising Areas" }).click();
  await expect(page).toHaveURL(/\/areas$/);
  await expect(page.locator('main a[href^="/areas/"]')).toHaveCount(4);
});

test("FAQ page opens one answer at a time by click and keyboard", async ({ page }) => {
  await page.goto("/faq");
  // FAQ answers open on click (and keyboard: summary elements are focusable).
  const answers = page.locator("main details[open]");
  await expect(answers).toHaveCount(0);
  await page.getByText("When am I charged?").click();
  await expect(answers).toHaveCount(1);
  const question = page.getByText("What if the postcard doesn't fill?");
  await question.press("Enter");
  await expect(answers).toHaveCount(1);
  await expect(page.getByText(/new reservations close while Inside914 reviews cancellation or revised dates/)).toBeVisible();
  await question.click();
  await expect(answers).toHaveCount(0);
});

test("pricing and reservation steps line up and the full process opens by keyboard", async ({ page }) => {
  await page.goto("/");
  const steps = page.locator("#how-it-works li");
  await expect(steps).toHaveCount(4);
  for (const width of [320, 390, 768, 1104, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const scale of [100, 200]) {
      await page.evaluate(size => { document.documentElement.style.fontSize = size + "%"; }, scale);
      await page.evaluate(() => document.fonts.ready);
      const prices = await page.locator("#pricing dl > div").evaluateAll(items => items.map(item => item.getBoundingClientRect().x));
      const columns = await steps.evaluateAll(items => items.map(item => item.getBoundingClientRect().x));
      expect(columns).toEqual([...prices, ...prices]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    }
  }
  await page.evaluate(() => document.documentElement.style.removeProperty("font-size"));
  await page.getByRole("link", { name: "Full process" }).press("Enter");
  await expect(page).toHaveURL(/\/how-it-works$/);
  await expect(page.getByRole("main").getByRole("listitem").filter({ has: page.getByRole("heading", { level: 2 }) })).toHaveCount(4);
});

test("homepage: sample postcard flips with mouse and keyboard at mobile and desktop sizes", async ({ page }) => {
  for (const width of [320, 375, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const sample = page.getByRole("figure", { name: "Interactive sample card" });
    const front = sample.getByRole("img", { name: /Front of the sample postcard/ });
    await expect(front).toBeVisible();
    await expect(front.locator("[data-sample-slot]")).toHaveCount(6);
    const before = await sample.boundingBox();

    await sample.getByRole("button", { name: "Flip postcard" }).click();
    const back = sample.getByRole("img", { name: /Back of the sample postcard/ });
    await expect(back).toBeVisible();
    await expect(front).toHaveCount(0);
    await expect(back.locator("[data-sample-slot]")).toHaveCount(4);
    await expect(back.getByText("Mailing panel", { exact: true })).toBeVisible();
    await expect(back.getByText("Inside914 panel", { exact: true })).toBeVisible();
    await expect(sample.getByRole("button", { name: "View front" })).toBeFocused();
    expect((await sample.boundingBox())!.height).toBeCloseTo(before!.height, 0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    // The focused native button supports both Enter and Space without scrolling or navigation.
    await page.keyboard.press("Enter");
    await expect(front).toBeVisible();
    await page.keyboard.press("Space");
    await expect(back).toBeVisible();
    await expect(page).toHaveURL(/\/$/);
    // Finish finite animations before capturing each face for visual review.
    const flipButton = sample.getByRole("button", { name: "View front" });
    await expect(flipButton).toHaveAttribute("aria-pressed", "true");
    await sample.screenshot({ path: `test-results/sample-postcard-back-${width}.png`, animations: "disabled" });
    await flipButton.click();
    await sample.screenshot({ path: `test-results/sample-postcard-front-${width}.png`, animations: "disabled" });
  }

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("button", { name: "Flip postcard" }).click();
  await expect(page.getByRole("img", { name: /Back of the sample postcard/ })).toBeVisible();
  const contentId = await page.getByRole("button", { name: "View front" }).getAttribute("aria-controls");
  await expect(page.locator(`[id="${contentId}"] > div`)).toHaveCSS("transition-property", "none");
});

test("homepage: no sideways scrolling on a phone, and the menu opens", async ({ page }) => {
  for (const width of [320, 375, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of ["/", "/areas", "/faq"]) {
      await page.goto(route);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      if (route === "/areas") await expect(page.getByText("Choose an area to get started", { exact: false })).toBeVisible();
      if (route === "/faq") {
        for (const summary of await page.locator("main summary").all()) await summary.click();
      }
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, `${route} at ${width}px`).toBeLessThanOrEqual(0);
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Flip postcard" })).toBeInViewport({ ratio: 1 });
  await page.getByRole("banner").getByText("Menu", { exact: true }).click();
  await expect(page.locator("header").getByRole("link", { name: "How It Works" }).last()).toBeVisible();
});

test("homepage: desktop navigation stays beside the logo with a scrollbar", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto("/");
  // Headless Chromium usually uses overlay scrollbars. Reserve the same gutter as desktop Chrome.
  await page.addStyleTag({ content: "html { scrollbar-gutter: stable; }" });
  await page.evaluate(() => document.fonts.ready);
  const header = page.getByRole("banner");
  const logo = await header.getByRole("link", { name: "Inside 914 home" }).boundingBox();
  const action = await header.getByRole("link", { name: "Explore Areas", exact: true }).boundingBox();
  expect(action!.y).toBeCloseTo(logo!.y, 0);
});

test("homepage: compact menus have one visible link per destination and dismiss with Escape", async ({ page }) => {
  for (const width of [375, 768, 1440]) {
    await page.setViewportSize({ width, height: 850 });
    await page.goto("/");
    const header = page.getByRole("banner");
    const toggle = header.locator("summary");
    const links = header.getByRole("navigation").getByRole("link");
    await expect(links).toHaveCount(width < 768 ? 0 : 3);
    await toggle.press("Enter");
    await expect(links).toHaveCount(7);
    await expect(header.locator('a[href="/areas"]:visible')).toHaveCount(1);
    await page.keyboard.press("Tab");
    await expect(header.locator("details").getByRole("link").first()).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(toggle).toBeFocused();
    await expect(header.locator("details")).not.toHaveAttribute("open");
  }
});
