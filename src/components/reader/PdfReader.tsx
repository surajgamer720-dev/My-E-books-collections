import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';
import { useReaderStore } from '../../store/readerStore';
import { useLibraryStore } from '../../store/libraryStore';
import { useSettingsStore } from '../../store/settingsStore';
import { dbGet } from '../../utils/storage';
import { FloatingAnnotationToolbar } from './FloatingAnnotationToolbar';
import { AnnotationHoverCard } from './AnnotationHoverCard';
import type { Annotation, HighlightColor } from '../../types/annotation';

interface PdfReaderProps {
  bookId: string;
}

interface PdfHighlightRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface PdfAnnotationLocation {
  format: 'pdf';
  page: number;
  rects: PdfHighlightRect[];
  scale: number;
}

const HIGHLIGHT_BG: Record<HighlightColor, string> = {
  yellow: 'rgba(251, 191, 36, 0.38)',
  green: 'rgba(34, 197, 94, 0.30)',
  blue: 'rgba(59, 130, 246, 0.30)',
  pink: 'rgba(236, 72, 153, 0.30)',
  purple: 'rgba(139, 92, 246, 0.30)',
};

function parsePdfLocation(location: string): PdfAnnotationLocation | null {
  try {
    const parsed = JSON.parse(location);
    if (parsed?.format === 'pdf' && Number.isFinite(parsed.page) && Array.isArray(parsed.rects)) {
      return parsed;
    }
  } catch {
    return null;
  }
  return null;
}

export function PdfReader({ bookId }: PdfReaderProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pageLayerRef = useRef<HTMLDivElement>(null);
  const textLayerRef = useRef<HTMLDivElement>(null);
  const [pdfDoc, setPdfDoc] = useState<any>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [scale, setScale] = useState(1.2);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [toolbarOpen, setToolbarOpen] = useState(false);
  const [mode, setMode] = useState<'highlight' | 'note'>('highlight');
  const [selectedText, setSelectedText] = useState('');
  const [selectedRects, setSelectedRects] = useState<PdfHighlightRect[]>([]);
  const [selectedColor, setSelectedColor] = useState<HighlightColor>('yellow');
  const [noteValue, setNoteValue] = useState('');
  const [toolbarXY, setToolbarXY] = useState({ x: 0, y: 0 });
  const [hoveredAnnotation, setHoveredAnnotation] = useState<{ annotation: Annotation; x: number; y: number } | null>(null);
  const { setLoading: setGlobalLoading, setLocation, addAnnotation, deleteAnnotation, annotations } = useReaderStore();
  const { saveProgress, getProgress, updateBook } = useLibraryStore();
  const { settings } = useSettingsStore();
  const hoverHideTimer = useRef<number | null>(null);

  useEffect(() => {
    let isMounted = true;
    const loadPdf = async () => {
      try {
        setGlobalLoading(true);
        setLoading(true);

        const record = await dbGet<{ id: string; buffer: ArrayBuffer }>('bookFiles', bookId);
        if (!record) throw new Error('PDF file not found');

        // Dynamically import pdfjs-dist
        const pdfjsLib = await import('pdfjs-dist');
        pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;

        const loadingTask = pdfjsLib.getDocument({ data: record.buffer });
        const pdf = await loadingTask.promise;

        if (!isMounted) return;

        setPdfDoc(pdf);
        setTotalPages(pdf.numPages);

        // Restore progress
        const saved = getProgress(bookId);
        const startPage = saved?.currentLocation ? parseInt(saved.currentLocation, 10) : 1;
        setCurrentPage(Math.max(1, Math.min(startPage, pdf.numPages)));

        setGlobalLoading(false);
        setLoading(false);
      } catch (e: any) {
        if (isMounted) {
          setError(e.message);
          setGlobalLoading(false);
          setLoading(false);
        }
      }
    };
    loadPdf();
    return () => { isMounted = false; };
  }, [bookId]);

  useEffect(() => {
    if (!pdfDoc || !canvasRef.current || !pageLayerRef.current || !textLayerRef.current) return;

    let renderTask: any;
    let textLayer: any;
    const render = async () => {
      try {
        const page = await pdfDoc.getPage(currentPage);
        const viewport = page.getViewport({ scale });
        const canvas = canvasRef.current!;
        const ctx = canvas.getContext('2d')!;
        const pageLayer = pageLayerRef.current!;
        const textLayerDiv = textLayerRef.current!;

        canvas.width = viewport.width;
        canvas.height = viewport.height;
        pageLayer.style.width = `${viewport.width}px`;
        pageLayer.style.height = `${viewport.height}px`;
        textLayerDiv.innerHTML = '';
        textLayerDiv.style.width = `${viewport.width}px`;
        textLayerDiv.style.height = `${viewport.height}px`;
        textLayerDiv.style.setProperty('--scale-factor', String(viewport.scale));

        renderTask = page.render({ canvasContext: ctx, viewport });
        await renderTask.promise;

        const pdfjsLib = await import('pdfjs-dist');
        const textContent = await page.getTextContent();
        textLayer = new pdfjsLib.TextLayer({
          textContentSource: textContent,
          container: textLayerDiv,
          viewport,
        });
        await textLayer.render();

        // Update progress
        const percentage = currentPage / totalPages;
        setLocation(String(currentPage), `Page ${currentPage}`, percentage);
        saveProgress({
          bookId,
          currentLocation: String(currentPage),
          chapter: `Page ${currentPage}`,
          percentage,
          updatedAt: new Date().toISOString(),
        });
        updateBook(bookId, { lastRead: new Date().toISOString() });
      } catch (e) {
        if ((e as any)?.name !== 'RenderingCancelledException') {
          console.error(e);
        }
      }
    };

    render();
    return () => {
      if (renderTask) renderTask.cancel();
      if (textLayer) textLayer.cancel();
    };
  }, [pdfDoc, currentPage, scale]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight' || e.key === ' ') goNext();
    if (e.key === 'ArrowLeft') goPrev();
  };

  const goNext = () => setCurrentPage((p) => Math.min(p + 1, totalPages));
  const goPrev = () => setCurrentPage((p) => Math.max(p - 1, 1));
  const goToPage = (page: number) => {
    setCurrentPage(Math.max(1, Math.min(page, totalPages || 1)));
  };

  const hideToolbar = () => setToolbarOpen(false);

  const cancelAnnotationHide = () => {
    if (hoverHideTimer.current) {
      window.clearTimeout(hoverHideTimer.current);
      hoverHideTimer.current = null;
    }
  };

  const showAnnotationCard = (annotation: Annotation, rect: DOMRect) => {
    cancelAnnotationHide();
    setHoveredAnnotation({
      annotation,
      x: rect.left + rect.width / 2,
      y: rect.top,
    });
  };

  const scheduleAnnotationHide = () => {
    cancelAnnotationHide();
    hoverHideTimer.current = window.setTimeout(() => setHoveredAnnotation(null), 180);
  };

  const updateToolbarFromSelection = () => {
    const pageLayer = pageLayerRef.current;
    const selection = window.getSelection();
    if (!pageLayer || !selection || selection.rangeCount === 0) return;

    const text = selection.toString().trim();
    if (!text) {
      hideToolbar();
      return;
    }

    const range = selection.getRangeAt(0);
    const common = range.commonAncestorContainer;
    const commonEl = common instanceof HTMLElement ? common : common.parentElement;
    if (!commonEl || !pageLayer.contains(commonEl)) return;

    const pageRect = pageLayer.getBoundingClientRect();
    const rects = Array.from(range.getClientRects())
      .map((rect) => ({
        left: rect.left - pageRect.left,
        top: rect.top - pageRect.top,
        width: rect.width,
        height: rect.height,
      }))
      .filter((rect) => rect.width > 1 && rect.height > 1);

    if (!rects.length) return;

    const first = range.getBoundingClientRect();
    setSelectedText(text);
    setSelectedRects(rects);
    setMode('highlight');
    setNoteValue('');
    setToolbarXY({ x: first.left + first.width / 2, y: first.top });
    setToolbarOpen(true);
  };

  const savePdfAnnotation = async (type: 'highlight' | 'note') => {
    if (!selectedRects.length) return;
    if (type === 'note' && !noteValue.trim()) return;

    await addAnnotation({
      bookId,
      type,
      location: JSON.stringify({ format: 'pdf', page: currentPage, rects: selectedRects, scale }),
      chapter: `Page ${currentPage}`,
      highlightedText: selectedText,
      noteContent: type === 'note' ? noteValue.trim() : '',
      color: selectedColor,
    });

    hideToolbar();
    setSelectedText('');
    setSelectedRects([]);
    setNoteValue('');
    window.getSelection()?.removeAllRanges();
  };

  const pageAnnotations = annotations
    .map((annotation) => ({ annotation, location: parsePdfLocation(annotation.location) }))
    .filter((item): item is { annotation: Annotation; location: PdfAnnotationLocation } => Boolean(item.location))
    .filter(({ annotation, location }) => (
      (annotation.type === 'highlight' || annotation.type === 'note') &&
      location.page === currentPage
    ));

  if (error) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gray-900">
        <div className="text-center">
          <div className="text-4xl mb-3">⚠️</div>
          <p className="text-red-400 font-semibold">Failed to load PDF</p>
          <p className="text-gray-500 text-sm mt-1">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div
      className="flex-1 flex flex-col min-h-0 bg-gray-800 outline-none"
      tabIndex={0}
      onKeyDown={handleKeyDown}
    >
      {/* PDF Controls */}
      <div className="bg-gray-900 border-b border-gray-700 px-4 py-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            onClick={goPrev}
            disabled={currentPage <= 1}
            className="p-1.5 rounded text-gray-400 hover:text-white hover:bg-gray-700 disabled:opacity-30 transition-colors"
          >
            <ChevronLeft size={18} />
          </button>
          <span className="text-gray-300 text-sm">
            <input
              type="number"
              value={currentPage}
              onChange={(e) => goToPage(parseInt(e.target.value) || 1)}
              className="w-12 bg-gray-700 text-white text-center rounded px-1 py-0.5 text-sm"
            />
            <span className="ml-1 text-gray-500">/ {totalPages}</span>
          </span>
          <button
            onClick={goNext}
            disabled={currentPage >= totalPages}
            className="p-1.5 rounded text-gray-400 hover:text-white hover:bg-gray-700 disabled:opacity-30 transition-colors"
          >
            <ChevronRight size={18} />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setScale((s) => Math.max(0.5, s - 0.2))}
            className="p-1.5 rounded text-gray-400 hover:text-white hover:bg-gray-700 transition-colors"
          >
            <ZoomOut size={16} />
          </button>
          <span className="text-gray-400 text-xs w-12 text-center">{Math.round(scale * 100)}%</span>
          <button
            onClick={() => setScale((s) => Math.min(3, s + 0.2))}
            className="p-1.5 rounded text-gray-400 hover:text-white hover:bg-gray-700 transition-colors"
          >
            <ZoomIn size={16} />
          </button>
          <button
            onClick={() => setScale(1.2)}
            className="p-1.5 rounded text-gray-400 hover:text-white hover:bg-gray-700 transition-colors"
            title="Reset zoom"
          >
            <RotateCcw size={14} />
          </button>
        </div>
      </div>

      {/* Canvas */}
      <div
        className="flex-1 overflow-auto flex items-start justify-center p-6"
        onMouseUp={updateToolbarFromSelection}
        onKeyUp={updateToolbarFromSelection}
      >
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <div ref={pageLayerRef} className="pdf-page-layer shadow-2xl">
            <canvas ref={canvasRef} className="block" />
            <div ref={textLayerRef} className="pdf-text-layer" />
            <div className="pdf-annotation-layer" aria-hidden="true">
              {pageAnnotations.map(({ annotation, location }) =>
                location.rects.map((rect, index) => {
                  const ratio = location.scale ? scale / location.scale : 1;
                  return (
                    <span
                      key={`${annotation.id}-${index}`}
                      className="pdf-highlight-rect"
                      title={annotation.noteContent || annotation.highlightedText}
                      style={{
                        left: rect.left * ratio,
                        top: rect.top * ratio,
                        width: rect.width * ratio,
                        height: rect.height * ratio,
                        backgroundColor: HIGHLIGHT_BG[annotation.color],
                      }}
                      onMouseEnter={(event) => showAnnotationCard(annotation, event.currentTarget.getBoundingClientRect())}
                      onMouseLeave={scheduleAnnotationHide}
                    />
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>

      <FloatingAnnotationToolbar
        theme={settings.reader.theme}
        x={toolbarXY.x}
        y={toolbarXY.y}
        open={toolbarOpen}
        selectedText={selectedText}
        mode={mode}
        selectedColor={selectedColor}
        onChangeColor={setSelectedColor}
        onHighlight={() => savePdfAnnotation('highlight')}
        onAddNote={() => setMode('note')}
        onSaveNote={() => savePdfAnnotation('note')}
        onClose={hideToolbar}
        noteValue={noteValue}
        setNoteValue={setNoteValue}
      />

      {hoveredAnnotation && (
        <AnnotationHoverCard
          annotation={hoveredAnnotation.annotation}
          theme={settings.reader.theme}
          x={hoveredAnnotation.x}
          y={hoveredAnnotation.y}
          onDelete={(id) => {
            deleteAnnotation(id);
            setHoveredAnnotation(null);
          }}
          onMouseEnter={cancelAnnotationHide}
          onMouseLeave={scheduleAnnotationHide}
        />
      )}

      {/* Progress */}
      {totalPages > 0 && (
        <div className="border-t border-gray-700 bg-gray-900 px-4 py-3">
          <div className="flex items-center gap-3">
            <span className="w-16 text-xs font-medium text-gray-300">
              Page {currentPage}
            </span>
            <input
              type="range"
              min={1}
              max={totalPages}
              step={1}
              value={currentPage}
              onChange={(event) => goToPage(Number(event.target.value))}
              className="reader-page-slider flex-1"
              aria-label="PDF page slider"
            />
            <span className="w-16 text-right text-xs text-gray-500">
              {totalPages}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
