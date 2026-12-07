import { expect, test, type Page } from '@playwright/test';
import { seedDemoState } from './helpers/seedDemoState';

const DEMO_APP_URL = '/markdown-explorer/app/?mode=test';

async function expectNoCardOverlaps(page: Page): Promise<void> {
  const boxes = await page.locator('.mindmap-card').evaluateAll((cards) => cards.map((card) => {
    const rect = card.getBoundingClientRect();
    return { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom };
  }));
  for (let i = 0; i < boxes.length; i += 1) {
    for (let j = i + 1; j < boxes.length; j += 1) {
      const a = boxes[i];
      const b = boxes[j];
      expect(a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top).toBe(false);
    }
  }
}

test.describe('Track C: AFFiNE Mind Map / Graph Cards + A+C Expand-to-Read (ER-6, ER-7, ER-8)', () => {
  test('Desktop: Page View <-> Graph Cards, Layouts, Filters, Spotlight & Dock-to-Side Reader, Open in Page View, and Leaf Back-to-Graph', async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, hasTouch: false });
    const page = await context.newPage();
    await seedDemoState(page, { seenTouchGuide: true, skipTour: true });
    await page.goto(DEMO_APP_URL);
    await expect(page.locator('#mdBody')).toBeVisible({ timeout: 20_000 });

    // Open test-basic.md (multiple sections + sibling/related files)
    const targetRow = page.locator('.tree-file[data-filename="test-basic.md"]');
    if (await targetRow.count()) {
      await targetRow.click();
      await expect(page.locator('#mdBody')).toHaveAttribute('data-file-path', /test-basic\.md/);
    }

    // Switch to Graph Cards via topbar mode switch
    await page.locator('.mindmap-mode-switch__btn').nth(1).click();
    await expect(page.locator('.mindmap-canvas')).toBeVisible();
    await expect(page.locator('.mindmap-card--root')).toBeVisible();
    await expect(page.locator('.mindmap-minimap')).toBeVisible();

    await expectNoCardOverlaps(page);

    for (const label of ['Expand to Read', 'Read Page', 'Pivot Graph']) {
      await page.getByRole('button', { name: label, exact: true }).first().hover();
      await expect(page.locator('.tooltip-portal')).toHaveText(label);
    }

    // Switch layouts (Radial, Frames, Mind Map) and toggle a filter
    await page.locator('.mindmap-hud').getByRole('button', { name: 'Radial', exact: true }).click();
    await page.locator('.mindmap-hud').getByRole('button', { name: 'Frames', exact: true }).click();
    await expect(page.locator('.mindmap-frame').first()).toBeVisible();
    await page.locator('.mindmap-hud').getByRole('button', { name: 'Mind Map', exact: true }).click();
    await page.locator('.mindmap-hud__filter').first().click();
    await page.locator('.mindmap-hud__filter').first().click();

    // Drag a section card and Reset Layout
    const sectionCard = page.locator('.mindmap-card--section').first();
    await expect(sectionCard).toBeVisible();
    const beforeBox = await sectionCard.boundingBox();
    if (beforeBox) {
      await page.mouse.move(beforeBox.x + 20, beforeBox.y + 12);
      await page.mouse.down();
      await page.mouse.move(beforeBox.x + 110, beforeBox.y + 60, { steps: 5 });
      await page.mouse.up();
    }
    await page.locator('.mindmap-hud').getByRole('button', { name: 'Reset Layout', exact: true }).click();

    // A+C Expand to Read: click section card -> Centered Spotlight Reader
    await sectionCard.click();
    const spotlight = page.locator('.mindmap-reader--spotlight');
    await expect(spotlight).toBeVisible();
    // A visible dialog is not enough: its flex scroll body previously collapsed to ~30px.
    await expect.poll(() => spotlight.locator('.mindmap-reader__scroll').evaluate((el) => el.clientHeight)).toBeGreaterThan(250);
    await expect(spotlight.locator('.mindmap-reader__body')).toBeVisible();

    // Navigate with ArrowRight and toggle Dock to Side split reader
    await page.keyboard.press('ArrowRight');
    await spotlight.locator('button:has-text("Dock")').click();
    const splitReader = page.locator('.mindmap-reader--split');
    await expect(splitReader).toBeVisible();
    await expect(page.locator('.mindmap-split-resizer')).toBeVisible();

    // Toggle back to Spotlight & close with Escape
    await splitReader.locator('button:has-text("Spotlight"), button:has-text("Center")').click();
    await expect(page.locator('.mindmap-reader--spotlight')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('.mindmap-reader')).toHaveCount(0);

    // Leaf navigation -> "Opened from ... Graph" banner -> Back to Graph restores Graph Cards view
    const leafCard = page.locator('.mindmap-card--leaf').first();
    await expect(leafCard).toBeVisible();
    await leafCard.click();
    const originBanner = page.locator('.mindmap-origin-banner');
    await expect(originBanner).toBeVisible();
    await originBanner.locator('.mindmap-origin-banner__back').click();
    await expect(page.locator('.mindmap-canvas')).toBeVisible();

    // Open a section in Page View from Spotlight
    await page.locator('.mindmap-card--section').first().click();
    await page.locator('.mindmap-reader button:has-text("Open in Page View")').click();
    await expect(page.locator('#mdBody')).toBeVisible();
    await context.close();
  });

  test('Mobile Phone: Switch to Graph Cards via Bottom Dock Mode popover and navigate back', async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const page = await context.newPage();
    await seedDemoState(page, { seenTouchGuide: true, skipTour: true });
    await page.goto(DEMO_APP_URL);
    await expect(page.locator('#mdBody')).toBeVisible({ timeout: 20_000 });

    // Tap Mode in Bottom Thumb Dock -> choose Graph Cards
    await page.locator('[data-help-id="dock-mode"]').click();
    await page.locator('[data-help-id="mode-graph"]').click();
    await expect(page.locator('.mindmap-canvas')).toBeVisible();
    await expectNoCardOverlaps(page);

    // Tap a section card -> Spotlight opens cleanly at mobile size
    const section = page.locator('.mindmap-card--section').first();
    await expect(section).toBeVisible();
    await section.click();
    await expect(page.locator('.mindmap-reader--spotlight')).toBeVisible();
    await page.keyboard.press('Escape');

    // Click a leaf card -> opens file with Back to Graph banner -> restores Graph Cards
    const leaf = page.locator('.mindmap-card--leaf').first();
    if (await leaf.count()) {
      await leaf.click();
      await expect(page.locator('.mindmap-origin-banner')).toBeVisible();
      await page.locator('.mindmap-origin-banner__back').click();
      await expect(page.locator('.mindmap-canvas')).toBeVisible();
    }
    await context.close();
  });
});
