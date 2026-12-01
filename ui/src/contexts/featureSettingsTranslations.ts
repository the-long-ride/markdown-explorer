export interface FeatureSettingsTranslations {
  readonly features: string;
  readonly featuresDesc: string;
  readonly graphCardsEnabled: string;
  readonly graphCardsEnabledDesc: string;
  readonly historySidebarEnabled: string;
  readonly historySidebarEnabledDesc: string;
  readonly markdownEditingEnabled: string;
  readonly markdownEditingEnabledDesc: string;
  readonly groupNavigation: string;
  readonly groupTools: string;
  readonly groupPreviews: string;
}

export const FEATURE_SETTINGS_TRANSLATIONS: Record<string, FeatureSettingsTranslations> = {
  en: {
    graphCardsEnabled: 'Graph Cards',
    graphCardsEnabledDesc: 'Explore Markdown sections as an interactive graph. On by default.',
    features: 'Features',
    featuresDesc: 'Choose which Markdown Explorer features are available and how document browsing behaves.',
    historySidebarEnabled: 'History tab in left sidebar',
    historySidebarEnabledDesc: 'Show repository Git history in the left sidebar when the current workspace supports Git history.',
    markdownEditingEnabled: 'Edit with Markdown Explorer',
    markdownEditingEnabledDesc: 'Allow direct Markdown editing inside Markdown Explorer. This is on by default.',
    groupNavigation: 'Navigation & layout',
    groupTools: 'Tools',
    groupPreviews: 'Previews & rendering',
  },
  vi: {
    graphCardsEnabled: 'Thẻ sơ đồ',
    graphCardsEnabledDesc: 'Khám phá các mục Markdown dưới dạng sơ đồ tương tác. Mặc định bật.',
    features: 'Tính năng',
    featuresDesc: 'Chọn các tính năng Markdown Explorer được bật và cách duyệt tài liệu hoạt động.',
    historySidebarEnabled: 'Tab Lịch sử trong thanh bên',
    historySidebarEnabledDesc: 'Hiển thị lịch sử Git trong thanh bên khi không gian làm việc hiện tại là kho Git.',
    markdownEditingEnabled: 'Chỉnh sửa bằng Markdown Explorer',
    markdownEditingEnabledDesc: 'Cho phép chỉnh sửa Markdown trực tiếp trong Markdown Explorer. Mặc định tính năng này bật.',
    groupNavigation: 'Điều hướng & bố cục',
    groupTools: 'Công cụ',
    groupPreviews: 'Xem trước & hiển thị',
  },
  fr: {
    graphCardsEnabled: 'Cartes graphe',
    graphCardsEnabledDesc: 'Explorez les sections Markdown dans un graphe interactif. Activé par défaut.',
    features: 'Fonctionnalités',
    featuresDesc: 'Choisissez les fonctionnalités disponibles et le comportement de navigation des documents.',
    historySidebarEnabled: 'Onglet Historique dans la barre latérale',
    historySidebarEnabledDesc: 'Afficher l’historique Git du dépôt dans la barre latérale lorsque l’espace de travail le permet.',
    markdownEditingEnabled: 'Modifier avec Markdown Explorer',
    markdownEditingEnabledDesc: 'Autoriser la modification directe du Markdown dans Markdown Explorer. Activé par défaut.',
    groupNavigation: 'Navigation et disposition',
    groupTools: 'Outils',
    groupPreviews: 'Aperçus et rendu',
  },
  es: {
    graphCardsEnabled: 'Tarjetas mapa',
    graphCardsEnabledDesc: 'Explora las secciones Markdown en un mapa interactivo. Activado por defecto.',
    features: 'Funciones',
    featuresDesc: 'Elige qué funciones de Markdown Explorer están disponibles y cómo se comporta la navegación.',
    historySidebarEnabled: 'Pestaña Historial en la barra lateral',
    historySidebarEnabledDesc: 'Muestra el historial Git del repositorio en la barra lateral cuando el espacio de trabajo lo admite.',
    markdownEditingEnabled: 'Editar con Markdown Explorer',
    markdownEditingEnabledDesc: 'Permite editar Markdown directamente en Markdown Explorer. Está activado por defecto.',
    groupNavigation: 'Navegación y diseño',
    groupTools: 'Herramientas',
    groupPreviews: 'Vistas previas y renderizado',
  },
  zh: {
    graphCardsEnabled: '图谱卡片',
    graphCardsEnabledDesc: '以交互式图谱浏览 Markdown 章节。默认开启。',
    features: '功能',
    featuresDesc: '选择可用的 Markdown Explorer 功能以及文档浏览方式。',
    historySidebarEnabled: '左侧边栏历史标签页',
    historySidebarEnabledDesc: '当前工作区支持 Git 时，在左侧边栏显示仓库提交历史。',
    markdownEditingEnabled: '使用 Markdown Explorer 编辑',
    markdownEditingEnabledDesc: '允许直接在 Markdown Explorer 中编辑 Markdown。默认开启。',
    groupNavigation: '导航与布局',
    groupTools: '工具',
    groupPreviews: '预览与渲染',
  },
  no: {
    graphCardsEnabled: 'Grafkort',
    graphCardsEnabledDesc: 'Utforsk Markdown-avsnitt som en interaktiv graf. På som standard.',
    features: 'Funksjoner',
    featuresDesc: 'Velg hvilke Markdown Explorer-funksjoner som er tilgjengelige og hvordan dokumentnavigering fungerer.',
    historySidebarEnabled: 'Historikkfane i venstre sidepanel',
    historySidebarEnabledDesc: 'Vis Git-historikk for repositoriet i sidepanelet når arbeidsområdet støtter Git.',
    markdownEditingEnabled: 'Rediger med Markdown Explorer',
    markdownEditingEnabledDesc: 'Tillat direkte Markdown-redigering i Markdown Explorer. Dette er på som standard.',
    groupNavigation: 'Navigasjon og oppsett',
    groupTools: 'Verktøy',
    groupPreviews: 'Forhåndsvisning og gjengivelse',
  },
  ja: {
    graphCardsEnabled: 'グラフカード',
    graphCardsEnabledDesc: 'Markdown のセクションを対話型グラフで表示します。既定ではオンです。',
    features: '機能',
    featuresDesc: '利用する Markdown Explorer の機能とドキュメント閲覧の動作を選択します。',
    historySidebarEnabled: '左サイドバーの履歴タブ',
    historySidebarEnabledDesc: '現在のワークスペースが Git に対応している場合、左サイドバーにリポジトリ履歴を表示します。',
    markdownEditingEnabled: 'Markdown Explorer で編集',
    markdownEditingEnabledDesc: 'Markdown Explorer 内で Markdown を直接編集できるようにします。既定ではオンです。',
    groupNavigation: 'ナビゲーションとレイアウト',
    groupTools: 'ツール',
    groupPreviews: 'プレビューと表示',
  },
  ko: {
    graphCardsEnabled: '그래프 카드',
    graphCardsEnabledDesc: 'Markdown 섹션을 대화형 그래프로 탐색합니다. 기본값은 켜짐입니다.',
    features: '기능',
    featuresDesc: '사용할 Markdown Explorer 기능과 문서 탐색 동작을 선택합니다.',
    historySidebarEnabled: '왼쪽 사이드바 기록 탭',
    historySidebarEnabledDesc: '현재 작업 영역이 Git 기록을 지원할 때 왼쪽 사이드바에 저장소 기록을 표시합니다.',
    markdownEditingEnabled: 'Markdown Explorer로 편집',
    markdownEditingEnabledDesc: 'Markdown Explorer에서 Markdown을 직접 편집할 수 있습니다. 기본값은 켜짐입니다.',
    groupNavigation: '탐색 및 레이아웃',
    groupTools: '도구',
    groupPreviews: '미리 보기 및 렌더링',
  },
  ru: {
    graphCardsEnabled: 'Карточки графа',
    graphCardsEnabledDesc: 'Просмотр разделов Markdown в интерактивном графе. Включено по умолчанию.',
    features: 'Функции',
    featuresDesc: 'Выберите доступные функции Markdown Explorer и поведение навигации по документам.',
    historySidebarEnabled: 'Вкладка истории в боковой панели',
    historySidebarEnabledDesc: 'Показывать историю Git в боковой панели, если текущая рабочая область поддерживает Git.',
    markdownEditingEnabled: 'Редактировать в Markdown Explorer',
    markdownEditingEnabledDesc: 'Разрешить прямое редактирование Markdown в Markdown Explorer. По умолчанию включено.',
    groupNavigation: 'Навигация и макет',
    groupTools: 'Инструменты',
    groupPreviews: 'Предпросмотр и отображение',
  },
};

export function getFeatureSettingsTranslations(language?: string): FeatureSettingsTranslations {
  return FEATURE_SETTINGS_TRANSLATIONS[language || 'en'] ?? FEATURE_SETTINGS_TRANSLATIONS.en;
}
