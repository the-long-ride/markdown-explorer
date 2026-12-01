import type { SidebarPinnedItem, SidebarSortMode } from './types/files';
import type { DesktopFontBindings, DesktopFontSelection } from './desktop/fonts/fontModel';
import type { PersistedRepositoryRevisionSelections } from './history/repositoryView';

// ── UI state ────────────────────────────────────────────────────────────────

export type ResolvedTableColumnAlignment = 'left' | 'center' | 'right';
export type TableColumnAlignment = ResolvedTableColumnAlignment | 'intelligent';
export type ThemeMode = 'auto' | 'light' | 'dark';
export type DesktopViewMode = 'focus' | 'tabs';
export type PetThemeStyle =
  | 'pet-white-shiba'
  | 'pet-k-ink';

export type ThemeStyle =
  | 'default'
  | 'bento'
  | 'vercel'
  | 'tokyo-night'
  | 'neon-voltage'
  | 'cyberpunk'
  | 'raw-grid'
  | PetThemeStyle;

export type CustomThemeScheme = 'light' | 'dark';

export type CustomThemeColorKey =
  | 'bg'
  | 'surface'
  | 'elevated'
  | 'hover'
  | 'active'
  | 'code'
  | 'text'
  | 'textMuted'
  | 'textSoft'
  | 'textSubtle'
  | 'accent'
  | 'accentText'
  | 'border'
  | 'borderStrong'
  | 'success'
  | 'danger'
  | 'chart1'
  | 'chart2'
  | 'chart3'
  | 'chart4';

export type CustomThemeColorOverrides = Partial<Record<CustomThemeColorKey, string>>;

export interface CustomThemeLayout {
  readonly density?: 'compact' | 'comfortable' | 'spacious';
  readonly radius?: number;
  readonly strokeWidth?: number;
  readonly contentPadding?: number;
  readonly sectionGap?: number;
}

export interface CustomThemeBackground {
  readonly type?: 'none' | 'image';
  readonly imageDataUrl?: string;
  readonly opacity?: number;
  readonly fit?: 'cover' | 'contain';
  readonly position?: string;
  readonly blur?: number;
}

export interface CustomTheme {
  readonly id: string;
  readonly name: string;
  readonly baseStyle: ThemeStyle;
  readonly colorMode?: ThemeMode;
  readonly createdAt: number;
  readonly updatedAt: number;
  readonly colors?: Partial<Record<CustomThemeScheme, CustomThemeColorOverrides>>;
  readonly layout?: CustomThemeLayout;
  readonly background?: CustomThemeBackground;
}

export interface AppSettings {
  showTitle: boolean;
  defaultHtmlPreview: boolean;
  allowUpstreamHtmlPreview: boolean;
  defaultHtmlCodeBlockPreview: boolean;
  defaultCsvPreview: boolean;
  fileTabs: boolean;
  bookmarksEnabled: boolean;
  insightsEnabled: boolean;
  documentConversion: boolean;
  historySidebarEnabled: boolean;
  markdownEditingEnabled: boolean;
  graphCardsEnabled: boolean;
  scopeFocus?: Record<string, string[]>;
  searchScopeFocus?: Record<string, string[]>;
  sidebarPinnedItems?: Record<string, SidebarPinnedItem[]>;
  sidebarSortModes?: Record<string, SidebarSortMode>;
  maxPinnedItems?: number;
  desktopViewMode?: DesktopViewMode;
  tableColumnAlignment?: TableColumnAlignment;
  fontBindings?: DesktopFontBindings;
  keybindings?: Record<string, string>;
  disabledKeybindings?: Record<string, boolean>;
  language?: string;
  customThemes?: CustomTheme[];
  activeCustomThemeId?: string;
}

export interface PersistedState {
  sidebarCollapsed?: boolean;
  showTitle?: boolean;
  defaultHtmlPreview?: boolean;
  allowUpstreamHtmlPreview?: boolean;
  defaultHtmlCodeBlockPreview?: boolean;
  defaultCsvPreview?: boolean;
  fileTabs?: boolean;
  bookmarksEnabled?: boolean;
  insightsEnabled?: boolean;
  documentConversion?: boolean;
  historySidebarEnabled?: boolean;
  markdownEditingEnabled?: boolean;
  graphCardsEnabled?: boolean;
  scopeFocus?: Record<string, string[]>;
  searchScopeFocus?: Record<string, string[]>;
  sidebarPinnedItems?: Record<string, SidebarPinnedItem[]>;
  sidebarSortModes?: Record<string, SidebarSortMode>;
  maxPinnedItems?: number;
  desktopViewMode?: DesktopViewMode;
  tableColumnAlignment?: TableColumnAlignment;
  fontBindings?: DesktopFontBindings;
  appFont?: DesktopFontSelection;
  codeFont?: DesktopFontSelection;
  keybindings?: Record<string, string>;
  disabledKeybindings?: Record<string, boolean>;
  theme?: ThemeMode;
  themeStyle?: ThemeStyle;
  language?: string;
  customThemes?: CustomTheme[];
  activeCustomThemeId?: string;
  repositoryRevisionSelections?: PersistedRepositoryRevisionSelections;
  fileHistoryView?: 'raw-inline' | 'raw-split' | 'rendered';
  fileHistoryLayout?: { listWidth?: number; splitRatio?: number };
  inlineEditToolbarVisible?: boolean;
}
