import { expect, test, type Page } from '@playwright/test';
import { seedDemoState } from './helpers/seedDemoState';
import { ALL_THEME_STYLE_OPTIONS } from '../../ui/src/contexts/appStateConstants';

const APP_URL = '/markdown-explorer/app/?mode=test';

async function seedBento(page: Page, tabs = false) {
  await seedDemoState(page, { seenTouchGuide: true, skipTour: true });
  await page.addInitScript((tabView) => {
    localStorage.setItem('markdown-explorer-web-state', JSON.stringify({
      theme: 'dark', themeStyle: 'bento', desktopViewMode: tabView ? 'tabs' : 'focus',
    }));
  }, tabs);
  await page.goto(APP_URL);
  await expect(page.locator('#mdBody')).toBeVisible();
}

test('phone: Bento drawers clear the floating header; real touch hold exposes file actions', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  await seedBento(page);
  await expect(page.locator('html')).toHaveAttribute('data-theme-style', 'bento');
  await page.locator('[data-help-id="dock-files"]').tap();
  const header = await page.locator('.topbar').boundingBox();
  const sidebar = await page.locator('.sidebar').boundingBox();
  expect(sidebar!.y).toBeGreaterThan(header!.y + header!.height);

  const row = page.locator('.tree-file[data-touch-menu-row="true"]').first();
  const rect = await row.boundingBox();
  const cdp = await context.newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: rect!.x + 45, y: rect!.y + rect!.height / 2 }] });
  await page.waitForTimeout(750);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  const sheet = page.locator('.touch-action-sheet');
  await expect(sheet).toBeVisible();
  await sheet.getByRole('menuitem', { name: 'More actions' }).tap();
  await expect(page.locator('.sidebar-item-menu')).toBeVisible();
  await expect(page.locator('.sidebar-item-menu').getByRole('menuitem', { name: 'Copy full path' })).toBeVisible();
  await page.keyboard.press('Escape');
  await page.locator('[data-help-id="dock-files"]').tap();
  await page.locator('[data-help-id="dock-toc"]').tap();
  const toc = await page.locator('.toc-panel').boundingBox();
  expect(toc!.y).toBeGreaterThan(header!.y + header!.height);
  await context.close();
});

test('phone: holding a document link offers Open as scope without navigating away', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  await seedBento(page);
  await page.locator('[data-help-id="dock-files"]').tap();
  await page.locator('.tree-file').filter({ hasText: 'test-navigation.md' }).tap();
  const link = page.locator('#mdBody').getByRole('link', { name: 'Basic rendering', exact: true });
  await expect(link).toBeVisible();
  const rect = (await link.boundingBox())!;
  const cdp = await context.newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 }] });
  await page.waitForTimeout(750);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  const scopeAction = page.locator('.mdn-link-context-menu').getByRole('menuitem', { name: 'Open as scope' });
  await expect(scopeAction).toBeVisible();
  await expect(link).toBeVisible();
  await scopeAction.tap();
  await expect(page.locator('.scope-view')).toBeVisible();
  await context.close();
});

test('phone: quick actions stay at the sheet bottom and source toolbar scrolls without covering text', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  await seedBento(page);
  await page.locator('[data-help-id="dock-more"]').tap();
  await expect(page.locator('.mobile-more-sheet__quick-actions [data-help-id="nav-refresh"]')).toBeVisible();
  const body = page.locator('.mobile-more-sheet__body');
  const quick = page.locator('.mobile-more-sheet__quick-actions');
  expect((await quick.boundingBox())!.y).toBeGreaterThanOrEqual((await body.boundingBox())!.y + (await body.boundingBox())!.height);
  await page.locator('.mobile-more-sheet__close').tap();

  await page.locator('.content__scroll').evaluate((el) => { el.scrollTop = 800; });
  const top = page.locator('.scroll-to-top-btn.is-visible');
  await expect(top).toBeVisible();
  const topBox = (await top.boundingBox())!;
  const dock = (await page.locator('.mobile-thumb-dock').boundingBox())!;
  expect(topBox.y + topBox.height).toBeLessThan(dock.y);
  await top.tap();
  await page.locator('[data-help-id="dock-mode"]').tap();
  await page.locator('[data-help-id="mode-plain"]').tap();
  const toolbar = page.locator('.markdown-formatting-toolbar').first();
  await expect(toolbar).toBeVisible();
  expect(await toolbar.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
  const toolbarBox = (await toolbar.boundingBox())!;
  const editorBox = (await page.locator('.cm-editor').first().boundingBox())!;
  expect(editorBox.y).toBeGreaterThanOrEqual(toolbarBox.y + toolbarBox.height);
  expect(toolbarBox.height).toBeLessThan(70);
  await context.close();
});

test('phone: multiworkspace tabs and add-workspace stay available in the header', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  await seedBento(page, true);
  await expect(page.locator('.desktop-tabbar__tabs-wrap')).toBeVisible();
  const add = page.locator('.desktop-tabbar__new');
  await expect(add).toBeVisible();
  const before = await page.locator('.desktop-tab').count();
  await add.tap();
  await expect(page.locator('.desktop-tab')).toHaveCount(before + 1);
  const addBox = (await add.boundingBox())!;
  expect(addBox.x + addBox.width).toBeLessThanOrEqual(390);
  await context.close();
});

for (const { id: themeStyle } of ALL_THEME_STYLE_OPTIONS) {
  test(`phone: ${themeStyle} uses the available reading width`, async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const page = await context.newPage();
    await seedDemoState(page, { seenTouchGuide: true, skipTour: true });
    await page.addInitScript((style) => {
      localStorage.setItem('markdown-explorer-web-state', JSON.stringify({
        theme: 'dark', themeStyle: style, desktopViewMode: 'tabs',
      }));
    }, themeStyle);
    await page.goto(APP_URL);
    await expect(page.locator('html')).toHaveAttribute('data-theme-style', themeStyle);
    const section = page.locator('#mdBody .mdn-section').first();
    await expect(section).toBeVisible();
    for (const width of [320, 390]) {
      await page.setViewportSize({ width, height: 844 });
      const card = (await section.boundingBox())!;
      expect(card.x).toBeGreaterThanOrEqual(0);
      expect(card.x).toBeLessThanOrEqual(12);
      expect(card.width).toBeGreaterThanOrEqual(width - 30);
      expect(card.x + card.width).toBeLessThanOrEqual(width);
      const nested = (await section.locator('.mdn-section').first().boundingBox())!;
      expect(nested.width).toBeGreaterThanOrEqual(width - 55);
    }
    await context.close();
  });
}

for (const contentPadding of [24, 48]) {
  test(`phone: Theme Remix keeps the explicit ${contentPadding}px reading gutter`, async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const page = await context.newPage();
    await seedDemoState(page, { seenTouchGuide: true, skipTour: true });
    await page.addInitScript((padding) => {
      localStorage.setItem('markdown-explorer-web-state', JSON.stringify({
        theme: 'dark', themeStyle: 'default', desktopViewMode: 'tabs',
        customThemes: [{ id: 'phone-remix', name: 'Phone Remix', baseStyle: 'default',
          createdAt: 1, updatedAt: 1, layout: { contentPadding: padding } }],
        activeCustomThemeId: 'phone-remix',
      }));
    }, contentPadding);
    await page.goto(APP_URL);
    await expect(page.locator('html')).toHaveAttribute('data-custom-theme-id', 'phone-remix');
    const section = page.locator('#mdBody .mdn-section').first();
    await expect(section).toBeVisible();
    for (const width of [320, 390]) {
      await page.setViewportSize({ width, height: 844 });
      const card = (await section.boundingBox())!;
      expect(card.x).toBe(contentPadding);
      expect(card.width).toBeGreaterThanOrEqual(width - contentPadding * 2 - 14);
    }
    await context.close();
  });
}
