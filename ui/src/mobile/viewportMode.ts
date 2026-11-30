import { useEffect, useRef, useState } from 'react';
import type { AppRuntime } from '../types';

export type MobileDeviceTier = 'desktop' | 'tablet' | 'phone';

export interface MobileViewportEnv {
  appRuntime: AppRuntime;
  width: number;
  isCoarsePointer: boolean;
  userAgent: string;
  maxTouchPoints: number;
}

export interface MobileViewportState {
  tier: MobileDeviceTier;
  isTouchWeb: boolean;
  isPhoneWeb: boolean;
  isTabletWeb: boolean;
  isKeyboardOpen: boolean;
}

const PHONE_MAX_WIDTH_PX = 767;
const TABLET_MAX_WIDTH_PX = 1024;
const KEYBOARD_SHRINK_THRESHOLD_PX = 140;

const PHONE_UA_REGEX = /android.*mobile|iphone|ipod|blackberry|iemobile|opera mini|windows phone|webos/i;
const TABLET_UA_REGEX = /ipad|tablet|playbook|silk|(android(?!.*mobile))/i;
const NON_TEXT_INPUT_TYPES = new Set([
  'checkbox',
  'radio',
  'button',
  'submit',
  'reset',
  'file',
  'hidden',
  'range',
  'color',
]);

export function detectTouchMobileOrTablet(env: MobileViewportEnv): MobileDeviceTier {
  if (env.appRuntime !== 'web') return 'desktop';
  if (!Number.isFinite(env.width) || env.width <= 0 || env.width > TABLET_MAX_WIDTH_PX) {
    return 'desktop';
  }

  const ua = env.userAgent || '';
  const isIpadOs = /macintosh/i.test(ua) && env.maxTouchPoints > 1;
  const isMobileOrTabletUa = PHONE_UA_REGEX.test(ua) || TABLET_UA_REGEX.test(ua) || isIpadOs;
  const isTouchDevice = (env.isCoarsePointer && env.width <= TABLET_MAX_WIDTH_PX) || isMobileOrTabletUa;

  if (!isTouchDevice) return 'desktop';
  return env.width <= PHONE_MAX_WIDTH_PX ? 'phone' : 'tablet';
}

function readViewportEnv(appRuntime: AppRuntime): MobileViewportEnv {
  const isCoarsePointer = typeof window.matchMedia === 'function'
    ? window.matchMedia('(pointer: coarse)').matches
    : false;

  return {
    appRuntime,
    width: window.innerWidth,
    isCoarsePointer,
    userAgent: navigator.userAgent,
    maxTouchPoints: navigator.maxTouchPoints ?? 0,
  };
}

function isEditableFocusTarget(target: EventTarget | null): boolean {
  if (!target || typeof (target as Element).closest !== 'function') return false;
  const element = target as Element;
  if (element.closest('.cm-editor, [contenteditable="true"], [contenteditable=""]')) {
    return true;
  }
  if (element.tagName === 'TEXTAREA') return true;
  if (element.tagName === 'INPUT') {
    const type = ((element as HTMLInputElement).type || 'text').toLowerCase();
    return !NON_TEXT_INPUT_TYPES.has(type);
  }
  return false;
}

export function useMobileWebViewport(appRuntime: AppRuntime): MobileViewportState {
  const [tier, setTier] = useState<MobileDeviceTier>(() =>
    detectTouchMobileOrTablet(readViewportEnv(appRuntime)),
  );
  const [vvKeyboardOpen, setVvKeyboardOpen] = useState(false);
  const [focusKeyboardOpen, setFocusKeyboardOpen] = useState(false);
  const baselineHeightRef = useRef<number>(
    Math.max(window.innerHeight, window.visualViewport?.height ?? 0),
  );
  const lastWidthRef = useRef<number>(window.innerWidth);

  useEffect(() => {
    const syncTier = () => {
      setTier(detectTouchMobileOrTablet(readViewportEnv(appRuntime)));
    };
    syncTier();

    if (appRuntime !== 'web') {
      setVvKeyboardOpen(false);
      setFocusKeyboardOpen(false);
      return;
    }

    const handleResize = () => {
      syncTier();
      const width = window.innerWidth;
      const vvHeight = window.visualViewport?.height ?? window.innerHeight;
      if (Math.abs(width - lastWidthRef.current) > 40) {
        lastWidthRef.current = width;
        baselineHeightRef.current = Math.max(window.innerHeight, vvHeight);
      } else if (vvHeight > baselineHeightRef.current) {
        baselineHeightRef.current = vvHeight;
      }
    };

    const handleVisualViewportResize = () => {
      const vv = window.visualViewport;
      if (!vv) return;
      if (vv.height > baselineHeightRef.current) {
        baselineHeightRef.current = vv.height;
      }
      const drop = baselineHeightRef.current - vv.height;
      setVvKeyboardOpen(drop > KEYBOARD_SHRINK_THRESHOLD_PX);
    };

    const handleFocusIn = (event: FocusEvent) => {
      setFocusKeyboardOpen(
        isEditableFocusTarget(event.target) || isEditableFocusTarget(document.activeElement),
      );
    };

    const handleFocusOut = (event: FocusEvent) => {
      setFocusKeyboardOpen(isEditableFocusTarget(event.relatedTarget));
    };

    const mediaQuery = typeof window.matchMedia === 'function'
      ? window.matchMedia('(pointer: coarse)')
      : null;

    window.addEventListener('resize', handleResize);
    mediaQuery?.addEventListener?.('change', syncTier);
    window.visualViewport?.addEventListener('resize', handleVisualViewportResize);
    document.addEventListener('focusin', handleFocusIn);
    document.addEventListener('focusout', handleFocusOut);

    return () => {
      window.removeEventListener('resize', handleResize);
      mediaQuery?.removeEventListener?.('change', syncTier);
      window.visualViewport?.removeEventListener('resize', handleVisualViewportResize);
      document.removeEventListener('focusin', handleFocusIn);
      document.removeEventListener('focusout', handleFocusOut);
    };
  }, [appRuntime]);

  const isTouchWeb = tier !== 'desktop';
  return {
    tier,
    isTouchWeb,
    isPhoneWeb: tier === 'phone',
    isTabletWeb: tier === 'tablet',
    isKeyboardOpen: isTouchWeb && (vvKeyboardOpen || focusKeyboardOpen),
  };
}
