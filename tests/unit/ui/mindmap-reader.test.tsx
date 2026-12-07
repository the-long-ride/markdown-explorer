import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import { DocumentEnvironmentContext, type DocumentEnvironment } from '../../../ui/src/components/Content/DocumentEnvironmentContext';
import type { DocumentMindMap } from '../../../ui/src/mindmap/types';
import { MindMapReaderOverlay } from '../../../ui/src/components/MindMap/MindMapReaderOverlay';

const mockMap: DocumentMindMap = {
  filePath: '/ws/docs/spec.md',
  relativePath: 'docs/spec.md',
  title: 'Architecture Spec',
  tags: ['mindmap'],
  summary: 'Spec summary.',
  sections: [
    {
      id: 'section:overview',
      anchorId: 'overview',
      heading: 'Overview',
      level: 2,
      summary: 'Overview section',
      subHeadings: ['Context'],
      badges: ['Table', 'Checklist'],
      htmlSlice: `<section class="mdn-section mdn-section--h2" id="overview"><div class="mdn-section-body"><p>Overview body with <a href="./api.md">API</a> and <a href="./other.md">Other</a> and <a href="#local-anchor">Jump</a>.</p><img class="mdn-img" src="diagram.png" alt="Diagram" /><div id="local-anchor">Target</div><table class="mdn-table"><thead><tr><th>Col</th></tr></thead><tbody><tr><td>Val</td></tr></tbody></table><ul><li class="mdn-list-item mdn-task is-checked"><span>Done</span></li></ul></div></section>`,
    },
    {
      id: 'section:details',
      anchorId: 'details',
      heading: 'Details',
      level: 2,
      summary: 'Details section',
      subHeadings: [],
      badges: ['Code'],
      htmlSlice: `<section class="mdn-section mdn-section--h2" id="details"><div class="mdn-section-body"><pre><code>const x = 1;</code></pre></div></section>`,
    },
  ],
  leaves: [
    {
      id: 'leaf:linked:docs/api.md',
      path: '/ws/docs/api.md',
      relativePath: 'docs/api.md',
      title: 'API Reference',
      kind: 'linked',
      fromSectionId: 'section:overview',
      badge: 'Linked',
      reason: 'Linked reference',
    },
  ],
};

describe('MindMapReaderOverlay (A+C Expand-to-Read)', () => {
  test('renders Centered Spotlight with full HTML, connected leaf chips, Prev/Next, and keyboard navigation', () => {
    const onSelectSection = vi.fn();
    const onClose = vi.fn();
    const onOpenInPage = vi.fn();
    const onOpenLeaf = vi.fn();
    const onPresentationChange = vi.fn();

    render(
      <MindMapReaderOverlay
        map={mockMap}
        activeSectionId="section:overview"
        presentation="spotlight"
        splitPercent={45}
        isMobile={false}
        language="en"
        onPresentationChange={onPresentationChange}
        onSplitPercentChange={vi.fn()}
        onSelectSection={onSelectSection}
        onClose={onClose}
        onOpenInPage={onOpenInPage}
        onOpenLeaf={onOpenLeaf}
      />,
    );

    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(dialog).toHaveTextContent('Overview body with API and Other and Jump.');
    const table = dialog.querySelector('table.mdn-table') as HTMLTableElement;
    expect(table).toBeTruthy();

    const scroll = dialog.querySelector('.mindmap-reader__scroll') as HTMLElement;
    const thead = table.querySelector('thead') as HTMLElement;
    scroll.getBoundingClientRect = () => ({ top: 100, height: 400 } as DOMRect);
    table.getBoundingClientRect = () => ({ top: -50, height: 400 } as DOMRect);
    thead.getBoundingClientRect = () => ({ top: -50, height: 30 } as DOMRect);
    fireEvent.scroll(scroll);
    expect(scroll.dataset.mdnJsStickyHeaders).toBe('true');
    expect(thead.style.transform).toBe('translateY(150px)');

    // Prev is disabled on first section, Next advances
    expect(screen.getByRole('button', { name: 'Prev Section' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Next Section' }));
    expect(onSelectSection).toHaveBeenCalledWith('section:details');

    // Keyboard ArrowRight / Escape
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(onSelectSection).toHaveBeenCalledWith('section:details');

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);

    // Open in Page View
    fireEvent.click(screen.getByRole('button', { name: /Open in Page View/i }));
    expect(onOpenInPage).toHaveBeenCalledWith('overview');

    // Connected leaf chip
    fireEvent.click(screen.getByRole('button', { name: /API Reference/i }));
    expect(onOpenLeaf).toHaveBeenCalledWith('/ws/docs/api.md');

    // Clicking a standalone relative link not in leaves falls back to onOpenLeaf(href)
    fireEvent.click(screen.getByRole('link', { name: 'Other' }));
    expect(onOpenLeaf).toHaveBeenCalledWith('./other.md');

    // Keyboard ArrowRight inside an input is ignored
    const input = document.createElement('input');
    document.body.appendChild(input);
    const selectCallsBefore = onSelectSection.mock.calls.length;
    fireEvent.keyDown(input, { key: 'ArrowRight' });
    expect(onSelectSection.mock.calls.length).toBe(selectCallsBefore);
    input.remove();

    // Toggle Dock to Side
    fireEvent.click(screen.getByRole('button', { name: 'Dock to Side' }));
    expect(onPresentationChange).toHaveBeenCalledWith('split');

    // Clicking spotlight backdrop closes
    const backdrop = dialog.parentElement as HTMLElement;
    fireEvent.click(backdrop);
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  test('handles internal links, anchor jumps, media clicks, and split divider keyboard/measured-parent controls', () => {
    const onOpenLeaf = vi.fn();
    const onImageClick = vi.fn();
    const onEnvNavigate = vi.fn();
    const onSplitPercentChange = vi.fn();
    const onSelectSection = vi.fn();
    const docEnv = {
      state: { theme: 'light', settings: { language: 'en' } },
      bridge: {},
      navigate: onEnvNavigate,
      onImageClick,
      refresh: vi.fn(),
    } as unknown as DocumentEnvironment;

    const { container } = render(
      <DocumentEnvironmentContext.Provider value={docEnv}>
        <MindMapReaderOverlay
          map={mockMap}
          activeSectionId="section:overview"
          presentation="split"
          splitPercent={45}
          isMobile={false}
          theme="dark"
          onPresentationChange={vi.fn()}
          onSplitPercentChange={onSplitPercentChange}
          onSelectSection={onSelectSection}
          onClose={vi.fn()}
          onOpenInPage={vi.fn()}
          onOpenLeaf={onOpenLeaf}
        />
      </DocumentEnvironmentContext.Provider>,
    );

    fireEvent.click(screen.getByRole('link', { name: 'API' }));
    expect(onOpenLeaf).toHaveBeenCalledWith('/ws/docs/api.md');

    fireEvent.click(screen.getByRole('link', { name: 'Other' }));
    expect(onEnvNavigate).toHaveBeenCalledWith('./other.md');

    fireEvent.click(screen.getByRole('link', { name: 'Jump' }));
    fireEvent.click(screen.getByAltText('Diagram'));
    expect(onImageClick).toHaveBeenCalled();

    const resizer = screen.getByRole('separator', { name: 'Resize map and reader panes' });
    fireEvent.keyDown(resizer, { key: 'ArrowLeft' });
    expect(onSplitPercentChange).toHaveBeenCalledWith(47);
    fireEvent.keyDown(resizer, { key: 'ArrowRight' });
    expect(onSplitPercentChange).toHaveBeenCalledWith(43);
    fireEvent.keyDown(resizer, { key: 'Tab' });
    expect(onSelectSection).not.toHaveBeenCalled();

    // Measured parent container width during resizer drag
    vi.spyOn(container, 'getBoundingClientRect').mockReturnValue({
      left: 0, top: 0, width: 1000, height: 600, right: 1000, bottom: 600, x: 0, y: 0, toJSON: () => ({}),
    });
    fireEvent.pointerDown(resizer, { clientX: 550 });
    fireEvent.pointerMove(document, { clientX: 500 });
    fireEvent.pointerUp(document);
    expect(onSplitPercentChange).toHaveBeenCalledWith(50);
  });

  test('renders Split Pane with draggable resizer clamped to 32-68% and Center Spotlight toggle', () => {
    const onPresentationChange = vi.fn();
    const onSplitPercentChange = vi.fn();
    const onSelectSection = vi.fn();

    render(
      <MindMapReaderOverlay
        map={mockMap}
        activeSectionId="section:details"
        presentation="split"
        splitPercent={45}
        isMobile={false}
        language="en"
        onPresentationChange={onPresentationChange}
        onSplitPercentChange={onSplitPercentChange}
        onSelectSection={onSelectSection}
        onClose={vi.fn()}
        onOpenInPage={vi.fn()}
        onOpenLeaf={vi.fn()}
      />,
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Section reader' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Prev Section' }));
    expect(onSelectSection).toHaveBeenCalledWith('section:overview');
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(onSelectSection).toHaveBeenCalledWith('section:overview');

    fireEvent.click(screen.getByRole('button', { name: 'Center Spotlight' }));
    expect(onPresentationChange).toHaveBeenCalledWith('spotlight');

    const resizer = screen.getByRole('separator', { name: 'Resize map and reader panes' });
    vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(1000);
    Object.defineProperty(window, 'innerWidth', { value: 1000, configurable: true });
    fireEvent.pointerDown(resizer, { clientX: 550 });
    fireEvent.pointerMove(document, { clientX: 900 });
    fireEvent.pointerUp(document);
    // Reader is on the right: width = 1000 - 900 = 100px -> 10% -> clamped to 32%
    expect(onSplitPercentChange).toHaveBeenCalledWith(32);

    fireEvent.pointerDown(resizer, { clientX: 550 });
    fireEvent.pointerMove(document, { clientX: 100 });
    fireEvent.pointerUp(document);
    // Reader width = 1000 - 100 = 900px -> 90% -> clamped to 68%
    expect(onSplitPercentChange).toHaveBeenCalledWith(68);
  });

  test('returns null when activeSectionId is null and handles mobile split presentation', () => {
    const { container, rerender } = render(
      <MindMapReaderOverlay
        map={mockMap}
        activeSectionId={null}
        presentation="spotlight"
        splitPercent={45}
        isMobile={false}
        onPresentationChange={vi.fn()}
        onSplitPercentChange={vi.fn()}
        onSelectSection={vi.fn()}
        onClose={vi.fn()}
        onOpenInPage={vi.fn()}
        onOpenLeaf={vi.fn()}
      />,
    );
    expect(container.firstChild).toBeNull();

    rerender(
      <MindMapReaderOverlay
        map={mockMap}
        activeSectionId="section:overview"
        presentation="split"
        splitPercent={45}
        isMobile={true}
        onPresentationChange={vi.fn()}
        onSplitPercentChange={vi.fn()}
        onSelectSection={vi.fn()}
        onClose={vi.fn()}
        onOpenInPage={vi.fn()}
        onOpenLeaf={vi.fn()}
      />,
    );
    const region = screen.getByRole('region', { name: 'Section reader' });
    expect(region.className).toContain('is-mobile');
  });
});
