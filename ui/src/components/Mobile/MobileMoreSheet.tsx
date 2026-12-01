import { useEffect } from 'react';
import { DEFAULT_FALLBACK_STARS, useGitHubStars } from '../../hooks/useGitHubStars';
import { getMobileTranslations } from '../../mobile/mobileTranslations';
import { useTouchRowHoldHandlers } from '../../mobile/touchContextMenus';
import { requestOpenTouchActionSheet } from '../../mobile/useTouchHoldHelp';
import { resolveWebsitePageUrl } from '../Topbar/WebDemoNavActions';
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  CloseIcon,
  CollapseIcon,
  CopyIcon,
  ExitFocusIcon,
  HomeIcon,
  MaximizeIcon,
  MoonIcon,
  PlusIcon,
  RefreshIcon,
  SettingsIcon,
  StarIcon,
  SunIcon,
  ExpandIcon,
} from '../shared/icons';

const GITHUB_REPO_URL = 'https://github.com/the-long-ride/markdown-explorer';

export interface MobileMoreTabItem {
  id: string;
  label: string;
  active: boolean;
}

export interface MobileMoreSheetProps {
  open: boolean;
  language?: string;
  isTabView: boolean;
  tabs: readonly MobileMoreTabItem[];
  canGoBack: boolean;
  canGoForward: boolean;
  focusMode: boolean;
  isDark: boolean;
  showInsights: boolean;
  canInsights: boolean;
  onClose: () => void;
  onSelectTab: (id: string) => void;
  onNewTab: () => void;
  onCloseTab?: (id: string) => void;
  closeTabLabel?: string;
  onBack: () => void;
  onForward: () => void;
  onRefresh: () => void;
  onExpandAll: () => void;
  onCollapseAll: () => void;
  onCopyFile: () => void;
  onToggleFocus: () => void;
  onToggleInsights: () => void;
  onOpenExport: () => void;
  onToggleTheme: () => void;
  onOpenSettings: () => void;
  onOpenHome: () => void;
}

export function MobileMoreSheet({
  open,
  language = 'en',
  isTabView,
  tabs,
  canGoBack,
  canGoForward,
  focusMode,
  isDark,
  showInsights,
  canInsights,
  onClose,
  onSelectTab,
  onNewTab,
  onCloseTab,
  closeTabLabel,
  onBack,
  onForward,
  onRefresh,
  onExpandAll,
  onCollapseAll,
  onCopyFile,
  onToggleFocus,
  onToggleInsights,
  onOpenExport,
  onToggleTheme,
  onOpenSettings,
  onOpenHome,
}: MobileMoreSheetProps) {
  const copy = getMobileTranslations(language).more;
  const isTestEnv = typeof process !== 'undefined' && process.env?.NODE_ENV === 'test';
  const starsCount = useGitHubStars(DEFAULT_FALLBACK_STARS, open && !isTestEnv);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const isTestMode = new URLSearchParams(window.location.search).get('mode') === 'test';

  const runAndClose = (action: () => void) => {
    action();
    onClose();
  };

  const navigateUrl = (url: string) => {
    window.location.href = url;
    onClose();
  };

  const openGitHub = () => {
    window.open(GITHUB_REPO_URL, '_blank', 'noopener,noreferrer');
    onClose();
  };

  return (
    <div
      className="mobile-more-sheet__backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section className="mobile-more-sheet" role="dialog" aria-modal="true" aria-label={copy.title}>
        <div className="mobile-more-sheet__handle" aria-hidden="true" />
        <header className="mobile-more-sheet__header">
          <h2 className="mobile-more-sheet__title">{copy.title}</h2>
          <button
            type="button"
            className="btn btn--icon mobile-more-sheet__close"
            aria-label={copy.close}
            onClick={onClose}
          >
            <CloseIcon size={15} />
          </button>
        </header>

        <div className="mobile-more-sheet__body">
          <div className="mobile-more-sheet__group mobile-more-sheet__group--links">
            <div className="mobile-more-sheet__group-title">{copy.links}</div>
            <div className="mobile-more-sheet__grid">
              <button type="button" className="mobile-more-sheet__action" data-help-id="doc-link" data-help-title={isTestMode ? copy.webAppMode : copy.modeTest} onClick={() => navigateUrl(isTestMode ? '?mode=web' : '?mode=test')}>
                <span>{isTestMode ? copy.webAppMode : copy.modeTest}</span>
              </button>
              <button type="button" className="mobile-more-sheet__action" data-help-id="doc-link" data-help-title={copy.download} onClick={() => navigateUrl(resolveWebsitePageUrl('landing.html#download'))}>
                <span>{copy.download}</span>
              </button>
              <button type="button" className="mobile-more-sheet__action" data-help-id="doc-link" data-help-title={copy.features} onClick={() => navigateUrl(resolveWebsitePageUrl('features/'))}>
                <span>{copy.features}</span>
              </button>
              <button type="button" className="mobile-more-sheet__action" data-help-id="doc-link" data-help-title={copy.github} onClick={openGitHub}>
                <StarIcon size={13} /><span>{copy.github} ({starsCount})</span>
              </button>
              <button type="button" className="mobile-more-sheet__action" data-help-id="doc-link" data-help-title={copy.privacy} onClick={() => navigateUrl(resolveWebsitePageUrl('privacy.html'))}>
                <span>{copy.privacy}</span>
              </button>
              <button type="button" className="mobile-more-sheet__action" data-help-id="doc-link" data-help-title={copy.terms} onClick={() => navigateUrl(resolveWebsitePageUrl('terms.html'))}>
                <span>{copy.terms}</span>
              </button>
            </div>
          </div>

          <div className="mobile-more-sheet__group">
            <div className="mobile-more-sheet__group-header">
              <span className="mobile-more-sheet__group-title">
                {isTabView ? copy.workspaceTabs : copy.documentTabs}
              </span>
              {isTabView ? (
                <button
                  type="button"
                  className="mobile-more-sheet__mini-btn"
                  data-help-id="row-tab"
                  data-help-title={copy.newTab}
                  onClick={() => runAndClose(onNewTab)}
                >
                  <PlusIcon size={12} />
                  <span>{copy.newTab}</span>
                </button>
              ) : null}
            </div>
            <div className="mobile-more-sheet__tabs">
              {tabs.map((tab) => (
                <MobileMoreTabButton
                  key={tab.id}
                  tab={tab}
                  closeLabel={closeTabLabel}
                  switchLabel={getMobileTranslations(language).actionSheet.switchToTab}
                  onSelect={() => runAndClose(() => onSelectTab(tab.id))}
                  onCloseTab={onCloseTab ? () => runAndClose(() => onCloseTab(tab.id)) : undefined}
                />
              ))}
            </div>
          </div>

          <div className="mobile-more-sheet__group">
            <div className="mobile-more-sheet__group-title">{copy.panels}</div>
            <div className="mobile-more-sheet__grid">
              {showInsights ? (
                <button type="button" className="mobile-more-sheet__action" data-help-id="action-insights" disabled={!canInsights} onClick={() => runAndClose(onToggleInsights)}>
                  <span>{copy.insights}</span>
                </button>
              ) : null}
              <button type="button" className="mobile-more-sheet__action" data-help-id="action-export" onClick={() => runAndClose(onOpenExport)}>
                <span>{copy.exportCenter}</span>
              </button>
              <button type="button" className="mobile-more-sheet__action" data-help-id="action-theme" onClick={() => runAndClose(onToggleTheme)}>
                {isDark ? <SunIcon size={14} /> : <MoonIcon size={14} />}
                <span>{isDark ? copy.switchToLight : copy.switchToDark}</span>
              </button>
              <button type="button" className="mobile-more-sheet__action" data-help-id="action-settings" onClick={() => runAndClose(onOpenSettings)}>
                <SettingsIcon size={14} /><span>{copy.settings}</span>
              </button>
              <button type="button" className="mobile-more-sheet__action" data-help-id="dock-more" data-help-title={copy.homepage} onClick={() => runAndClose(onOpenHome)}>
                <HomeIcon size={14} /><span>{copy.homepage}</span>
              </button>
            </div>
          </div>

        </div>
        <div className="mobile-more-sheet__quick-actions">
          <div className="mobile-more-sheet__group">
            <div className="mobile-more-sheet__group-title">{copy.document}</div>
            <div className="mobile-more-sheet__grid">
              <button type="button" className="mobile-more-sheet__action" data-help-id="doc-heading" data-help-title={copy.collapseAll} onClick={() => runAndClose(onCollapseAll)}>
                <CollapseIcon size={14} /><span>{copy.collapseAll}</span>
              </button>
              <button type="button" className="mobile-more-sheet__action" data-help-id="doc-heading" data-help-title={copy.expandAll} onClick={() => runAndClose(onExpandAll)}>
                <ExpandIcon size={14} /><span>{copy.expandAll}</span>
              </button>
              <button type="button" className="mobile-more-sheet__action" data-help-id="action-copy" onClick={() => runAndClose(onCopyFile)}>
                <CopyIcon size={14} /><span>{copy.copyFile}</span>
              </button>
              <button type="button" className="mobile-more-sheet__action" data-help-id="action-focus" onClick={() => runAndClose(onToggleFocus)}>
                {focusMode ? <ExitFocusIcon size={14} /> : <MaximizeIcon size={14} />}
                <span>{focusMode ? copy.exitFocusMode : copy.focusMode}</span>
              </button>
            </div>
          </div>

          <div className="mobile-more-sheet__group">
            <div className="mobile-more-sheet__group-title">{copy.navigation}</div>
            <div className="mobile-more-sheet__grid mobile-more-sheet__grid--navigation">
              <button type="button" className="mobile-more-sheet__action" data-help-id="nav-back" disabled={!canGoBack} onClick={() => runAndClose(onBack)}>
                <ChevronLeftIcon size={14} /><span>{copy.back}</span>
              </button>
              <button type="button" className="mobile-more-sheet__action" data-help-id="nav-forward" disabled={!canGoForward} onClick={() => runAndClose(onForward)}>
                <ChevronRightIcon size={14} /><span>{copy.forward}</span>
              </button>
              <button type="button" className="mobile-more-sheet__action" data-help-id="nav-refresh" onClick={() => runAndClose(onRefresh)}>
                <RefreshIcon size={14} /><span>{copy.refresh}</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

interface MobileMoreTabButtonProps {
  tab: MobileMoreTabItem;
  closeLabel?: string;
  switchLabel: string;
  onSelect: () => void;
  onCloseTab?: () => void;
}

function MobileMoreTabButton({ tab, closeLabel = 'Close tab', switchLabel, onSelect, onCloseTab }: MobileMoreTabButtonProps) {
  const touchHold = useTouchRowHoldHandlers(() => {
    requestOpenTouchActionSheet({
      title: tab.label,
      helpId: 'row-tab',
      items: [
        { id: 'activate-tab', label: switchLabel, onSelect },
        ...(onCloseTab ? [{ id: 'close-tab', label: closeLabel, tone: 'danger' as const, onSelect: onCloseTab }] : []),
      ],
    });
  });

  return (
    <button
      type="button"
      data-touch-menu-row="true"
      className={`mobile-more-sheet__tab${tab.active ? ' is-active' : ''}`}
      onClick={onSelect}
      onPointerDown={touchHold.onPointerDown}
      onPointerMove={touchHold.onPointerMove}
      onPointerUp={touchHold.onPointerUp}
      onPointerCancel={touchHold.onPointerCancel}
      onContextMenu={touchHold.onContextMenu}
    >
      <span className="mobile-more-sheet__tab-label">{tab.label}</span>
    </button>
  );
}
