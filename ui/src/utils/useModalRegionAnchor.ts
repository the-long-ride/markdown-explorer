import { useEffect } from 'react';

// Keeps `--measured-header-bottom` on :root in sync with the real rendered
// bottom edge of the app header bar (topbar or desktop tab bar).
//
// Dialog geometry (.mdn-app-modal-region) anchors to this measurement so the
// gap between the header and modal cards can never collapse to zero — not at
// high zoom levels, not when a theme renders the header taller than its
// --topbar-h token, and not when the tab bar replaces the topbar.
export function useModalRegionAnchor() {
  useEffect(() => {
    let frame = 0;
    let observed: Element | null = null;

    const root = document.documentElement;
    // jsdom (and some embedded webviews) lack ResizeObserver — degrade to
    // resize-event-only measurement instead of crashing.
    const resizeObserver = typeof ResizeObserver === 'function'
      ? new ResizeObserver(() => schedule())
      : null;

    const measure = () => {
      frame = 0;
      const header = document.querySelector('.topbar') ?? document.querySelector('.desktop-tabbar');
      if (header !== observed) {
        if (observed && resizeObserver) resizeObserver.unobserve(observed);
        if (header && resizeObserver) resizeObserver.observe(header);
        observed = header;
      }
      if (!header) {
        root.style.removeProperty('--measured-header-bottom');
        return;
      }
      const bottom = header.getBoundingClientRect().bottom;
      if (Number.isFinite(bottom)) root.style.setProperty('--measured-header-bottom', `${Math.max(0, bottom)}px`);
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };

    // A Suspense boundary can mount the header after this effect, and changing
    // floating themes moves it without resizing it. Watch only header insertion /
    // removal and theme attributes, not every content mutation or root style write.
    const mutations = new MutationObserver((records) => {
      if (records.some((record) => record.type === 'attributes'
        || [...record.addedNodes, ...record.removedNodes].some((node) => node instanceof Element
          && (node.matches('.topbar, .desktop-tabbar') || node.querySelector('.topbar, .desktop-tabbar'))))) schedule();
    });
    mutations.observe(document.querySelector('.app') ?? document.body, { childList: true, subtree: true });
    mutations.observe(root, { attributes: true, attributeFilter: ['data-theme', 'data-theme-style'] });

    measure();
    window.addEventListener('resize', schedule);
    // Fires for pinch zoom and some webview zoom-factor changes that skip `resize`.
    window.visualViewport?.addEventListener('resize', schedule);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener('resize', schedule);
      window.visualViewport?.removeEventListener('resize', schedule);
      if (observed && resizeObserver) resizeObserver.unobserve(observed);
      resizeObserver?.disconnect();
      mutations.disconnect();
      root.style.removeProperty('--measured-header-bottom');
    };
  }, []);
}
