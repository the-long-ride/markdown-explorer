import type { Page } from '@playwright/test';

export const TOUCH_GUIDE_KEY = 'markdown-explorer.touch-guide.v1';

export interface SeedDemoStateOptions {
  seenTouchGuide?: boolean;
  skipTour?: boolean;
  lastActiveAt?: number;
}

export async function seedDemoState(page: Page, options?: SeedDemoStateOptions): Promise<void> {
  await page.addInitScript(
    ({ seenTouchGuide, skipTour, lastActiveAt, guideKey }) => {
      window.localStorage.setItem('markdown-explorer-terms-accepted', 'true');
      window.localStorage.setItem('markdown-explorer-theme-onboarding-complete', 'true');
      if (skipTour) {
        window.localStorage.setItem('markdown-explorer-user-tour-complete-v1', 'true');
      }
      window.localStorage.setItem(
        'markdown-explorer-support-prompt-state-v1',
        JSON.stringify({
          totalUsageMs: 0,
          lastPromptUsageMs: 0,
          neverShowAgain: true,
          webPromptCount: 1,
          webFilesOpenedSinceReset: 0,
          webUsageMsSinceReset: 0,
          webLastResetTimestampMs: Date.now(),
        }),
      );
      if (seenTouchGuide && !window.localStorage.getItem(guideKey)) {
        window.localStorage.setItem(
          guideKey,
          JSON.stringify({
            seenAt: lastActiveAt ?? Date.now(),
            lastActiveAt: lastActiveAt ?? Date.now(),
          }),
        );
      }
    },
    {
      seenTouchGuide: options?.seenTouchGuide ?? false,
      skipTour: options?.skipTour ?? false,
      lastActiveAt: options?.lastActiveAt,
      guideKey: TOUCH_GUIDE_KEY,
    },
  );
}
