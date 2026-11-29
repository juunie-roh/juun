import { expect, test } from "@playwright/test";

/**
 * With `cacheComponents`, Next keeps the intercepted `@dialog/(.)timeline/[id]`
 * segment alive in a hidden <Activity> after the dialog closes. Re-entering
 * the same route must reopen the dialog rather than restore its closed state.
 */
test("timeline dialog reopens on repeated entry", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));

  await page.goto("/ko");

  // Hidden Activity content stays in the DOM, so only match visible links.
  const entry = page
    .locator('main a[href*="/timeline/"]')
    .filter({ visible: true })
    .first();
  const href = await entry.getAttribute("href");
  expect(href).toBeTruthy();

  const dialog = page.getByRole("dialog");

  for (let i = 0; i < 3; i++) {
    await entry.click();
    await expect(page).toHaveURL(new RegExp(`${href}$`));
    await expect(dialog).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(page).toHaveURL(/\/ko$/);
    await expect(dialog).toBeHidden();

    // A leftover Radix modal lock would leave the page unclickable.
    await expect(page.locator("body")).not.toHaveCSS("pointer-events", "none");
  }

  expect(errors).toEqual([]);
});
