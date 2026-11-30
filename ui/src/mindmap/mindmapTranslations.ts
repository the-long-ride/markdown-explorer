import type { AppLanguage } from '../contexts/languageOptions';

export interface MindMapTranslations {
  pageView: string;
  graphCards: string;
  modeSwitchLabel: string;
  layoutMindMap: string;
  layoutRadial: string;
  layoutFrames: string;
  resetLayout: string;
  zoomIn: string;
  zoomOut: string;
  fitView: string;
  minimap: string;
  boardLabel: string;
  filterLinked: string;
  filterRelated: string;
  filterSiblings: string;
  badgeLinked: string;
  badgeRelated: string;
  badgeSibling: string;
  frameRoot: string;
  frameSections: string;
  frameLeaves: string;
  expandToRead: string;
  readPage: string;
  pivotGraph: string;
  noSections: string;
  emptyHint: string;
  prevSection: string;
  nextSection: string;
  dockToSide: string;
  centerSpotlight: string;
  openInPageView: string;
  closeReader: string;
  resizeSplit: string;
  connectedLeaves: string;
  readerDialogLabel: string;
  sameFolder: string;
  explicitLink: string;
  openedFromGraph: string;
  backToGraph: string;
  untitledOrigin: string;
}

export const MINDMAP_TRANSLATIONS: Record<AppLanguage, MindMapTranslations> = {
  en: {
    pageView: 'Page View', graphCards: 'Graph Cards', modeSwitchLabel: 'Document view mode',
    layoutMindMap: 'Mind Map', layoutRadial: 'Radial', layoutFrames: 'Frames', resetLayout: 'Reset Layout',
    zoomIn: 'Zoom in', zoomOut: 'Zoom out', fitView: 'Fit view', minimap: 'Minimap', boardLabel: 'Document mind map board',
    filterLinked: 'Linked', filterRelated: 'Related', filterSiblings: 'Siblings',
    badgeLinked: 'Linked', badgeRelated: 'Related', badgeSibling: 'Sibling',
    frameRoot: 'Overview', frameSections: 'Sections', frameLeaves: 'Connected Notes',
    expandToRead: 'Expand to Read', readPage: 'Read Page', pivotGraph: 'Pivot Graph',
    noSections: 'No sections in this document', emptyHint: 'Add headings or links to explore this document spatially.',
    prevSection: 'Prev Section', nextSection: 'Next Section', dockToSide: 'Dock to Side', centerSpotlight: 'Center Spotlight',
    openInPageView: 'Open in Page View', closeReader: 'Close reader', resizeSplit: 'Resize map and reader panes',
    connectedLeaves: 'Connected files', readerDialogLabel: 'Section reader', sameFolder: 'Same folder', explicitLink: 'Linked reference',
    openedFromGraph: 'Opened from {origin} Graph', backToGraph: 'Back to {origin} Graph', untitledOrigin: 'Document',
  },
  vi: {
    pageView: 'Chế độ trang', graphCards: 'Thẻ sơ đồ', modeSwitchLabel: 'Chế độ xem tài liệu',
    layoutMindMap: 'Sơ đồ tư duy', layoutRadial: 'Tỏa tròn', layoutFrames: 'Khung nhóm', resetLayout: 'Đặt lại bố cục',
    zoomIn: 'Phóng to', zoomOut: 'Thu nhỏ', fitView: 'Vừa khung', minimap: 'Bản đồ thu nhỏ', boardLabel: 'Bảng sơ đồ tư duy tài liệu',
    filterLinked: 'Đã liên kết', filterRelated: 'Liên quan', filterSiblings: 'Cùng thư mục',
    badgeLinked: 'Liên kết', badgeRelated: 'Liên quan', badgeSibling: 'Cùng thư mục',
    frameRoot: 'Tổng quan', frameSections: 'Các mục', frameLeaves: 'Ghi chú kết nối',
    expandToRead: 'Mở rộng để đọc', readPage: 'Đọc trang', pivotGraph: 'Mở sơ đồ',
    noSections: 'Chưa có mục nào trong tài liệu', emptyHint: 'Thêm tiêu đề hoặc liên kết để khám phá tài liệu trực quan.',
    prevSection: 'Mục trước', nextSection: 'Mục tiếp', dockToSide: 'Gắn sang bên', centerSpotlight: 'Thu vào giữa',
    openInPageView: 'Mở ở chế độ trang', closeReader: 'Đóng trình đọc', resizeSplit: 'Đổi kích thước sơ đồ và trình đọc',
    connectedLeaves: 'Tệp kết nối', readerDialogLabel: 'Trình đọc mục', sameFolder: 'Cùng thư mục', explicitLink: 'Liên kết trực tiếp',
    openedFromGraph: 'Mở từ Sơ đồ {origin}', backToGraph: 'Quay lại Sơ đồ {origin}', untitledOrigin: 'Tài liệu',
  },
  fr: {
    pageView: 'Vue page', graphCards: 'Cartes graphe', modeSwitchLabel: 'Mode d’affichage du document',
    layoutMindMap: 'Carte mentale', layoutRadial: 'Radial', layoutFrames: 'Cadres', resetLayout: 'Réinitialiser',
    zoomIn: 'Zoom avant', zoomOut: 'Zoom arrière', fitView: 'Ajuster la vue', minimap: 'Minimap', boardLabel: 'Tableau carte mentale du document',
    filterLinked: 'Liées', filterRelated: 'Similaires', filterSiblings: 'Voisines',
    badgeLinked: 'Liée', badgeRelated: 'Similaire', badgeSibling: 'Voisine',
    frameRoot: 'Aperçu', frameSections: 'Sections', frameLeaves: 'Notes liées',
    expandToRead: 'Ouvrir pour lire', readPage: 'Lire la page', pivotGraph: 'Pivoter graphe',
    noSections: 'Aucune section dans ce document', emptyHint: 'Ajoutez des titres ou des liens pour explorer le document.',
    prevSection: 'Section préc.', nextSection: 'Section suiv.', dockToSide: 'Ancrer sur le côté', centerSpotlight: 'Centrer l’aperçu',
    openInPageView: 'Ouvrir en vue page', closeReader: 'Fermer le lecteur', resizeSplit: 'Redimensionner la carte et le lecteur',
    connectedLeaves: 'Fichiers connectés', readerDialogLabel: 'Lecteur de section', sameFolder: 'Même dossier', explicitLink: 'Référence liée',
    openedFromGraph: 'Ouvert depuis le graphe {origin}', backToGraph: 'Retour au graphe {origin}', untitledOrigin: 'Document',
  },
  es: {
    pageView: 'Vista página', graphCards: 'Tarjetas mapa', modeSwitchLabel: 'Modo de vista del documento',
    layoutMindMap: 'Mapa mental', layoutRadial: 'Radial', layoutFrames: 'Marcos', resetLayout: 'Restablecer',
    zoomIn: 'Acercar', zoomOut: 'Alejar', fitView: 'Ajustar vista', minimap: 'Minimapa', boardLabel: 'Tablero de mapa mental',
    filterLinked: 'Enlazadas', filterRelated: 'Relacionadas', filterSiblings: 'Carpeta',
    badgeLinked: 'Enlazada', badgeRelated: 'Relacionada', badgeSibling: 'Misma carpeta',
    frameRoot: 'Resumen', frameSections: 'Secciones', frameLeaves: 'Notas conectadas',
    expandToRead: 'Ampliar para leer', readPage: 'Leer página', pivotGraph: 'Abrir mapa',
    noSections: 'Sin secciones en este documento', emptyHint: 'Añade encabezados o enlaces para explorar visualmente.',
    prevSection: 'Sección ant.', nextSection: 'Sección sig.', dockToSide: 'Acoplar al lado', centerSpotlight: 'Centrar lectura',
    openInPageView: 'Abrir en vista página', closeReader: 'Cerrar lector', resizeSplit: 'Ajustar tamaño de mapa y lector',
    connectedLeaves: 'Archivos conectados', readerDialogLabel: 'Lector de sección', sameFolder: 'Misma carpeta', explicitLink: 'Enlace directo',
    openedFromGraph: 'Abierto desde el mapa de {origin}', backToGraph: 'Volver al mapa de {origin}', untitledOrigin: 'Documento',
  },
  zh: {
    pageView: '页面视图', graphCards: '图谱卡片', modeSwitchLabel: '文档视图模式',
    layoutMindMap: '思维导图', layoutRadial: '放射布局', layoutFrames: '分组画框', resetLayout: '重置布局',
    zoomIn: '放大', zoomOut: '缩小', fitView: '适应画布', minimap: '小地图', boardLabel: '文档思维导图画布',
    filterLinked: '已链接', filterRelated: '相关', filterSiblings: '同目录',
    badgeLinked: '链接', badgeRelated: '相关', badgeSibling: '同目录',
    frameRoot: '概览', frameSections: '章节', frameLeaves: '关联笔记',
    expandToRead: '展开阅读', readPage: '阅读页面', pivotGraph: '切换图谱',
    noSections: '此文档暂无章节', emptyHint: '添加标题或链接即可在空间画布中浏览。',
    prevSection: '上一节', nextSection: '下一节', dockToSide: '停靠到侧边', centerSpotlight: '居中聚焦',
    openInPageView: '在页面视图中打开', closeReader: '关闭阅读器', resizeSplit: '调整画布与阅读窗格',
    connectedLeaves: '关联文件', readerDialogLabel: '章节阅读器', sameFolder: '同目录文件', explicitLink: '显式引用',
    openedFromGraph: '来自 {origin} 图谱', backToGraph: '返回 {origin} 图谱', untitledOrigin: '文档',
  },
  no: {
    pageView: 'Sidevisning', graphCards: 'Grafkort', modeSwitchLabel: 'Dokumentvisningsmodus',
    layoutMindMap: 'Tankekart', layoutRadial: 'Radiell', layoutFrames: 'Rammer', resetLayout: 'Tilbakestill',
    zoomIn: 'Zoom inn', zoomOut: 'Zoom ut', fitView: 'Tilpass visning', minimap: 'Minikart', boardLabel: 'Tankekart for dokument',
    filterLinked: 'Lenket', filterRelated: 'Relatert', filterSiblings: 'Samme mappe',
    badgeLinked: 'Lenket', badgeRelated: 'Relatert', badgeSibling: 'Søskenfil',
    frameRoot: 'Oversikt', frameSections: 'Seksjoner', frameLeaves: 'Tilkoblede notater',
    expandToRead: 'Utvid for å lese', readPage: 'Les side', pivotGraph: 'Åpne graf',
    noSections: 'Ingen seksjoner i dette dokumentet', emptyHint: 'Legg til overskrifter eller lenker for å utforske visuelt.',
    prevSection: 'Forrige seksjon', nextSection: 'Neste seksjon', dockToSide: 'Dokk til side', centerSpotlight: 'Midtstilt fokus',
    openInPageView: 'Åpne i sidevisning', closeReader: 'Lukk leser', resizeSplit: 'Endre størrelse på kart og leser',
    connectedLeaves: 'Tilkoblede filer', readerDialogLabel: 'Seksjonsleser', sameFolder: 'Samme mappe', explicitLink: 'Direkte lenke',
    openedFromGraph: 'Åpnet fra {origin}-graf', backToGraph: 'Tilbake til {origin}-graf', untitledOrigin: 'Dokument',
  },
  ja: {
    pageView: 'ページ表示', graphCards: 'グラフカード', modeSwitchLabel: 'ドキュメント表示モード',
    layoutMindMap: 'マインドマップ', layoutRadial: '放射状', layoutFrames: 'フレーム', resetLayout: 'レイアウト初期化',
    zoomIn: '拡大', zoomOut: '縮小', fitView: '全体を表示', minimap: 'ミニマップ', boardLabel: 'ドキュメントマインドマップ',
    filterLinked: 'リンク済み', filterRelated: '関連', filterSiblings: '同フォルダ',
    badgeLinked: 'リンク', badgeRelated: '関連', badgeSibling: '同フォルダ',
    frameRoot: '概要', frameSections: 'セクション', frameLeaves: '関連ノート',
    expandToRead: '展開して読む', readPage: 'ページを読む', pivotGraph: 'グラフへ切替',
    noSections: 'この文書にはセクションがありません', emptyHint: '見出しやリンクを追加すると空間ボードで探索できます。',
    prevSection: '前のセクション', nextSection: '次のセクション', dockToSide: '横にドック', centerSpotlight: '中央スポットライト',
    openInPageView: 'ページ表示で開く', closeReader: 'リーダーを閉じる', resizeSplit: 'マップとリーダーのサイズ調整',
    connectedLeaves: '関連ファイル', readerDialogLabel: 'セクションリーダー', sameFolder: '同じフォルダ', explicitLink: '直接リンク',
    openedFromGraph: '{origin} グラフから開きました', backToGraph: '{origin} グラフに戻る', untitledOrigin: 'ドキュメント',
  },
  ko: {
    pageView: '페이지 보기', graphCards: '그래프 카드', modeSwitchLabel: '문서 보기 모드',
    layoutMindMap: '마인드맵', layoutRadial: '방사형', layoutFrames: '프레임', resetLayout: '레이아웃 초기화',
    zoomIn: '확대', zoomOut: '축소', fitView: '화면 맞춤', minimap: '미니맵', boardLabel: '문서 마인드맵 보드',
    filterLinked: '연결됨', filterRelated: '관련 문서', filterSiblings: '같은 폴더',
    badgeLinked: '연결', badgeRelated: '관련', badgeSibling: '같은 폴더',
    frameRoot: '개요', frameSections: '섹션', frameLeaves: '연결된 노트',
    expandToRead: '펼쳐서 읽기', readPage: '페이지 읽기', pivotGraph: '그래프 열기',
    noSections: '이 문서에 섹션이 없습니다', emptyHint: '제목이나 링크를 추가하여 공간 보드로 탐색하세요.',
    prevSection: '이전 섹션', nextSection: '다음 섹션', dockToSide: '측면에 도킹', centerSpotlight: '가운데 집중',
    openInPageView: '페이지 보기에서 열기', closeReader: '리더 닫기', resizeSplit: '지도 및 리더 창 크기 조절',
    connectedLeaves: '연결된 파일', readerDialogLabel: '섹션 리더', sameFolder: '같은 폴더', explicitLink: '직접 링크',
    openedFromGraph: '{origin} 그래프에서 열림', backToGraph: '{origin} 그래프로 돌아가기', untitledOrigin: '문서',
  },
  ru: {
    pageView: 'Страница', graphCards: 'Карточки графа', modeSwitchLabel: 'Режим просмотра документа',
    layoutMindMap: 'Ментальная карта', layoutRadial: 'Радиальная', layoutFrames: 'Группы', resetLayout: 'Сбросить макет',
    zoomIn: 'Приблизить', zoomOut: 'Отдалить', fitView: 'По размеру', minimap: 'Миникарта', boardLabel: 'Полотно ментальной карты',
    filterLinked: 'Связанные', filterRelated: 'Похожие', filterSiblings: 'Соседние',
    badgeLinked: 'Связь', badgeRelated: 'Похожий', badgeSibling: 'В папке',
    frameRoot: 'Обзор', frameSections: 'Разделы', frameLeaves: 'Связанные заметки',
    expandToRead: 'Открыть чтение', readPage: 'Читать страницу', pivotGraph: 'Открыть граф',
    noSections: 'В документе нет разделов', emptyHint: 'Добавьте заголовки или ссылки для пространственного обзора.',
    prevSection: 'Пред. раздел', nextSection: 'След. раздел', dockToSide: 'Закрепить сбоку', centerSpotlight: 'По центру',
    openInPageView: 'Открыть в странице', closeReader: 'Закрыть просмотр', resizeSplit: 'Изменить размер карты и чтения',
    connectedLeaves: 'Связанные файлы', readerDialogLabel: 'Чтение раздела', sameFolder: 'Та же папка', explicitLink: 'Прямая ссылка',
    openedFromGraph: 'Открыто из графа {origin}', backToGraph: 'Назад к графу {origin}', untitledOrigin: 'Документ',
  },
};

export function getMindMapTranslations(language?: string): MindMapTranslations {
  return MINDMAP_TRANSLATIONS[language as AppLanguage] ?? MINDMAP_TRANSLATIONS.en;
}
