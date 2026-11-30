import { expect, test, type Page } from '@playwright/test';
import { seedDemoState, TOUCH_GUIDE_KEY } from './helpers/seedDemoState';

const DEMO_APP_URL = '/markdown-explorer/app/?mode=test';

async function waitForDemoDocument(page: Page) {
  await expect(page.locator('#mdBody')).toBeVisible({ timeout: 20_000 });
}

async function dispatchTouchHoldRelease(page: Page, selector: string, opts?: { durationMs?: number; moveDx?: number }) {
  const durationMs = opts?.durationMs ?? 520;
  const moveDx = opts?.moveDx ?? 0;
  await page.evaluate(
    async ({ sel, ms, dx }) => {
      const el = document.querySelector(sel) as HTMLElement | null;
      if (!el) throw new Error(`Element not found: ${sel}`);
      const rect = el.getBoundingClientRect();
      const x = Math.round(rect.left + rect.width / 2);
      const y = Math.round(rect.top + rect.height / 2);
      const mk = (type: string, cx: number, cy: number) =>
        new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 11, pointerType: 'touch', clientX: cx, clientY: cy, isPrimary: true });
      el.dispatchEvent(mk('pointerdown', x, y));
      await new Promise((r) => setTimeout(r, 150));
      if (dx !== 0) {
        el.dispatchEvent(mk('pointermove', x + dx, y));
      }
      await new Promise((r) => setTimeout(r, Math.max(20, ms - 150)));
      el.dispatchEvent(mk('pointerup', x + dx, y));
    },
    { sel: selector, ms: durationMs, dx: moveDx },
  );
}

async function dispatchTouchSwipe(page: Page, selector: string, dx: number) {
  await page.evaluate(
    async ({ sel, deltaX }) => {
      const el = document.querySelector(sel) as HTMLElement | null;
      if (!el) throw new Error(`Swipe target not found: ${sel}`);
      const rect = el.getBoundingClientRect();
      const startX = Math.round(rect.left + rect.width / 2);
      const startY = Math.round(rect.top + Math.min(rect.height / 2, 180));
      const mk = (type: string, cx: number, cy: number) =>
        new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 21, pointerType: 'touch', clientX: cx, clientY: cy, isPrimary: true });
      el.dispatchEvent(mk('pointerdown', startX, startY));
      await new Promise((r) => setTimeout(r, 20));
      window.dispatchEvent(mk('pointermove', startX + deltaX * 0.5, startY));
      await new Promise((r) => setTimeout(r, 20));
      window.dispatchEvent(mk('pointermove', startX + deltaX, startY));
      window.dispatchEvent(mk('pointerup', startX + deltaX, startY));
    },
    { sel: selector, deltaX: dx },
  );
}

test.describe('Track B: Mobile & Tablet Web UX (ER-2, ER-3, ER-4, ER-5)', () => {
  test('ER-5: First-open 3-gesture Touch Guide Modal, TourGuide suppression on phone, no second-tab re-trigger, and 14-day inactivity re-trigger', async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const page = await context.newPage();
    await seedDemoState(page, { seenTouchGuide: false });
    await page.goto(DEMO_APP_URL);
    await waitForDemoDocument(page);

    // Touch Guide Modal appears on first open with practice button; desktop tour does NOT launch on phone
    const guideModal = page.locator('.touch-guide-modal');
    await expect(guideModal).toBeVisible();
    await expect(page.locator('.tour-guide-overlay')).toHaveCount(0);

    // Practice button hold-release succeeds
    await dispatchTouchHoldRelease(page, '.touch-guide-practice-btn');
    await expect(guideModal.locator('.touch-guide-practice-btn.is-practice-done')).toBeVisible();

    // Dismiss persists record
    await guideModal.locator('.touch-guide-modal__confirm').click();
    await expect(guideModal).toBeHidden();

    // Second browser tab in same context does NOT re-trigger
    const secondTab = await context.newPage();
    await secondTab.goto(DEMO_APP_URL);
    await waitForDemoDocument(secondTab);
    await expect(secondTab.locator('.touch-guide-modal')).toHaveCount(0);
    await secondTab.close();

    // 14+ days of inactivity re-triggers Touch Guide Modal
    const fifteenDaysAgo = Date.now() - 15 * 24 * 60 * 60 * 1000;
    await page.evaluate(({ key, ts }) => {
      window.localStorage.setItem(key, JSON.stringify({ seenAt: ts, lastActiveAt: ts }));
    }, { key: TOUCH_GUIDE_KEY, ts: fifteenDaysAgo });
    await page.reload();
    await waitForDemoDocument(page);
    await expect(page.locator('.touch-guide-modal')).toBeVisible();
    await context.close();
  });

  test('ER-2 & ER-4: Phone Option 3 minimal topbar, 5-slot thumb dock, hold-release Help, Action Sheets, Focus Mode hide', async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const page = await context.newPage();
    await seedDemoState(page, { seenTouchGuide: true });
    await page.goto(DEMO_APP_URL);
    await waitForDemoDocument(page);

    // Phone web class & 5-slot dock visible; desktop nav actions hidden
    await expect(page.locator('.app.app--mobile-web')).toBeVisible();
    await expect(page.locator('.topbar__nav-actions')).toBeHidden();
    const dockButtons = page.locator('.mobile-thumb-dock__btn');
    await expect(dockButtons).toHaveCount(5);

    // Hold-release (>450ms) on Files dock button opens TouchHelpDialog without opening sidebar
    await dispatchTouchHoldRelease(page, '[data-help-id="dock-files"]', { moveDx: 24 });
    await expect(page.locator('.touch-help-dialog')).toHaveCount(0); // cancelled by >10px move

    await dispatchTouchHoldRelease(page, '[data-help-id="dock-files"]');
    await expect(page.locator('.touch-help-dialog')).toBeVisible();
    await page.locator('.touch-help-dialog__close').click();
    await expect(page.locator('.touch-help-dialog')).toHaveCount(0);

    // Tap Files opens slide-over drawer; hold-release a file row opens TouchActionSheet with ⓘ Help
    await page.locator('[data-help-id="dock-files"]').click();
    await expect(page.locator('.sidebar:not(.is-collapsed)')).toBeVisible();
    await dispatchTouchHoldRelease(page, '.tree-file[data-touch-menu-row="true"]');
    const actionSheet = page.locator('.touch-action-sheet');
    await expect(actionSheet).toBeVisible();
    await actionSheet.locator('.touch-action-sheet__help-btn').click();
    await expect(page.locator('.touch-help-dialog')).toBeVisible();
    await page.locator('.touch-help-dialog__close').click();

    // Open More sheet -> Focus Mode hides bottom thumb dock
    await page.locator('[data-help-id="dock-more"]').click();
    await expect(page.locator('.mobile-more-sheet')).toBeVisible();
    await page.locator('.mobile-more-sheet [data-help-id="action-focus"]').click();
    await expect(page.locator('.app.app--focus-mode')).toBeVisible();
    await expect(page.locator('.mobile-thumb-dock')).toHaveCount(0);
    await page.locator('.exit-focus-btn').click();
    await expect(page.locator('.mobile-thumb-dock')).toBeVisible();

    // In-document heading hold-release opens TouchActionSheet with ⓘ Help
    await dispatchTouchHoldRelease(page, '#mdBody h1, #mdBody h2');
    await expect(page.locator('.touch-action-sheet')).toBeVisible();
    await page.locator('.touch-action-sheet__close-btn').click();
    await context.close();
  });

  test('ER-2: Tablet (768x1024) hides bottom dock and keeps adaptive topbar; Desktop unchanged', async ({ browser }) => {
    const tabletCtx = await browser.newContext({ viewport: { width: 768, height: 1024 }, hasTouch: true, isMobile: false });
    const tabletPage = await tabletCtx.newPage();
    await seedDemoState(tabletPage, { seenTouchGuide: true, skipTour: true });
    await tabletPage.goto(DEMO_APP_URL);
    await waitForDemoDocument(tabletPage);
    await expect(tabletPage.locator('.app.app--tablet-web')).toBeVisible();
    await expect(tabletPage.locator('.mobile-thumb-dock')).toHaveCount(0);
    await expect(tabletPage.locator('.mindmap-mode-switch')).toBeVisible();
    await tabletCtx.close();

    const desktopCtx = await browser.newContext({ viewport: { width: 1280, height: 800 }, hasTouch: false, isMobile: false });
    const desktopPage = await desktopCtx.newPage();
    await seedDemoState(desktopPage, { seenTouchGuide: true, skipTour: true });
    await desktopPage.goto(DEMO_APP_URL);
    await waitForDemoDocument(desktopPage);
    await expect(desktopPage.locator('.app--mobile-web, .app--tablet-web')).toHaveCount(0);
    await expect(desktopPage.locator('.mobile-thumb-dock')).toHaveCount(0);
    await desktopCtx.close();
  });

  test('ER-3: Horizontal swipe navigates Back/Forward on document body and is blocked on wide tables', async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const page = await context.newPage();
    await seedDemoState(page, { seenTouchGuide: true });
    await page.goto(DEMO_APP_URL);
    await waitForDemoDocument(page);

    // Open Files drawer and navigate to test-large-table.md so Back history exists
    await page.locator('[data-help-id="dock-files"]').click();
    const firstFilePath = await page.locator('#mdBody').getAttribute('data-file-path');
    await page.locator('.tree-file[data-filename="test-large-table.md"]').click();
    await expect(page.locator('#mdBody')).toHaveAttribute('data-file-path', /test-large-table\.md/);

    // Swipe on a horizontally scrollable wide table does NOT navigate back
    const hasWideTable = await page.evaluate(() => {
      const wrap = document.querySelector('#mdBody .mdn-table-wrap') as HTMLElement | null;
      return Boolean(wrap && wrap.scrollWidth > wrap.clientWidth + 2);
    });
    if (hasWideTable) {
      await dispatchTouchSwipe(page, '#mdBody .mdn-table-wrap table', 120);
      await expect(page.locator('#mdBody')).toHaveAttribute('data-file-path', /test-large-table\.md/);
    }

    // Swipe right on non-scrollable document body navigates Back to previous document
    await dispatchTouchSwipe(page, '#mdBody h1, #mdBody p', 120);
    if (firstFilePath) {
      await expect(page.locator('#mdBody')).toHaveAttribute('data-file-path', firstFilePath);
    }

    // Swipe left navigates Forward back to test-large-table.md
    await dispatchTouchSwipe(page, '#mdBody h1, #mdBody p', -120);
    await expect(page.locator('#mdBody')).toHaveAttribute('data-file-path', /test-large-table\.md/);
    await context.close();
  });
});
