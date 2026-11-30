import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';
import {
  isMobileOrTabletVisitor,
  resolveWebsiteEntryTarget,
} from '../../../website/entry-routing.js';

const DESKTOP_CHROME_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';
const MAC_DESKTOP_UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15';
const IPHONE_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
const ANDROID_PHONE_UA =
  'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36';
const ANDROID_TABLET_UA =
  'Mozilla/5.0 (Linux; Android 13; SM-X710) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';
const IPAD_CLASSIC_UA =
  'Mozilla/5.0 (iPad; CPU OS 12_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/12.1 Mobile/15E148 Safari/604.1';

describe('website/entry-routing', () => {
  test('routes landing section hashes to landing.html on all devices', () => {
    for (const hash of ['#features', '#gallery', '#video-demo', '#download', '#faq']) {
      expect(
        resolveWebsiteEntryTarget({
          hash,
          userAgent: DESKTOP_CHROME_UA,
          isCoarsePointer: false,
          maxTouchPoints: 0,
          viewportWidth: 1280,
        }),
      ).toBe(`landing.html${hash}`);

      expect(
        resolveWebsiteEntryTarget({
          hash,
          userAgent: IPHONE_UA,
          isCoarsePointer: true,
          maxTouchPoints: 5,
          viewportWidth: 390,
        }),
      ).toBe(`landing.html${hash}`);
    }
  });

  test('routes explicit ?mode= visits to app/?mode=... on any device', () => {
    expect(
      resolveWebsiteEntryTarget({
        search: '?mode=web',
        userAgent: IPHONE_UA,
        isCoarsePointer: true,
        maxTouchPoints: 5,
        viewportWidth: 390,
      }),
    ).toBe('app/?mode=web');

    expect(
      resolveWebsiteEntryTarget({
        search: '?mode=test',
        userAgent: MAC_DESKTOP_UA,
        isCoarsePointer: true,
        maxTouchPoints: 5,
        viewportWidth: 768,
      }),
    ).toBe('app/?mode=test');

    expect(
      resolveWebsiteEntryTarget({
        search: '?mode=file',
        userAgent: ANDROID_PHONE_UA,
        isCoarsePointer: true,
        maxTouchPoints: 5,
        viewportWidth: 390,
      }),
    ).toBe('app/?mode=web');

    expect(
      resolveWebsiteEntryTarget({
        search: '?utm_source=landing&mode=test',
        userAgent: IPHONE_UA,
        isCoarsePointer: true,
        maxTouchPoints: 5,
        viewportWidth: 390,
      }),
    ).toBe('app/?mode=test');

    expect(
      resolveWebsiteEntryTarget({
        search: '?mode=',
        userAgent: IPHONE_UA,
        isCoarsePointer: true,
        maxTouchPoints: 5,
        viewportWidth: 390,
      }),
    ).toBe('app/?mode=web');
  });

  test('routes mobile and tablet visitors without ?mode= to landing.html', () => {
    expect(
      resolveWebsiteEntryTarget({
        userAgent: DESKTOP_CHROME_UA,
        isCoarsePointer: true,
        maxTouchPoints: 5,
        viewportWidth: 390,
      }),
    ).toBe('landing.html');

    expect(
      resolveWebsiteEntryTarget({
        userAgent: DESKTOP_CHROME_UA,
        isCoarsePointer: true,
        maxTouchPoints: 5,
        viewportWidth: 768,
      }),
    ).toBe('landing.html');

    expect(
      resolveWebsiteEntryTarget({
        userAgent: DESKTOP_CHROME_UA,
        isCoarsePointer: true,
        maxTouchPoints: 5,
        viewportWidth: 1024,
      }),
    ).toBe('landing.html');

    expect(
      resolveWebsiteEntryTarget({
        hash: '#top',
        userAgent: MAC_DESKTOP_UA,
        isCoarsePointer: false,
        maxTouchPoints: 5,
        viewportWidth: 1180,
      }),
    ).toBe('landing.html#top');

    expect(
      resolveWebsiteEntryTarget({
        search: '?utm_source=qr',
        userAgent: ANDROID_TABLET_UA,
        isCoarsePointer: false,
        maxTouchPoints: 0,
        viewportWidth: 1200,
      }),
    ).toBe('landing.html');

    expect(
      isMobileOrTabletVisitor({
        userAgent: IPAD_CLASSIC_UA,
        isCoarsePointer: false,
        maxTouchPoints: 0,
        viewportWidth: 1024,
      }),
    ).toBe(true);
  });

  test('keeps desktop and narrow non-touch desktop windows on app/?mode=web', () => {
    expect(
      resolveWebsiteEntryTarget({
        userAgent: DESKTOP_CHROME_UA,
        isCoarsePointer: false,
        maxTouchPoints: 0,
        viewportWidth: 640,
      }),
    ).toBe('app/?mode=web');

    expect(
      resolveWebsiteEntryTarget({
        userAgent: DESKTOP_CHROME_UA,
        isCoarsePointer: false,
        maxTouchPoints: 0,
        viewportWidth: 1280,
      }),
    ).toBe('app/?mode=web');

    expect(
      resolveWebsiteEntryTarget({
        userAgent: DESKTOP_CHROME_UA,
        isCoarsePointer: true,
        maxTouchPoints: 10,
        viewportWidth: 1280,
      }),
    ).toBe('app/?mode=web');

    expect(
      isMobileOrTabletVisitor({
        userAgent: MAC_DESKTOP_UA,
        isCoarsePointer: false,
        maxTouchPoints: 0,
        viewportWidth: 800,
      }),
    ).toBe(false);

    expect(isMobileOrTabletVisitor({ isCoarsePointer: true })).toBe(false);
    expect(isMobileOrTabletVisitor()).toBe(false);
    expect(resolveWebsiteEntryTarget()).toBe('app/?mode=web');
  });

  test('exposes browser global and is wired synchronously in website/index.html', () => {
    const globalApi = (globalThis as { MdeWebsiteEntryRouting?: unknown })
      .MdeWebsiteEntryRouting as
      | {
          resolveWebsiteEntryTarget?: typeof resolveWebsiteEntryTarget;
          isMobileOrTabletVisitor?: typeof isMobileOrTabletVisitor;
        }
      | undefined;
    expect(globalApi?.resolveWebsiteEntryTarget).toBe(resolveWebsiteEntryTarget);
    expect(globalApi?.isMobileOrTabletVisitor).toBe(isMobileOrTabletVisitor);

    const indexPath = path.resolve(__dirname, '../../../website/index.html');
    const indexHtml = fs.readFileSync(indexPath, 'utf8');
    expect(indexHtml).toContain('entry-routing.js');
    expect(indexHtml).toContain('resolveWebsiteEntryTarget');
    expect(indexHtml).toContain('app/?mode=web');
    expect(indexHtml).not.toContain('landing=1');
  });
});
