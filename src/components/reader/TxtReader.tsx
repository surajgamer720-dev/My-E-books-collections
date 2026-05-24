import { useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { useSettingsStore } from '../../store/settingsStore';
import { useLibraryStore } from '../../store/libraryStore';
import { useReaderStore } from '../../store/readerStore';
import { dbGet } from '../../utils/storage';
import type { ReaderTheme } from '../../types/settings';
import { FloatingAnnotationToolbar } from './FloatingAnnotationToolbar';
import { AnnotationHoverCard } from './AnnotationHoverCard';
import type { Annotation, HighlightColor } from '../../types/annotation';

const THEME_STYLES: Record<ReaderTheme, { bg: string; text: string; scrollbar: string }> = {
  light: { bg: '#ffffff', text: '#1a1a1a', scrollbar: '#d1d5db' },
  dark: { bg: '#1a1a2e', text: '#e2e8f0', scrollbar: '#374151' },
  sepia: { bg: '#faf4e6', text: '#3d2b1f', scrollbar: '#d4b896' },
  contrast: { bg: '#000000', text: '#ffffff', scrollbar: '#333333' },
};

const FONT_MAP: Record<string, string> = {
  serif: 'serif',
  'sans-serif': 'sans-serif',
  monospace: 'monospace',
  georgia: 'Georgia, serif',
  palatino: 'Palatino Linotype, Book Antiqua, Palatino, serif',
};

const HIGHLIGHT_BG: Record<HighlightColor, string> = {
  yellow: 'rgba(251, 191, 36, 0.42)',
  green: 'rgba(34, 197, 94, 0.34)',
  blue: 'rgba(59, 130, 246, 0.32)',
  pink: 'rgba(236, 72, 153, 0.32)',
  purple: 'rgba(139, 92, 246, 0.32)',
};

interface TextSelectionRange {
  start: number;
  end: number;
}

function makeTxtLocation(range: TextSelectionRange, scrollTop: number) {
  return JSON.stringify({ format: 'txt', start: range.start, end: range.end, scrollTop });
}

function parseTxtLocation(location: string): TextSelectionRange | null {
  try {
    const parsed = JSON.parse(location);
    if (parsed?.format === 'txt' && Number.isFinite(parsed.start) && Number.isFinite(parsed.end)) {
      return { start: parsed.start, end: parsed.end };
    }
  } catch {
    return null;
  }
  return null;
}

interface TxtReaderProps {
  bookId: string;
}

export function TxtReader({ bookId }: TxtReaderProps) {
  const [content, setContent] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const { settings } = useSettingsStore();
  const { setLoading, setLocation, addAnnotation, deleteAnnotation, openBookId, annotations } = useReaderStore();
  const { saveProgress, getProgress, updateBook } = useLibraryStore();
  const containerRef = useRef<HTMLDivElement>(null);
  const { reader } = settings;
  const theme = THEME_STYLES[reader.theme];

  const [toolbarOpen, setToolbarOpen] = useState(false);
  const [mode, setMode] = useState<'highlight' | 'note'>('highlight');
  const [selectedText, setSelectedText] = useState('');
  const [selectedRange, setSelectedRange] = useState<TextSelectionRange | null>(null);
  const [selectedColor, setSelectedColor] = useState<HighlightColor>('yellow');
  const [noteValue, setNoteValue] = useState('');
  const [toolbarXY, setToolbarXY] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [hoveredAnnotation, setHoveredAnnotation] = useState<{ annotation: Annotation; x: number; y: number } | null>(null);
  const lastScrollTopRef = useRef(0);
  const contentRef = useRef<HTMLDivElement>(null);
  const hoverHideTimer = useRef<number | null>(null);

  const bookIdToUse = useMemo(() => openBookId ?? bookId, [openBookId, bookId]);

  useEffect(() => {
    let isMounted = true;
    const load = async () => {
      try {
        setLoading(true);
        const record = await dbGet<{ id: string; buffer: ArrayBuffer }>('bookFiles', bookId);
        if (!record) throw new Error('File not found');
        const text = new TextDecoder().decode(record.buffer);
        if (isMounted) {
          setContent(text);
          setLoading(false);

          // Restore scroll position
          const savedProgress = getProgress(bookId);
          if (savedProgress?.currentLocation) {
            requestAnimationFrame(() => {
              if (containerRef.current) {
                const v = parseFloat(savedProgress.currentLocation) || 0;
                containerRef.current.scrollTop = v;
                lastScrollTopRef.current = v;
              }
            });
          }
        }
      } catch (e: any) {
        if (isMounted) {
          setError(e.message);
          setLoading(false);
        }
      }
    };
    load();
    return () => { isMounted = false; };
  }, [bookId]);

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

  const handleScroll = () => {
    if (!containerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = containerRef.current;
    lastScrollTopRef.current = scrollTop;

    const percentage = scrollTop / (scrollHeight - clientHeight);
    setLocation(String(scrollTop), '', percentage);

    if (settings.autoSaveProgress) {
      saveProgress({
        bookId,
        currentLocation: String(scrollTop),
        chapter: '',
        percentage,
        updatedAt: new Date().toISOString(),
      });
      updateBook(bookId, { lastRead: new Date().toISOString() });
    }
  };

  const updateToolbarFromSelection = () => {
    try {
      const root = contentRef.current;
      if (!root) return;

      const selection = window.getSelection();
      if (!selection || selection.rangeCount === 0) return;

      const text = selection.toString().trim();
      if (!text) {
        hideToolbar();
        return;
      }

      const range = selection.getRangeAt(0);
      const common = range.commonAncestorContainer;
      const commonEl = common instanceof HTMLElement ? common : common.parentElement;
      if (!commonEl) return;

      if (!root.contains(commonEl)) return;

      const rect = range.getBoundingClientRect();
      if (!rect || rect.width === 0 || rect.height === 0) return;

      setSelectedText(text);
      setSelectedRange(getSelectionRange(root, range));
      setMode('highlight');
      setNoteValue('');
      setToolbarXY({
        x: rect.left + rect.width / 2,
        y: rect.top,
      });
      setToolbarOpen(true);
    } catch {
      // No-op: selection parsing should never break reader
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') hideToolbar();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (!toolbarOpen) return;
    const onMouseDown = (e: MouseEvent) => {
      const t = e.target as HTMLElement | null;
      if (!t) return;
      if (t.closest('[data-floating-annotation-toolbar="true"]')) return;
      hideToolbar();
    };
    document.addEventListener('mousedown', onMouseDown);
    return () => document.removeEventListener('mousedown', onMouseDown);
  }, [toolbarOpen]);

  const handleHighlight = async () => {
    const bid = bookIdToUse;
    if (!bid || !selectedRange) return;
    const loc = String(lastScrollTopRef.current ?? 0);

    await addAnnotation({
      bookId: bid,
      type: 'highlight',
      location: makeTxtLocation(selectedRange, Number(loc)),
      chapter: '',
      highlightedText: selectedText,
      noteContent: '',
      color: selectedColor,
    });

    hideToolbar();
    setSelectedText('');
    setSelectedRange(null);
    setNoteValue('');
    window.getSelection()?.removeAllRanges();
  };

  const handleAddNote = () => {
    setMode('note');
    // toolbar remains open; user can type note
  };

  const handleSaveNote = async () => {
    const bid = bookIdToUse;
    if (!bid || !selectedRange) return;
    const loc = String(lastScrollTopRef.current ?? 0);

    if (!noteValue.trim()) return;

    await addAnnotation({
      bookId: bid,
      type: 'note',
      location: makeTxtLocation(selectedRange, Number(loc)),
      chapter: '',
      highlightedText: selectedText,
      noteContent: noteValue.trim(),
      color: selectedColor,
    });

    hideToolbar();
    setSelectedText('');
    setSelectedRange(null);
    setNoteValue('');
    window.getSelection()?.removeAllRanges();
  };

  const paragraphs = useMemo(() => content.split(/\n\s*\n/), [content]);
  const paragraphStarts = useMemo(() => {
    let cursor = 0;
    return paragraphs.map((para) => {
      const start = cursor;
      cursor += para.length;
      return start;
    });
  }, [paragraphs]);

  if (error) {
    return (
      <div className="flex-1 flex items-center justify-center" style={{ backgroundColor: theme.bg }}>
        <p style={{ color: theme.text }} className="opacity-60">Error: {error}</p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="flex-1 overflow-y-auto relative"
      style={{ backgroundColor: theme.bg }}
      onScroll={handleScroll}
      onMouseUp={updateToolbarFromSelection}
      onKeyUp={updateToolbarFromSelection}
    >
      <FloatingAnnotationToolbar
        theme={reader.theme}
        x={toolbarXY.x}
        y={toolbarXY.y}
        open={toolbarOpen}
        selectedText={selectedText}
        mode={mode}
        selectedColor={selectedColor}
        onChangeColor={(c) => setSelectedColor(c)}
        onHighlight={handleHighlight}
        onAddNote={handleAddNote}
        onSaveNote={handleSaveNote}
        onClose={hideToolbar}
        noteValue={noteValue}
        setNoteValue={setNoteValue}
      />

      {hoveredAnnotation && (
        <AnnotationHoverCard
          annotation={hoveredAnnotation.annotation}
          theme={reader.theme}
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

      <div
        ref={contentRef}
        style={{
          position: 'relative',
          maxWidth: '65ch',
          margin: `0 auto`,
          padding: `3rem ${reader.marginH}%`,
          color: theme.text,
          fontFamily: FONT_MAP[reader.fontFamily],
          fontSize: `${reader.fontSize}px`,
          lineHeight: reader.lineHeight,
          letterSpacing: `${reader.letterSpacing}px`,
        }}
      >
        {paragraphs.map((para, i) => (
          <p key={i} className="mb-4" style={{ textAlign: 'justify' }}>
            <AnnotatedText
              text={para}
              paragraphStart={paragraphStarts[i]}
              annotations={annotations}
              onAnnotationEnter={showAnnotationCard}
              onAnnotationLeave={scheduleAnnotationHide}
            />
          </p>
        ))}
      </div>
    </div>
  );
}

function getSelectionRange(root: HTMLElement, range: Range): TextSelectionRange | null {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let offset = 0;
  let start: number | null = null;
  let end: number | null = null;

  while (walker.nextNode()) {
    const node = walker.currentNode;
    const length = node.textContent?.length ?? 0;

    if (node === range.startContainer) start = offset + range.startOffset;
    if (node === range.endContainer) end = offset + range.endOffset;

    offset += length;
  }

  if (start === null || end === null) return null;
  return { start: Math.min(start, end), end: Math.max(start, end) };
}

function AnnotatedText({
  text,
  paragraphStart,
  annotations,
  onAnnotationEnter,
  onAnnotationLeave,
}: {
  text: string;
  paragraphStart: number;
  annotations: Annotation[];
  onAnnotationEnter: (annotation: Annotation, rect: DOMRect) => void;
  onAnnotationLeave: () => void;
}) {
  const paragraphEnd = paragraphStart + text.length;
  const ranges = annotations
    .map((annotation) => ({ annotation, range: parseTxtLocation(annotation.location) }))
    .filter((item): item is { annotation: Annotation; range: TextSelectionRange } => Boolean(item.range))
    .filter(({ annotation, range }) => (
      (annotation.type === 'highlight' || annotation.type === 'note') &&
      range.start < paragraphEnd &&
      range.end > paragraphStart
    ))
    .sort((a, b) => a.range.start - b.range.start);

  if (!ranges.length) return <>{text}</>;

  const parts: ReactNode[] = [];
  let cursor = 0;

  ranges.forEach(({ annotation, range }) => {
    const start = Math.max(0, range.start - paragraphStart);
    const end = Math.min(text.length, range.end - paragraphStart);
    if (start < cursor || end <= start) return;

    if (start > cursor) parts.push(text.slice(cursor, start));

    parts.push(
      <mark
        key={annotation.id}
        className="reader-annotation-mark"
        title={annotation.noteContent || annotation.highlightedText}
        style={{ backgroundColor: HIGHLIGHT_BG[annotation.color] }}
        data-note={annotation.type === 'note' ? 'true' : undefined}
        onMouseEnter={(event) => onAnnotationEnter(annotation, event.currentTarget.getBoundingClientRect())}
        onMouseLeave={onAnnotationLeave}
      >
        {text.slice(start, end)}
      </mark>
    );
    cursor = end;
  });

  if (cursor < text.length) parts.push(text.slice(cursor));
  return <>{parts}</>;
}
