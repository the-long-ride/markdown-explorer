import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import {
  detectTouchMobileOrTablet,
  useMobileWebViewport,
} from '../../../ui/src/mobile/viewportMode';
import {
  getMobileTranslations,
  MOBILE_TRANSLATIONS,
} from '../../../ui/src/mobile/mobileTranslations';
import type { AppRuntime } from '../../../ui/src/types';

function ViewportHarness({ appRuntime }: { appRuntime: AppRuntime }) {
  const state = useMobileWebViewport(appRuntime);
  return (
    <div>
      <span data-testid="tier">{state.tier}</span>
      <span data-testid="touch-web">{String(state.isTouchWeb)}</span>
      <span data-testid="phone-web">{String(state.isPhoneWeb)}</span>
      <span data-testid="tablet-web">{String(state.isTabletWeb)}</span>
      <span data-testid="keyboard-open">{String(state.isKeyboardOpen)}</span>
    </div>
  );
}

function mockMatchMedia(isCoarse: boolean) {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: vi.fn((query: string) => ({
      matches: query.includes('pointer: coarse') ? isCoarse : false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

function setNavigatorInfo(userAgent: string, maxTouchPoints: number) {
  Object.defineProperty(navigator, 'userAgent', {
    configurable: true,
    value: userAgent,
  });
  Object.defineProperty(navigator, 'maxTouchPoints', {
    configurable: true,
    value: maxTouchPoints,
  });
}

function verifyAllStringsPresent(
  refObj: Record<string, unknown>,
  targetObj: Record<string, unknown>,
  prefix: string,
) {
  for (const key of Object.keys(refObj)) {
    const path = `${prefix}.${key}`;
    expect(targetObj, `Missing key ${path}`).toHaveProperty(key);
    const refVal = refObj[key];
    const targetVal = targetObj[key];
    if (typeof refVal === 'object' && refVal !== null) {
      expect(typeof targetVal, `${path} should be object`).toBe('object');
      verifyAllStringsPresent(
        refVal as Record<string, unknown>,
        targetVal as Record<string, unknown>,
        path,
      );
    } else {
      expect(typeof targetVal, `${path} should be string`).toBe('string');
      expect((targetVal as string).trim(), `${path} must not be empty`).not.toBe('');
    }
  }
}

describe('detectTouchMobileOrTablet', () => {
  test('returns desktop for non-web runtimes regardless of viewport or touch', () => {
    for (const runtime of ['desktop', 'tauri', 'vscode'] as const) {
      expect(
        detectTouchMobileOrTablet({
          appRuntime: runtime,
          width: 390,
          isCoarsePointer: true,
          userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)',
          maxTouchPoints: 5,
        }),
      ).toBe('desktop');
    }
  });

  test('returns desktop for narrow non-touch desktop windows and wide >1024px viewports', () => {
    expect(
      detectTouchMobileOrTablet({
        appRuntime: 'web',
        width: 640,
        isCoarsePointer: false,
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/126.0',
        maxTouchPoints: 0,
      }),
    ).toBe('desktop');

    expect(
      detectTouchMobileOrTablet({
        appRuntime: 'web',
        width: 1280,
        isCoarsePointer: true,
        userAgent: 'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X)',
        maxTouchPoints: 5,
      }),
    ).toBe('desktop');
  });

  test('returns phone for <= 767px on coarse pointer or mobile UA', () => {
    expect(
      detectTouchMobileOrTablet({
        appRuntime: 'web',
        width: 390,
        isCoarsePointer: true,
        userAgent: 'Mozilla/5.0 (X11; Linux x86_64)',
        maxTouchPoints: 0,
      }),
    ).toBe('phone');

    expect(
      detectTouchMobileOrTablet({
        appRuntime: 'web',
        width: 767,
        isCoarsePointer: false,
        userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Mobile Safari/537.36',
        maxTouchPoints: 5,
      }),
    ).toBe('phone');
  });

  test('returns tablet for 768..1024px on coarse pointer or tablet/iPadOS UA', () => {
    expect(
      detectTouchMobileOrTablet({
        appRuntime: 'web',
        width: 768,
        isCoarsePointer: true,
        userAgent: 'Mozilla/5.0 (X11; Linux x86_64)',
        maxTouchPoints: 0,
      }),
    ).toBe('tablet');

    expect(
      detectTouchMobileOrTablet({
        appRuntime: 'web',
        width: 0,
        isCoarsePointer: true,
        userAgent: '',
        maxTouchPoints: 5,
      }),
    ).toBe('desktop');

    expect(
      detectTouchMobileOrTablet({
        appRuntime: 'web',
        width: 820,
        isCoarsePointer: false,
        userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15',
        maxTouchPoints: 5,
      }),
    ).toBe('tablet');

    expect(
      detectTouchMobileOrTablet({
        appRuntime: 'web',
        width: 900,
        isCoarsePointer: false,
        userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel Tablet) AppleWebKit/537.36 Safari/537.36',
        maxTouchPoints: 5,
      }),
    ).toBe('tablet');
  });
});

describe('useMobileWebViewport', () => {
  const originalUserAgent = navigator.userAgent;
  const originalTouchPoints = navigator.maxTouchPoints;
  const originalVisualViewport = window.visualViewport;

  beforeEach(() => {
    Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value: 390 });
    Object.defineProperty(window, 'innerHeight', { configurable: true, writable: true, value: 844 });
    mockMatchMedia(true);
    setNavigatorInfo('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)', 5);
  });

  afterEach(() => {
    setNavigatorInfo(originalUserAgent, originalTouchPoints);
    Object.defineProperty(window, 'visualViewport', {
      configurable: true,
      writable: true,
      value: originalVisualViewport,
    });
  });

  test('tracks tier transitions on resize and keeps non-touch narrow desktop as desktop', () => {
    render(<ViewportHarness appRuntime="web" />);
    expect(screen.getByTestId('tier')).toHaveTextContent('phone');
    expect(screen.getByTestId('phone-web')).toHaveTextContent('true');
    expect(screen.getByTestId('tablet-web')).toHaveTextContent('false');
    expect(screen.getByTestId('touch-web')).toHaveTextContent('true');

    act(() => {
      Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value: 820 });
      window.dispatchEvent(new Event('resize'));
    });
    expect(screen.getByTestId('tier')).toHaveTextContent('tablet');
    expect(screen.getByTestId('tablet-web')).toHaveTextContent('true');

    act(() => {
      mockMatchMedia(false);
      setNavigatorInfo('Mozilla/5.0 (Windows NT 10.0; Win64; x64)', 0);
      Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value: 640 });
      window.dispatchEvent(new Event('resize'));
    });
    expect(screen.getByTestId('tier')).toHaveTextContent('desktop');
    expect(screen.getByTestId('touch-web')).toHaveTextContent('false');
  });

  test('detects virtual keyboard via visualViewport shrink > 140px and editable focus', () => {
    const vvListeners = new Map<string, Set<() => void>>();
    const mockVisualViewport = {
      height: 844,
      width: 390,
      addEventListener: vi.fn((type: string, cb: () => void) => {
        if (!vvListeners.has(type)) vvListeners.set(type, new Set());
        vvListeners.get(type)!.add(cb);
      }),
      removeEventListener: vi.fn((type: string, cb: () => void) => {
        vvListeners.get(type)?.delete(cb);
      }),
    };
    Object.defineProperty(window, 'visualViewport', {
      configurable: true,
      writable: true,
      value: mockVisualViewport,
    });

    const input = document.createElement('input');
    const cmWrapper = document.createElement('div');
    cmWrapper.className = 'cm-editor';
    const cmContent = document.createElement('div');
    cmContent.setAttribute('contenteditable', 'true');
    cmWrapper.appendChild(cmContent);
    document.body.appendChild(input);
    document.body.appendChild(cmWrapper);

    render(<ViewportHarness appRuntime="web" />);
    expect(screen.getByTestId('keyboard-open')).toHaveTextContent('false');

    act(() => {
      mockVisualViewport.height = 520;
      vvListeners.get('resize')?.forEach((cb) => cb());
    });
    expect(screen.getByTestId('keyboard-open')).toHaveTextContent('true');

    act(() => {
      mockVisualViewport.height = 844;
      vvListeners.get('resize')?.forEach((cb) => cb());
    });
    expect(screen.getByTestId('keyboard-open')).toHaveTextContent('false');

    act(() => {
      input.focus();
      fireEvent.focusIn(input);
    });
    expect(screen.getByTestId('keyboard-open')).toHaveTextContent('true');

    act(() => {
      input.blur();
      fireEvent.focusOut(input);
    });
    expect(screen.getByTestId('keyboard-open')).toHaveTextContent('false');

    act(() => {
      fireEvent.focusIn(cmContent);
    });
    expect(screen.getByTestId('keyboard-open')).toHaveTextContent('true');

    // Textarea triggers keyboard; checkbox and plain div do not
    const textarea = document.createElement('textarea');
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    const plainDiv = document.createElement('div');
    document.body.append(textarea, checkbox, plainDiv);

    act(() => {
      fireEvent.focusOut(cmContent);
      fireEvent.focusIn(checkbox);
    });
    expect(screen.getByTestId('keyboard-open')).toHaveTextContent('false');

    act(() => {
      fireEvent.focusIn(textarea);
    });
    expect(screen.getByTestId('keyboard-open')).toHaveTextContent('true');

    act(() => {
      fireEvent.focusOut(textarea);
      fireEvent.focusIn(plainDiv);
    });
    expect(screen.getByTestId('keyboard-open')).toHaveTextContent('false');

    // visualViewport height growth updates baseline & small resize keeps baseline updated
    act(() => {
      mockVisualViewport.height = 900;
      vvListeners.get('resize')?.forEach((cb) => cb());
      window.dispatchEvent(new Event('resize'));
    });
    expect(screen.getByTestId('keyboard-open')).toHaveTextContent('false');
  });

  test('stays desktop and skips listeners when appRuntime is desktop', () => {
    render(<ViewportHarness appRuntime="desktop" />);
    expect(screen.getByTestId('tier')).toHaveTextContent('desktop');
    expect(screen.getByTestId('keyboard-open')).toHaveTextContent('false');
  });
});

describe('MOBILE_TRANSLATIONS 9-locale parity', () => {
  const locales = ['en', 'vi', 'fr', 'es', 'zh', 'no', 'ja', 'ko', 'ru'] as const;

  test('covers all 9 locales with non-empty localized copy and fallback resolution', () => {
    const enTemplate = MOBILE_TRANSLATIONS.en as unknown as Record<string, unknown>;
    for (const lang of locales) {
      const copy = MOBILE_TRANSLATIONS[lang] as unknown as Record<string, unknown>;
      expect(copy, `Missing locale ${lang}`).toBeDefined();
      verifyAllStringsPresent(enTemplate, copy, lang);
      if (lang !== 'en') {
        expect(MOBILE_TRANSLATIONS[lang].helpDialog.whatLabel).not.toBe(
          MOBILE_TRANSLATIONS.en.helpDialog.whatLabel,
        );
        expect(MOBILE_TRANSLATIONS[lang].actionSheet.copyTable).not.toBe(
          MOBILE_TRANSLATIONS.en.actionSheet.copyTable,
        );
      }
    }

    expect(getMobileTranslations('fr-FR')).toBe(MOBILE_TRANSLATIONS.fr);
    expect(getMobileTranslations('unknown')).toBe(MOBILE_TRANSLATIONS.en);
    expect(getMobileTranslations(undefined)).toBe(MOBILE_TRANSLATIONS.en);
  });
});
