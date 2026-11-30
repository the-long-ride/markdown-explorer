import type { AppLanguage } from '../contexts/languageOptions';

export type Language = AppLanguage;

export interface MobileTranslations {
  dock: { navLabel: string; files: string; search: string; mode: string; toc: string; more: string };
  modes: { title: string; rendered: string; inlineEdit: string; plain: string; graph: string };
  more: {
    title: string; close: string; workspaceTabs: string; documentTabs: string; newTab: string;
    navigation: string; back: string; forward: string; refresh: string;
    document: string; collapseAll: string; expandAll: string; copyFile: string; focusMode: string; exitFocusMode: string;
    panels: string; insights: string; exportCenter: string; switchToLight: string; switchToDark: string; settings: string; homepage: string;
    links: string; modeTest: string; webAppMode: string; download: string; features: string; github: string; privacy: string; terms: string;
  };
  swipe: { back: string; forward: string };
  touchGuide: {
    title: string; subtitle: string;
    g1Title: string; g1Desc: string; g2Title: string; g2Desc: string; g3Title: string; g3Desc: string;
    practiceTitle: string; practiceIdle: string; practiceCharging: string; practiceArmed: string; practiceDone: string;
    footerNote: string; gotIt: string; close: string;
  };
  helpDialog: {
    whatLabel: string; howLabel: string; bestLabel: string; tryAction: string; gotIt: string; close: string;
    armedPill: string; fallbackCategory: string; fallbackWhat: string; fallbackHow: string; fallbackBest: string;
  };
  actionSheet: {
    helpButton: string; close: string; headingCategory: string; copyHeadingLink: string;
    bookmarkHeading: string; toggleSection: string; tableCategory: string; copyTable: string; openChart: string;
    moreActions: string; rowActions: string; linkCategory: string; mediaCategory: string; codeCategory: string; mathCategory: string;
    open: string; switchToTab: string; expandFolder: string; collapseFolder: string;
  };
}

export const MOBILE_TRANSLATIONS: Record<AppLanguage, MobileTranslations> = {
  en: {
    dock: { navLabel: 'Mobile navigation dock', files: 'Files', search: 'Search', mode: 'Mode', toc: 'TOC', more: 'More' },
    modes: { title: 'Document View Mode', rendered: 'Rendered', inlineEdit: 'Inline Edit', plain: 'Plain Source', graph: 'Graph Cards' },
    more: {
      title: 'More Tools', close: 'Close menu', workspaceTabs: 'Workspace Tabs', documentTabs: 'Document Tabs', newTab: 'New Tab',
      navigation: 'Navigation', back: 'Back', forward: 'Forward', refresh: 'Refresh',
      document: 'Document', collapseAll: 'Collapse All', expandAll: 'Expand All', copyFile: 'Copy Markdown', focusMode: 'Focus Mode', exitFocusMode: 'Exit Focus',
      panels: 'Panels & Preferences', insights: 'Workspace Insights', exportCenter: 'Export Center', switchToLight: 'Light Mode', switchToDark: 'Dark Mode', settings: 'Settings', homepage: 'Home',
      links: 'Web Links', modeTest: 'Mode Test', webAppMode: 'Web App Mode', download: 'Download', features: 'Features', github: 'GitHub', privacy: 'Privacy', terms: 'Terms',
    },
    swipe: { back: 'Back', forward: 'Forward' },
    touchGuide: {
      title: 'Touch Gestures Guide', subtitle: 'Three quick gestures designed for comfortable phone and tablet reading.',
      g1Title: 'Press, Hold (~450ms) & Release', g1Desc: 'Hold any button until the ring lights up, then release to open its Help guide without triggering it.',
      g2Title: 'Horizontal Swipe Back & Forward', g2Desc: 'Swipe left or right across a document to step through reading history. Wide tables and editors stay safe.',
      g3Title: 'Tap ⋮ or Hold Rows & Content', g3Desc: 'Tap ⋮ or hold files, tabs, headings, tables, and links for quick action sheets with an ⓘ Help shortcut.',
      practiceTitle: 'Try it here', practiceIdle: 'Practice Here — Hold & Release Me', practiceCharging: 'Keep holding…', practiceArmed: 'Release for help!', practiceDone: 'Nice! You mastered Hold-Release Help.',
      footerNote: 'Shown once on first visit and again only after 14 days of inactivity.', gotIt: 'Got it', close: 'Close guide',
    },
    helpDialog: {
      whatLabel: 'What it does', howLabel: 'How to use it', bestLabel: 'Best practices', tryAction: 'Try Action', gotIt: 'Got it', close: 'Close help',
      armedPill: 'Release for help', fallbackCategory: 'Control',
      fallbackWhat: 'Triggers the “{title}” action in Markdown Explorer.',
      fallbackHow: 'Tap once to run it immediately, or press and hold for 450ms to inspect this guide.',
      fallbackBest: 'Slide your finger away more than 10px before releasing if you want to cancel a hold.',
    },
    actionSheet: {
      helpButton: 'Help', close: 'Close actions', headingCategory: 'Heading', copyHeadingLink: 'Copy heading link',
      bookmarkHeading: 'Bookmark heading', toggleSection: 'Collapse / Expand section', tableCategory: 'Data Table', copyTable: 'Copy table', openChart: 'Open Chart',
      moreActions: 'More actions', rowActions: '{name} actions', linkCategory: 'Link', mediaCategory: 'Image / Diagram', codeCategory: 'Code', mathCategory: 'Math',
      open: 'Open', switchToTab: 'Switch to tab', expandFolder: 'Expand folder', collapseFolder: 'Collapse folder',
    },
  },
  vi: {
    dock: { navLabel: 'Thanh điều hướng di động', files: 'Tệp', search: 'Tìm kiếm', mode: 'Chế độ', toc: 'Mục lục', more: 'Thêm' },
    modes: { title: 'Chế độ xem tài liệu', rendered: 'Xem đọc', inlineEdit: 'Sửa trực tiếp', plain: 'Mã nguồn', graph: 'Thẻ đồ thị' },
    more: {
      title: 'Công cụ khác', close: 'Đóng menu', workspaceTabs: 'Tab không gian làm việc', documentTabs: 'Tab tài liệu', newTab: 'Tab mới',
      navigation: 'Điều hướng', back: 'Quay lại', forward: 'Tiến tới', refresh: 'Làm mới',
      document: 'Tài liệu', collapseAll: 'Thu gọn tất cả', expandAll: 'Mở rộng tất cả', copyFile: 'Sao chép Markdown', focusMode: 'Chế độ tập trung', exitFocusMode: 'Thoát tập trung',
      panels: 'Bảng & Tùy chọn', insights: 'Phân tích không gian', exportCenter: 'Trung tâm xuất', switchToLight: 'Chế độ sáng', switchToDark: 'Chế độ tối', settings: 'Cài đặt', homepage: 'Trang chủ',
      links: 'Liên kết Web', modeTest: 'Thử nghiệm chế độ', webAppMode: 'Chế độ Web App', download: 'Tải xuống', features: 'Tính năng', github: 'GitHub', privacy: 'Quyền riêng tư', terms: 'Điều khoản',
    },
    swipe: { back: 'Quay lại', forward: 'Tiến tới' },
    touchGuide: {
      title: 'Hướng dẫn cử chỉ chạm', subtitle: 'Ba thao tác nhanh giúp đọc và điều hướng thoải mái trên điện thoại và máy tính bảng.',
      g1Title: 'Chạm, giữ (~450ms) & thả', g1Desc: 'Giữ nút bất kỳ tới khi vòng sáng bật lên rồi thả để mở trợ giúp mà không kích hoạt nhầm.',
      g2Title: 'Vuốt ngang Quay lại & Tiến tới', g2Desc: 'Vuốt trái hoặc phải trên trang tài liệu để chuyển lịch sử đọc. Bảng rộng và trình soạn vẫn cuộn bình thường.',
      g3Title: 'Chạm ⋮ hoặc giữ mục & nội dung', g3Desc: 'Chạm ⋮ hoặc giữ tệp, tab, tiêu đề, bảng và liên kết để mở bảng thao tác kèm lối tắt ⓘ Trợ giúp.',
      practiceTitle: 'Thử ngay tại đây', practiceIdle: 'Thực hành — Giữ & Thả tay', practiceCharging: 'Tiếp tục giữ…', practiceArmed: 'Thả ra để xem trợ giúp!', practiceDone: 'Tuyệt vời! Bạn đã nắm rõ thao tác Giữ-Thả.',
      footerNote: 'Chỉ hiện lần đầu truy cập và lặp lại sau 14 ngày không hoạt động.', gotIt: 'Đã hiểu', close: 'Đóng hướng dẫn',
    },
    helpDialog: {
      whatLabel: 'Chức năng', howLabel: 'Cách dùng', bestLabel: 'Mẹo sử dụng', tryAction: 'Thử thao tác', gotIt: 'Đã hiểu', close: 'Đóng trợ giúp',
      armedPill: 'Thả ra để xem trợ giúp', fallbackCategory: 'Điều khiển',
      fallbackWhat: 'Thực thi tác vụ “{title}” trong Markdown Explorer.',
      fallbackHow: 'Chạm một lần để chạy ngay, hoặc nhấn giữ 450ms để xem hướng dẫn chi tiết.',
      fallbackBest: 'Kéo ngón tay lệch hơn 10px trước khi thả nếu bạn muốn hủy thao tác giữ.',
    },
    actionSheet: {
      helpButton: 'Trợ giúp', close: 'Đóng thao tác', headingCategory: 'Tiêu đề', copyHeadingLink: 'Sao chép liên kết tiêu đề',
      bookmarkHeading: 'Đánh dấu tiêu đề', toggleSection: 'Thu gọn / Mở rộng mục', tableCategory: 'Bảng dữ liệu', copyTable: 'Sao chép bảng', openChart: 'Mở biểu đồ',
      moreActions: 'Thêm thao tác', rowActions: 'Thao tác cho {name}', linkCategory: 'Liên kết', mediaCategory: 'Hình ảnh / Sơ đồ', codeCategory: 'Mã nguồn', mathCategory: 'Công thức',
      open: 'Mở', switchToTab: 'Chuyển đến tab', expandFolder: 'Mở rộng thư mục', collapseFolder: 'Thu gọn thư mục',
    },
  },
  fr: {
    dock: { navLabel: 'Barre de navigation mobile', files: 'Fichiers', search: 'Rechercher', mode: 'Mode', toc: 'Sommaire', more: 'Plus' },
    modes: { title: 'Mode d’affichage', rendered: 'Lecture', inlineEdit: 'Édition locale', plain: 'Source brute', graph: 'Cartes graphe' },
    more: {
      title: 'Plus d’outils', close: 'Fermer le menu', workspaceTabs: 'Onglets d’espace', documentTabs: 'Onglets de document', newTab: 'Nouvel onglet',
      navigation: 'Navigation', back: 'Retour', forward: 'Avancer', refresh: 'Actualiser',
      document: 'Document', collapseAll: 'Tout réduire', expandAll: 'Tout développer', copyFile: 'Copier le Markdown', focusMode: 'Mode focus', exitFocusMode: 'Quitter le focus',
      panels: 'Panneaux et préférences', insights: 'Aperçus du workspace', exportCenter: 'Centre d’export', switchToLight: 'Mode clair', switchToDark: 'Mode sombre', settings: 'Paramètres', homepage: 'Accueil',
      links: 'Liens Web', modeTest: 'Test de mode', webAppMode: 'Mode Web App', download: 'Télécharger', features: 'Fonctionnalités', github: 'GitHub', privacy: 'Confidentialité', terms: 'Conditions',
    },
    swipe: { back: 'Retour', forward: 'Avancer' },
    touchGuide: {
      title: 'Guide des gestes tactiles', subtitle: 'Trois gestes simples pour lire et naviguer confortablement sur mobile et tablette.',
      g1Title: 'Appuyer, maintenir (~450ms) et relâcher', g1Desc: 'Maintenez un bouton jusqu’à ce que l’anneau s’allume puis relâchez pour ouvrir l’aide sans déclencher l’action.',
      g2Title: 'Balayage horizontal Retour & Avancer', g2Desc: 'Balayez à gauche ou à droite dans un document pour parcourir l’historique, sans gêner les tableaux ni l’éditeur.',
      g3Title: 'Toucher ⋮ ou maintenir lignes & contenu', g3Desc: 'Touchez ⋮ ou maintenez fichiers, onglets, titres, tableaux et liens pour afficher les actions avec ⓘ Aide.',
      practiceTitle: 'Essayer ici', practiceIdle: 'Pratiquer ici — Maintenir et relâcher', practiceCharging: 'Maintenez…', practiceArmed: 'Relâchez pour l’aide !', practiceDone: 'Bravo ! Vous maîtrisez l’aide par appui long.',
      footerNote: 'Affiché à la première visite puis uniquement après 14 jours d’inactivité.', gotIt: 'Compris', close: 'Fermer le guide',
    },
    helpDialog: {
      whatLabel: 'Ce que cela fait', howLabel: 'Comment l’utiliser', bestLabel: 'Bonnes pratiques', tryAction: 'Essayer', gotIt: 'Compris', close: 'Fermer l’aide',
      armedPill: 'Relâchez pour l’aide', fallbackCategory: 'Contrôle',
      fallbackWhat: 'Déclenche l’action « {title} » dans Markdown Explorer.',
      fallbackHow: 'Touchez une fois pour l’exécuter, ou maintenez 450ms pour consulter ce guide.',
      fallbackBest: 'Glissez le doigt de plus de 10px avant de relâcher pour annuler l’appui long.',
    },
    actionSheet: {
      helpButton: 'Aide', close: 'Fermer les actions', headingCategory: 'Titre', copyHeadingLink: 'Copier le lien du titre',
      bookmarkHeading: 'Ajouter aux signets', toggleSection: 'Réduire / Développer la section', tableCategory: 'Tableau de données', copyTable: 'Copier le tableau', openChart: 'Ouvrir le graphique',
      moreActions: 'Plus d’actions', rowActions: 'Actions pour {name}', linkCategory: 'Lien', mediaCategory: 'Image / Diagramme', codeCategory: 'Code', mathCategory: 'Formule',
      open: 'Ouvrir', switchToTab: 'Afficher l’onglet', expandFolder: 'Déplier le dossier', collapseFolder: 'Replier le dossier',
    },
  },
  es: {
    dock: { navLabel: 'Barra de navegación móvil', files: 'Archivos', search: 'Buscar', mode: 'Modo', toc: 'Índice', more: 'Más' },
    modes: { title: 'Modo de documento', rendered: 'Lectura', inlineEdit: 'Edición directa', plain: 'Código fuente', graph: 'Tarjetas grafo' },
    more: {
      title: 'Más herramientas', close: 'Cerrar menú', workspaceTabs: 'Pestañas del espacio', documentTabs: 'Pestañas del documento', newTab: 'Nueva pestaña',
      navigation: 'Navegación', back: 'Atrás', forward: 'Adelante', refresh: 'Actualizar',
      document: 'Documento', collapseAll: 'Contraer todo', expandAll: 'Expandir todo', copyFile: 'Copiar Markdown', focusMode: 'Modo enfoque', exitFocusMode: 'Salir de enfoque',
      panels: 'Paneles y ajustes', insights: 'Análisis del espacio', exportCenter: 'Centro de exportación', switchToLight: 'Modo claro', switchToDark: 'Modo oscuro', settings: 'Configuración', homepage: 'Inicio',
      links: 'Enlaces Web', modeTest: 'Modo prueba', webAppMode: 'Modo Web App', download: 'Descargar', features: 'Funciones', github: 'GitHub', privacy: 'Privacidad', terms: 'Términos',
    },
    swipe: { back: 'Atrás', forward: 'Adelante' },
    touchGuide: {
      title: 'Guía de gestos táctiles', subtitle: 'Tres gestos rápidos para leer y navegar cómodamente en teléfono y tableta.',
      g1Title: 'Pulsar, mantener (~450ms) y soltar', g1Desc: 'Mantén cualquier botón hasta que brille el anillo y suelta para abrir su ayuda sin activarlo.',
      g2Title: 'Deslizar horizontal Atrás y Adelante', g2Desc: 'Desliza izquierda o derecha en el documento para navegar el historial sin interferir con tablas o editores.',
      g3Title: 'Tocar ⋮ o mantener filas y contenido', g3Desc: 'Toca ⋮ o mantén archivos, pestañas, encabezados, tablas y enlaces para abrir acciones con acceso ⓘ Ayuda.',
      practiceTitle: 'Pruébalo aquí', practiceIdle: 'Practica aquí — Mantén y suelta', practiceCharging: 'Sigue manteniendo…', practiceArmed: '¡Suelta para ver la ayuda!', practiceDone: '¡Listo! Ya dominas la ayuda por pulsación.',
      footerNote: 'Se muestra en la primera visita y solo vuelve tras 14 días de inactividad.', gotIt: 'Entendido', close: 'Cerrar guía',
    },
    helpDialog: {
      whatLabel: 'Qué hace', howLabel: 'Cómo usarlo', bestLabel: 'Buenas prácticas', tryAction: 'Probar acción', gotIt: 'Entendido', close: 'Cerrar ayuda',
      armedPill: 'Suelta para ayuda', fallbackCategory: 'Control',
      fallbackWhat: 'Ejecuta la acción “{title}” en Markdown Explorer.',
      fallbackHow: 'Toca una vez para ejecutarla, o mantén 450ms para inspeccionar esta guía.',
      fallbackBest: 'Desliza el dedo más de 10px antes de soltar si deseas cancelar la pulsación larga.',
    },
    actionSheet: {
      helpButton: 'Ayuda', close: 'Cerrar acciones', headingCategory: 'Encabezado', copyHeadingLink: 'Copiar enlace del título',
      bookmarkHeading: 'Guardar marcador', toggleSection: 'Contraer / Expandir sección', tableCategory: 'Tabla de datos', copyTable: 'Copiar tabla', openChart: 'Abrir gráfico',
      moreActions: 'Más acciones', rowActions: 'Acciones de {name}', linkCategory: 'Enlace', mediaCategory: 'Imagen / Diagrama', codeCategory: 'Código', mathCategory: 'Fórmula',
      open: 'Abrir', switchToTab: 'Ir a la pestaña', expandFolder: 'Expandir carpeta', collapseFolder: 'Contraer carpeta',
    },
  },
  zh: {
    dock: { navLabel: '移动端导航栏', files: '文件', search: '搜索', mode: '模式', toc: '目录', more: '更多' },
    modes: { title: '文档视图模式', rendered: '阅读视图', inlineEdit: '行内编辑', plain: '纯源码', graph: '图谱卡片' },
    more: {
      title: '更多工具', close: '关闭菜单', workspaceTabs: '工作区标签页', documentTabs: '文档标签页', newTab: '新建标签页',
      navigation: '导航', back: '后退', forward: '前进', refresh: '刷新',
      document: '文档', collapseAll: '全部折叠', expandAll: '全部展开', copyFile: '复制 Markdown', focusMode: '专注模式', exitFocusMode: '退出专注',
      panels: '面板与偏好', insights: '工作区洞察', exportCenter: '导出中心', switchToLight: '浅色模式', switchToDark: '深色模式', settings: '设置', homepage: '主页',
      links: '网页链接', modeTest: '模式测试', webAppMode: 'Web 应用模式', download: '下载', features: '功能特性', github: 'GitHub', privacy: '隐私', terms: '条款',
    },
    swipe: { back: '后退', forward: '前进' },
    touchGuide: {
      title: '触控手势指南', subtitle: '三种快捷手势，让手机和平板阅读更加轻松顺手。',
      g1Title: '长按 (~450ms) 后松手', g1Desc: '按住任意按钮直到光环亮起后松开，即可查看帮助说明而不误触执行。',
      g2Title: '水平滑动后退与前进', g2Desc: '在文档区域左右滑动可切换阅读历史，宽表格与编辑器内会自动保护不被误触发。',
      g3Title: '轻触 ⋮ 或长按列表与正文元素', g3Desc: '轻触 ⋮ 或长按文件、标签、标题、表格和链接，可打开含 ⓘ 帮助入口的操作面板。',
      practiceTitle: '在此练习', practiceIdle: '按住不放并松开试试', practiceCharging: '继续按住…', practiceArmed: '松开即可打开帮助！', practiceDone: '太棒了！你已掌握长按帮助手势。',
      footerNote: '仅在首次打开时展示，并在连续 14 天未活动后再次提醒。', gotIt: '知道了', close: '关闭指南',
    },
    helpDialog: {
      whatLabel: '功能说明', howLabel: '使用方法', bestLabel: '最佳实践', tryAction: '试用操作', gotIt: '知道了', close: '关闭帮助',
      armedPill: '松开查看帮助', fallbackCategory: '控件',
      fallbackWhat: '在 Markdown Explorer 中触发“{title}”操作。',
      fallbackHow: '轻触一次立即执行，或长按 450ms 打开本帮助说明。',
      fallbackBest: '如需取消长按帮助，可在松手前将手指向外滑动超过 10px。',
    },
    actionSheet: {
      helpButton: '帮助', close: '关闭操作菜单', headingCategory: '标题', copyHeadingLink: '复制标题链接',
      bookmarkHeading: '收藏该标题', toggleSection: '折叠 / 展开章节', tableCategory: '数据表格', copyTable: '复制表格', openChart: '打开图表',
      moreActions: '更多操作', rowActions: '{name} 的操作', linkCategory: '链接', mediaCategory: '图片 / 图表', codeCategory: '代码', mathCategory: '公式',
      open: '打开', switchToTab: '切换到此标签', expandFolder: '展开文件夹', collapseFolder: '折叠文件夹',
    },
  },
  no: {
    dock: { navLabel: 'Mobilnavigasjon', files: 'Filer', search: 'Søk', mode: 'Modus', toc: 'Innhold', more: 'Mer' },
    modes: { title: 'Dokumentvisning', rendered: 'Lesevisning', inlineEdit: 'Direkteredigering', plain: 'Kildetekst', graph: 'Grafkort' },
    more: {
      title: 'Flere verktøy', close: 'Lukk meny', workspaceTabs: 'Arbeidsområde-faner', documentTabs: 'Dokumentfaner', newTab: 'Ny fane',
      navigation: 'Navigasjon', back: 'Tilbake', forward: 'Frem', refresh: 'Oppdater',
      document: 'Dokument', collapseAll: 'Skjul alle', expandAll: 'Utvid alle', copyFile: 'Kopier Markdown', focusMode: 'Fokusmodus', exitFocusMode: 'Avslutt fokus',
      panels: 'Paneler og valg', insights: 'Innsikt i arbeidsområde', exportCenter: 'Eksportsenter', switchToLight: 'Lys modus', switchToDark: 'Mørk modus', settings: 'Innstillinger', homepage: 'Hjem',
      links: 'Nettlenker', modeTest: 'Modustest', webAppMode: 'Webapp-modus', download: 'Last ned', features: 'Funksjoner', github: 'GitHub', privacy: 'Personvern', terms: 'Vilkår',
    },
    swipe: { back: 'Tilbake', forward: 'Frem' },
    touchGuide: {
      title: 'Veiledning for berøringsgester', subtitle: 'Tre enkle gester laget for behagelig lesing på mobil og nettbrett.',
      g1Title: 'Trykk, hold (~450ms) og slipp', g1Desc: 'Hold en knapp inne til ringen lyser opp og slipp for å åpne hjelp uten å aktivere knappen.',
      g2Title: 'Sveip horisontalt Tilbake og Frem', g2Desc: 'Sveip til venstre eller høyre i dokumentet for å bla i historikken. Brede tabeller og redigering er beskyttet.',
      g3Title: 'Trykk ⋮ eller hold rader og innhold', g3Desc: 'Trykk ⋮ eller hold filer, faner, overskrifter, tabeller og lenker for handlingsark med ⓘ Hjelp.',
      practiceTitle: 'Prøv her', practiceIdle: 'Øv her — Hold og slipp meg', practiceCharging: 'Fortsett å holde…', practiceArmed: 'Slipp for hjelp!', practiceDone: 'Flott! Du mestrer hold-og-slipp-hjelp.',
      footerNote: 'Vises første gang og kun på nytt etter 14 dager uten aktivitet.', gotIt: 'Forstått', close: 'Lukk veiledning',
    },
    helpDialog: {
      whatLabel: 'Hva den gjør', howLabel: 'Slik bruker du den', bestLabel: 'Beste praksis', tryAction: 'Prøv handling', gotIt: 'Forstått', close: 'Lukk hjelp',
      armedPill: 'Slipp for hjelp', fallbackCategory: 'Kontroll',
      fallbackWhat: 'Utfører handlingen «{title}» i Markdown Explorer.',
      fallbackHow: 'Trykk én gang for å kjøre den, eller hold inne i 450ms for å lese denne veiledningen.',
      fallbackBest: 'Dra fingeren mer enn 10px bort før du slipper dersom du vil avbryte et langt trykk.',
    },
    actionSheet: {
      helpButton: 'Hjelp', close: 'Lukk handlinger', headingCategory: 'Overskrift', copyHeadingLink: 'Kopier overskriftslenke',
      bookmarkHeading: 'Bokmerk overskrift', toggleSection: 'Skjul / Utvid seksjon', tableCategory: 'Datatabell', copyTable: 'Kopier tabell', openChart: 'Åpne diagram',
      moreActions: 'Flere handlinger', rowActions: 'Handlinger for {name}', linkCategory: 'Lenke', mediaCategory: 'Bilde / Diagram', codeCategory: 'Kode', mathCategory: 'Matematikk',
      open: 'Åpne', switchToTab: 'Bytt til fanen', expandFolder: 'Utvid mappen', collapseFolder: 'Skjul mappen',
    },
  },
  ja: {
    dock: { navLabel: 'モバイルナビゲーション', files: 'ファイル', search: '検索', mode: 'モード', toc: '目次', more: 'その他' },
    modes: { title: '表示モード', rendered: '閲覧表示', inlineEdit: 'インライン編集', plain: 'ソース編集', graph: 'グラフカード' },
    more: {
      title: 'その他のツール', close: 'メニューを閉じる', workspaceTabs: 'ワークスペースタブ', documentTabs: 'ドキュメントタブ', newTab: '新しいタブ',
      navigation: 'ナビゲーション', back: '戻る', forward: '進む', refresh: '更新',
      document: 'ドキュメント', collapseAll: 'すべて折りたたむ', expandAll: 'すべて展開', copyFile: 'Markdown をコピー', focusMode: 'フォーカスモード', exitFocusMode: 'フォーカス終了',
      panels: 'パネルと設定', insights: 'ワークスペース分析', exportCenter: 'エクスポート', switchToLight: 'ライトモード', switchToDark: 'ダークモード', settings: '設定', homepage: 'ホーム',
      links: 'Web リンク', modeTest: 'モードテスト', webAppMode: 'Web アプリモード', download: 'ダウンロード', features: '機能', github: 'GitHub', privacy: 'プライバシー', terms: '利用規約',
    },
    swipe: { back: '戻る', forward: '進む' },
    touchGuide: {
      title: 'タッチジェスチャーガイド', subtitle: 'スマホ・タブレットで快適に読むための3つの基本操作です。',
      g1Title: '長押し (~450ms) して離す', g1Desc: 'ボタンをリングが光るまで押してから離すと、実行せずにヘルプを開けます。',
      g2Title: '左右スワイプで戻る・進む', g2Desc: '文書上で左右にスワイプして履歴を移動できます。広い表やエディタ内では誤作動しません。',
      g3Title: '⋮ をタップまたは行・本文を長押し', g3Desc: 'ファイル・タブ・見出し・表・リンクで操作シートと ⓘ ヘルプを開けます。',
      practiceTitle: 'ここで練習', practiceIdle: 'ここを長押しして離してください', practiceCharging: 'そのまま押し続け…', practiceArmed: '離すとヘルプが開きます！', practiceDone: '完了！長押しヘルプを習得しました。',
      footerNote: '初回表示後、14日間操作がない場合のみ再表示されます。', gotIt: 'わかった', close: 'ガイドを閉じる',
    },
    helpDialog: {
      whatLabel: '機能の概要', howLabel: '使い方', bestLabel: '活用のヒント', tryAction: '操作を試す', gotIt: '閉じる', close: 'ヘルプを閉じる',
      armedPill: '離すとヘルプ', fallbackCategory: 'コントロール',
      fallbackWhat: 'Markdown Explorer で「{title}」を実行します。',
      fallbackHow: '1回タップで即実行、450ms 長押しして離すとこのヘルプを表示します。',
      fallbackBest: '長押しをキャンセルしたい場合は、指を離す前に 10px 以上動かしてください。',
    },
    actionSheet: {
      helpButton: 'ヘルプ', close: '操作を閉じる', headingCategory: '見出し', copyHeadingLink: '見出しリンクをコピー',
      bookmarkHeading: '見出しをブックマーク', toggleSection: 'セクションを開閉', tableCategory: 'データ表', copyTable: '表をコピー', openChart: 'チャートを開く',
      moreActions: 'その他の操作', rowActions: '{name} の操作', linkCategory: 'リンク', mediaCategory: '画像 / 図表', codeCategory: 'コード', mathCategory: '数式',
      open: '開く', switchToTab: 'このタブに切り替え', expandFolder: 'フォルダーを展開', collapseFolder: 'フォルダーを折りたたむ',
    },
  },
  ko: {
    dock: { navLabel: '모바일 탐색 바', files: '파일', search: '검색', mode: '모드', toc: '목차', more: '더보기' },
    modes: { title: '문서 보기 모드', rendered: '읽기 보기', inlineEdit: '인라인 편집', plain: '원본 소스', graph: '그래프 카드' },
    more: {
      title: '추가 도구', close: '메뉴 닫기', workspaceTabs: '작업 공간 탭', documentTabs: '문서 탭', newTab: '새 탭',
      navigation: '탐색', back: '뒤로', forward: '앞으로', refresh: '새로고침',
      document: '문서', collapseAll: '모두 접기', expandAll: '모두 펼치기', copyFile: 'Markdown 복사', focusMode: '집중 모드', exitFocusMode: '집중 종료',
      panels: '패널 및 설정', insights: '작업 공간 인사이트', exportCenter: '내보내기 센터', switchToLight: '라이트 모드', switchToDark: '다크 모드', settings: '설정', homepage: '홈',
      links: '웹 링크', modeTest: '모드 테스트', webAppMode: '웹 앱 모드', download: '다운로드', features: '기능', github: 'GitHub', privacy: '개인정보', terms: '약관',
    },
    swipe: { back: '뒤로', forward: '앞으로' },
    touchGuide: {
      title: '터치 제스처 안내', subtitle: '휴대폰과 태블릿에서 편하게 읽고 탐색할 수 있는 세 가지 제스처입니다.',
      g1Title: '누르고 유지 (~450ms) 후 떼기', g1Desc: '버튼의 링이 켜질 때까지 길게 누른 뒤 손을 떼면 실행하지 않고 도움말을 엽니다.',
      g2Title: '가로 스와이프로 뒤로 · 앞으로', g2Desc: '문서 화면에서 좌우로 스와이프해 기록을 이동합니다. 넓은 표와 편집기는 안전하게 보호됩니다.',
      g3Title: '⋮ 탭 또는 항목 · 본문 길게 누르기', g3Desc: '파일, 탭, 제목, 표, 링크에서 ⓘ 도움말이 포함된 작업 시트를 엽니다.',
      practiceTitle: '여기서 연습하기', practiceIdle: '여기를 길게 눌렀다 떼어보세요', practiceCharging: '계속 누르세요…', practiceArmed: '손을 떼면 도움말이 열립니다!', practiceDone: '좋아요! 길게 눌러 도움말 보기를 익혔습니다.',
      footerNote: '첫 방문 시 표시되며 14일 이상 비활성 상태일 때만 다시 나타납니다.', gotIt: '확인', close: '안내 닫기',
    },
    helpDialog: {
      whatLabel: '기능 설명', howLabel: '사용 방법', bestLabel: '추천 팁', tryAction: '동작 실행', gotIt: '확인', close: '도움말 닫기',
      armedPill: '떼면 도움말 열기', fallbackCategory: '컨트롤',
      fallbackWhat: 'Markdown Explorer에서 “{title}” 동작을 실행합니다.',
      fallbackHow: '한 번 탭하면 즉시 실행되고, 450ms 길게 누르면 이 안내를 확인합니다.',
      fallbackBest: '길게 누르기를 취소하려면 손을 떼기 전에 10px 이상 손가락을 움직이세요.',
    },
    actionSheet: {
      helpButton: '도움말', close: '작업 닫기', headingCategory: '제목', copyHeadingLink: '제목 링크 복사',
      bookmarkHeading: '제목 북마크', toggleSection: '섹션 접기 / 펼치기', tableCategory: '데이터 표', copyTable: '표 복사', openChart: '차트 열기',
      moreActions: '추가 작업', rowActions: '{name} 작업', linkCategory: '링크', mediaCategory: '이미지 / 다이어그램', codeCategory: '코드', mathCategory: '수식',
      open: '열기', switchToTab: '이 탭으로 전환', expandFolder: '폴더 펼치기', collapseFolder: '폴더 접기',
    },
  },
  ru: {
    dock: { navLabel: 'Мобильная панель навигации', files: 'Файлы', search: 'Поиск', mode: 'Режим', toc: 'Оглавление', more: 'Ещё' },
    modes: { title: 'Режим документа', rendered: 'Чтение', inlineEdit: 'Правка на месте', plain: 'Исходный текст', graph: 'Карточки графа' },
    more: {
      title: 'Другие инструменты', close: 'Закрыть меню', workspaceTabs: 'Вкладки рабочих областей', documentTabs: 'Вкладки документов', newTab: 'Новая вкладка',
      navigation: 'Навигация', back: 'Назад', forward: 'Вперёд', refresh: 'Обновить',
      document: 'Документ', collapseAll: 'Свернуть всё', expandAll: 'Развернуть всё', copyFile: 'Копировать Markdown', focusMode: 'Режим фокуса', exitFocusMode: 'Выйти из фокуса',
      panels: 'Панели и настройки', insights: 'Аналитика области', exportCenter: 'Центр экспорта', switchToLight: 'Светлая тема', switchToDark: 'Тёмная тема', settings: 'Настройки', homepage: 'Главная',
      links: 'Веб-ссылки', modeTest: 'Тест режима', webAppMode: 'Режим Web App', download: 'Скачать', features: 'Возможности', github: 'GitHub', privacy: 'Конфиденциальность', terms: 'Условия',
    },
    swipe: { back: 'Назад', forward: 'Вперёд' },
    touchGuide: {
      title: 'Справочник жестов', subtitle: 'Три простых жеста для удобного чтения на телефоне и планшете.',
      g1Title: 'Нажмите, удерживайте (~450мс) и отпустите', g1Desc: 'Удерживайте любую кнопку до подсветки кольца, затем отпустите, чтобы открыть справку без нажатия.',
      g2Title: 'Горизонтальный свайп Назад и Вперёд', g2Desc: 'Смахните влево или вправо в документе для перехода по истории. Широкие таблицы и редактор защищены.',
      g3Title: 'Нажмите ⋮ или удерживайте строки и элементы', g3Desc: 'Откройте меню действий с кнопкой ⓘ Справка для файлов, вкладок, заголовков, таблиц и ссылок.',
      practiceTitle: 'Попробуйте здесь', practiceIdle: 'Потренируйтесь — Удерживайте и отпустите', practiceCharging: 'Удерживайте…', practiceArmed: 'Отпустите для справки!', practiceDone: 'Отлично! Вы освоили жест справки.',
      footerNote: 'Показывается при первом открытии и повторно только через 14 дней бездействия.', gotIt: 'Понятно', close: 'Закрыть руководство',
    },
    helpDialog: {
      whatLabel: 'Что делает', howLabel: 'Как использовать', bestLabel: 'Советы', tryAction: 'Выполнить', gotIt: 'Понятно', close: 'Закрыть справку',
      armedPill: 'Отпустите для справки', fallbackCategory: 'Элемент',
      fallbackWhat: 'Выполняет действие «{title}» в Markdown Explorer.',
      fallbackHow: 'Коснитесь один раз для запуска или удерживайте 450мс для открытия справки.',
      fallbackBest: 'Сдвиньте палец более чем на 10px до отпускания, чтобы отменить удержание.',
    },
    actionSheet: {
      helpButton: 'Справка', close: 'Закрыть действия', headingCategory: 'Заголовок', copyHeadingLink: 'Копировать ссылку заголовка',
      bookmarkHeading: 'Добавить в закладки', toggleSection: 'Свернуть / Развернуть раздел', tableCategory: 'Таблица данных', copyTable: 'Копировать таблицу', openChart: 'Открыть диаграмму',
      moreActions: 'Другие действия', rowActions: 'Действия для {name}', linkCategory: 'Ссылка', mediaCategory: 'Изображение / Схема', codeCategory: 'Код', mathCategory: 'Формула',
      open: 'Открыть', switchToTab: 'Перейти на вкладку', expandFolder: 'Развернуть папку', collapseFolder: 'Свернуть папку',
    },
  },
};

export function getMobileTranslations(lang?: string): MobileTranslations {
  const normalized = (lang || 'en').toLowerCase().split(/[-_]/)[0] as AppLanguage;
  return MOBILE_TRANSLATIONS[normalized] ?? MOBILE_TRANSLATIONS.en;
}
