import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import type { MdFile } from '../../../ui/src/types';
import { MindMapModeSwitch } from '../../../ui/src/components/MindMap/MindMapModeSwitch';
import { DocumentMindMapView } from '../../../ui/src/components/MindMap/DocumentMindMapView';

function makeFile(relativePath: string, title: string): MdFile {
  const parts = relativePath.split('/');
  const fileName = parts.at(-1) ?? relativePath;
  return {
    fsPath: `/ws/${relativePath}`,
    relativePath,
    parts,
    fileName,
    title,
    extension: '.md',
    documentKind: 'markdown',
  };
}

const sampleMarkdown = `---
title: Spatial Board Guide
tags: [mindmap, spatial]
---

# Spatial Board Guide

Overview summary for the spatial board.

## Architecture

Details with [API Spec](./api.md) and a table.

### Endpoints

| Key | Value |
| --- | --- |
| mode | graph |

## Interactions

Supports drag, pan, and zoom.
`;

const fileList: MdFile[] = [
  makeFile('docs/guide.md', 'Spatial Board Guide'),
  makeFile('docs/api.md', 'API Spec'),
  makeFile('other/spatial-notes.md', 'Spatial Notes'),
  makeFile('docs/changelog.md', 'Changelog'),
];

describe('MindMapModeSwitch', () => {
  test('switches cleanly between Page View and Graph Cards', () => {
    const onChange = vi.fn();
    const { rerender } = render(<MindMapModeSwitch mode="page" language="en" onChange={onChange} />);

    const pageBtn = screen.getByRole('button', { name: 'Page View' });
    const graphBtn = screen.getByRole('button', { name: 'Graph Cards' });
    expect(pageBtn).toHaveAttribute('aria-pressed', 'true');
    expect(graphBtn).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(graphBtn);
    expect(onChange).toHaveBeenCalledWith('graph');
    fireEvent.click(pageBtn);
    expect(onChange).toHaveBeenCalledWith('page');

    rerender(<MindMapModeSwitch mode="graph" disabled language="en" onChange={onChange} />);
    expect(screen.getByRole('button', { name: 'Graph Cards' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Page View' })).toBeDisabled();
  });
});

describe('DocumentMindMapView Spatial Board', () => {
  test('renders root, section, and leaf cards with SVG edges and filters', () => {
    const onOpenLeafFile = vi.fn();
    const onOpenSectionInPage = vi.fn();

    render(
      <DocumentMindMapView
        filePath="/ws/docs/guide.md"
        relativePath="docs/guide.md"
        markdownSource={sampleMarkdown}
        renderedHtml=""
        toc={[]}
        fileList={fileList}
        language="en"
        onOpenSectionInPage={onOpenSectionInPage}
        onOpenLeafFile={onOpenLeafFile}
      />,
    );

    expect(screen.getByText('Spatial Board Guide')).toBeInTheDocument();
    expect(screen.getByText('Architecture')).toBeInTheDocument();
    expect(screen.getByText('Interactions')).toBeInTheDocument();
    expect(screen.getByText('API Spec')).toBeInTheDocument();
    expect(screen.getByText('Spatial Notes')).toBeInTheDocument();
    expect(screen.getByText('Changelog')).toBeInTheDocument();
    expect(document.querySelectorAll('.mindmap-edge').length).toBeGreaterThanOrEqual(4);

    // Filter out Siblings & Related
    fireEvent.click(screen.getByRole('button', { name: /Siblings/i }));
    expect(screen.queryByText('Changelog')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Related/i }));
    expect(screen.queryByText('Spatial Notes')).not.toBeInTheDocument();

    // Restore Siblings
    fireEvent.click(screen.getByRole('button', { name: /Siblings/i }));
    expect(screen.getByText('Changelog')).toBeInTheDocument();
  });

  test('switches Mind Map / Radial / Frames layouts, drags card, and resets layout', () => {
    const onGraphStateChange = vi.fn();
    render(
      <DocumentMindMapView
        filePath="/ws/docs/guide.md"
        relativePath="docs/guide.md"
        markdownSource={sampleMarkdown}
        renderedHtml=""
        toc={[]}
        fileList={fileList}
        language="en"
        onOpenSectionInPage={vi.fn()}
        onOpenLeafFile={vi.fn()}
        onGraphStateChange={onGraphStateChange}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Frames' }));
    expect(document.querySelectorAll('.mindmap-frame').length).toBe(3);

    fireEvent.click(screen.getByRole('button', { name: 'Radial' }));
    expect(document.querySelectorAll('.mindmap-frame').length).toBe(0);

    const archCard = screen.getByText('Architecture').closest('.mindmap-card') as HTMLElement;
    const beforeX = archCard.style.getPropertyValue('--mm-x');
    // Non-primary mouse button and micro-move should not drag
    fireEvent.pointerDown(archCard, { button: 2, clientX: 100, clientY: 100 });
    fireEvent.pointerDown(archCard, { button: 0, clientX: 100, clientY: 100 });
    fireEvent.pointerMove(document, { clientX: 101, clientY: 101 });
    fireEvent.pointerMove(document, { clientX: 180, clientY: 140 });
    fireEvent.pointerUp(document, { clientX: 180, clientY: 140 });
    const afterX = archCard.style.getPropertyValue('--mm-x');
    expect(afterX).not.toBe(beforeX);
    // Synthetic click immediately following drag is suppressed
    fireEvent.click(archCard);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Reset Layout' }));
    expect(archCard.style.getPropertyValue('--mm-x')).toBe(beforeX);
    expect(onGraphStateChange).toHaveBeenCalled();
  });

  test('zooms via HUD, pans via Minimap & canvas, opens reader and leaf navigation with snapshot', () => {
    const onOpenLeafFile = vi.fn();
    render(
      <DocumentMindMapView
        filePath="/ws/docs/guide.md"
        relativePath="docs/guide.md"
        markdownSource={sampleMarkdown}
        renderedHtml=""
        toc={[]}
        fileList={fileList}
        language="en"
        onOpenSectionInPage={vi.fn()}
        onOpenLeafFile={onOpenLeafFile}
      />,
    );

    const zoomPlus = screen.getByRole('button', { name: 'Zoom in' });
    const zoomMinus = screen.getByRole('button', { name: 'Zoom out' });
    const readoutBefore = screen.getByTestId('mindmap-zoom-readout').textContent;
    fireEvent.click(zoomPlus);
    expect(screen.getByTestId('mindmap-zoom-readout').textContent).not.toBe(readoutBefore);
    fireEvent.click(zoomMinus);

    const canvas = screen.getByRole('region', { name: 'Document mind map board' });
    fireEvent.wheel(canvas, { deltaY: -120 });
    fireEvent.wheel(canvas, { deltaY: 120 });
    fireEvent.pointerDown(canvas, { button: 0, clientX: 200, clientY: 200 });
    fireEvent.pointerMove(document, { clientX: 240, clientY: 225 });
    fireEvent.pointerUp(document);

    // Two-finger pinch-to-zoom scales camera zoom within [0.25, 2.2]
    const zoomBeforePinch = parseInt(screen.getByTestId('mindmap-zoom-readout').textContent || '100', 10);
    fireEvent.pointerDown(canvas, { button: 0, pointerId: 10, clientX: 100, clientY: 100 });
    fireEvent.pointerDown(canvas, { button: 0, pointerId: 11, clientX: 200, clientY: 100 });
    fireEvent.pointerMove(document, { pointerId: 11, clientX: 280, clientY: 100 });
    const zoomAfterPinch = parseInt(screen.getByTestId('mindmap-zoom-readout').textContent || '100', 10);
    expect(zoomAfterPinch).toBeGreaterThan(zoomBeforePinch);
    fireEvent.pointerUp(document, { pointerId: 10 });
    fireEvent.pointerUp(document, { pointerId: 11 });

    fireEvent.click(screen.getByRole('button', { name: 'Fit view' }));
    const minimap = screen.getByRole('button', { name: 'Minimap' });
    fireEvent.click(minimap, { clientX: 120, clientY: 60 });
    vi.spyOn(minimap, 'getBoundingClientRect').mockReturnValue({
      left: 10, top: 10, width: 168, height: 108, right: 178, bottom: 118, x: 10, y: 10, toJSON: () => ({}),
    });
    fireEvent.click(minimap, { clientX: 90, clientY: 55 });

    // Non-primary pointer on canvas & click on root card are harmless no-ops
    fireEvent.pointerDown(canvas, { button: 2, clientX: 50, clientY: 50 });
    fireEvent.pointerDown(minimap, { button: 0, clientX: 50, clientY: 50 });
    fireEvent.click(screen.getByText('Spatial Board Guide').closest('.mindmap-card') as HTMLElement);

    // Clicking card directly opens Expand-to-Read Spotlight
    const archCard = screen.getByText('Architecture').closest('.mindmap-card') as HTMLElement;
    fireEvent.click(archCard);
    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(dialog).toHaveTextContent('Endpoints');
    // Clicking connected leaf chip inside reader triggers onOpenLeafFile with snapshot
    fireEvent.click(screen.getByRole('button', { name: /Linked\s*API Spec/i }));
    expect(onOpenLeafFile).toHaveBeenCalledWith(
      '/ws/docs/api.md',
      false,
      expect.objectContaining({ selectedSectionId: 'section:architecture' }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Close reader' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // Also open via Expand to Read button & navigate via card body click on leaf
    const expandButtons = screen.getAllByRole('button', { name: 'Expand to Read' });
    fireEvent.click(expandButtons[0]);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Close reader' }));

    const leafCard = screen.getByText('Changelog').closest('.mindmap-card') as HTMLElement;
    fireEvent.click(leafCard);
    expect(onOpenLeafFile).toHaveBeenCalledWith(
      '/ws/docs/changelog.md',
      false,
      expect.objectContaining({ layoutPreset: 'mindmap' }),
    );

    // Open leaf via Read Page and Pivot Graph
    const readBtns = screen.getAllByRole('button', { name: 'Read Page' });
    fireEvent.click(readBtns[0]);
    expect(onOpenLeafFile).toHaveBeenCalledWith(
      '/ws/docs/api.md',
      false,
      expect.objectContaining({ layoutPreset: 'mindmap', camera: expect.any(Object) }),
    );

    const pivotBtns = screen.getAllByRole('button', { name: 'Pivot Graph' });
    fireEvent.click(pivotBtns[0]);
    expect(onOpenLeafFile).toHaveBeenCalledWith(
      '/ws/docs/api.md',
      true,
      expect.objectContaining({ layoutPreset: 'mindmap' }),
    );
  });

  test('renders empty document state, ResizeObserver updates, and split presentation from initialGraphState', () => {
    const disconnect = vi.fn();
    class FakeResizeObserver {
      private readonly cb: ResizeObserverCallback;
      constructor(cb: ResizeObserverCallback) { this.cb = cb; }
      observe(target: Element) {
        vi.spyOn(target, 'getBoundingClientRect').mockReturnValue({
          left: 0, top: 0, width: 880, height: 540, right: 880, bottom: 540, x: 0, y: 0, toJSON: () => ({}),
        });
        this.cb([], this as unknown as ResizeObserver);
      }
      unobserve() {}
      disconnect = disconnect;
    }
    vi.stubGlobal('ResizeObserver', FakeResizeObserver);

    const onOpenSectionInPage = vi.fn();
    const { unmount } = render(
      <DocumentMindMapView
        filePath="/ws/docs/empty.md"
        relativePath="docs/empty.md"
        markdownSource=""
        renderedHtml=""
        toc={[]}
        fileList={[]}
        initialGraphState={{
          camera: { x: 0, y: 0, zoom: 1 },
          layoutPreset: 'mindmap',
          selectedSectionId: null,
          readerPresentation: 'split',
          splitPercent: 48,
        }}
        isMobile={true}
        onOpenSectionInPage={onOpenSectionInPage}
        onOpenLeafFile={vi.fn()}
      />,
    );
    expect(screen.getByText('No sections in this document')).toBeInTheDocument();
    unmount();
    expect(disconnect).toHaveBeenCalled();
  });
});
