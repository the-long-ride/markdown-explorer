import { expect, test } from '@playwright/test';

const ROOT_ENTRY = '/markdown-explorer/';

test.describe('Track A: Mobile/Tablet vs Desktop default entry routing (ER-1)', () => {
  test('redirects phone touch visitor on / to landing.html and preserves #download hash', async ({ browser }) => {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
    });
    const page = await context.newPage();
    await page.goto(`${ROOT_ENTRY}#download`);
    await page.waitForURL(/\/markdown-explorer\/landing\.html#download$/);
    await expect(page.locator('#download')).toBeVisible();
    await context.close();
  });

  test('redirects tablet touch visitor on / to landing.html and allows entering web app via Open App', async ({ browser }) => {
    const context = await browser.newContext({
      viewport: { width: 768, height: 1024 },
      hasTouch: true,
      isMobile: false,
      userAgent: 'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
    });
    const page = await context.newPage();
    await page.goto(ROOT_ENTRY);
    await page.waitForURL(/\/markdown-explorer\/landing\.html$/);
    const openAppLink = page.locator('a[href="app/?mode=web"]').first();
    await expect(openAppLink).toBeVisible();
    await openAppLink.click();
    await page.waitForURL(/\/markdown-explorer\/app\/\?mode=web$/);
    await context.close();
  });

  test('allows explicit ?mode=web on mobile to enter web app directly', async ({ browser }) => {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });
    const page = await context.newPage();
    await page.goto(`${ROOT_ENTRY}?mode=web`);
    await page.waitForURL(/\/markdown-explorer\/app\/\?mode=web$/);
    await context.close();
  });

  test('redirects desktop (1280x800) and narrow non-touch desktop (640x800) on / to app/?mode=web', async ({ browser }) => {
    for (const viewport of [{ width: 1280, height: 800 }, { width: 640, height: 800 }]) {
      const context = await browser.newContext({ viewport, hasTouch: false, isMobile: false });
      const page = await context.newPage();
      await page.goto(ROOT_ENTRY);
      await page.waitForURL(/\/markdown-explorer\/app\/\?mode=web$/);
      await context.close();
    }
  });
});
