import { getMobileTranslations } from '../../mobile/mobileTranslations';
import type { useMobileShellIntegration } from '../../hooks/useMobileShellIntegration';
import { MobileMoreSheet } from './MobileMoreSheet';
import { MobileThumbDock } from './MobileThumbDock';
import { SwipeEdgeIndicator } from './SwipeEdgeIndicator';
import { TouchActionSheet } from './TouchActionSheet';
import { TouchGuideModal } from './TouchGuideModal';
import { TouchHelpArmedPill, TouchHelpDialog } from './TouchHelpDialog';

export interface MobileShellOverlaysProps {
  shell: ReturnType<typeof useMobileShellIntegration>;
  language: string;
  isTabView: boolean;
  canGoBack: boolean;
  canGoForward: boolean;
  focusMode: boolean;
  isDark: boolean;
  showInsights: boolean;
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
  onCloseDrawers?: () => void;
}

export function MobileShellOverlays({
  shell,
  language,
  isTabView,
  canGoBack,
  canGoForward,
  focusMode,
  isDark,
  showInsights,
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
  onCloseDrawers,
}: MobileShellOverlaysProps) {
  if (!shell.viewport.isTouchWeb) return null;

  const mobileCopy = getMobileTranslations(language);
  const drawerOpen = shell.activeDrawer === 'files' || shell.activeDrawer === 'search' || shell.activeDrawer === 'toc';

  return (
    <>
      {drawerOpen && onCloseDrawers ? (
        <div
          className="mobile-drawer-backdrop"
          aria-hidden="true"
          onClick={onCloseDrawers}
        />
      ) : null}

      <SwipeEdgeIndicator
        direction={shell.swipeState.direction}
        progress={shell.swipeState.progress}
        ready={shell.swipeState.ready}
        backLabel={mobileCopy.swipe.back}
        forwardLabel={mobileCopy.swipe.forward}
      />

      <MobileThumbDock
        visible={shell.dockVisible}
        activeDrawer={shell.activeDrawer}
        documentViewMode={shell.effectiveDocumentMode}
        canGraph={shell.canGraph}
        graphCardsEnabled={shell.graphCardsEnabled}
        canEdit={shell.canEdit}
        canToc={shell.canToc}
        language={language}
        onToggleDrawer={shell.onToggleDrawer}
        onSelectDocumentMode={shell.onSelectDocumentMode}
      />

      <MobileMoreSheet
        open={shell.mobileMoreOpen}
        language={language}
        isTabView={isTabView}
        tabs={shell.moreTabs}
        canGoBack={canGoBack}
        canGoForward={canGoForward}
        focusMode={focusMode}
        isDark={isDark}
        showInsights={showInsights}
        canInsights={shell.canInsights}
        onClose={shell.closeMobileMore}
        onSelectTab={shell.onSelectMoreTab}
        onNewTab={shell.onNewMoreTab}
        onCloseTab={shell.onCloseMoreTab}
        closeTabLabel={shell.closeTabLabel}
        onBack={onBack}
        onForward={onForward}
        onRefresh={onRefresh}
        onExpandAll={onExpandAll}
        onCollapseAll={onCollapseAll}
        onCopyFile={onCopyFile}
        onToggleFocus={onToggleFocus}
        onToggleInsights={onToggleInsights}
        onOpenExport={onOpenExport}
        onToggleTheme={onToggleTheme}
        onOpenSettings={onOpenSettings}
        onOpenHome={onOpenHome}
      />

      <TouchActionSheet
        request={shell.actionSheetRequest}
        language={language}
        onClose={shell.closeActionSheet}
        onOpenHelp={(helpId, fallbackTitle) => shell.touchHoldHelp.openHelpById(helpId, fallbackTitle)}
      />

      <TouchHelpArmedPill
        visible={shell.touchHoldHelp.armedIndicator.visible}
        x={shell.touchHoldHelp.armedIndicator.x}
        y={shell.touchHoldHelp.armedIndicator.y}
        label={shell.touchHoldHelp.armedIndicator.label}
      />

      <TouchHelpDialog
        entry={shell.touchHoldHelp.activeHelp?.entry ?? null}
        canTryAction={Boolean(shell.touchHoldHelp.activeHelp?.triggerEl)}
        language={language}
        onClose={shell.touchHoldHelp.closeHelp}
        onTryAction={shell.touchHoldHelp.tryHelpAction}
      />

      <TouchGuideModal
        isOpen={shell.touchGuideOpen}
        language={language}
        onDismiss={shell.dismissTouchGuide}
      />
    </>
  );
}
