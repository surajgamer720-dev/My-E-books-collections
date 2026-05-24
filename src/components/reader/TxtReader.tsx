import { useEffect, useMemo, useRef, useState } from 'react';
import { useSettingsStore } from '../../store/settingsStore';
import { useLibraryStore } from '../../store/libraryStore';
import { useReaderStore } from '../../store/readerStore';
import { dbGet } from '../../utils/storage';
import type { ReaderTheme } from '../../types/settings';
import { FloatingAnnotationToolbar } from './FloatingAnnotationToolbar';
import type { HighlightColor } from '../../types/annotation';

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

interface TxtReaderProps {
  bookId: string;
}

export function TxtReader({ bookId }: TxtReaderProps) {
  const [content, setContent] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const { settings } = useSettingsStore();
  const { setLoading, setLocation, addAnnotation, openBookId } = useReaderStore();
  const { saveProgress, getProgress, updateBook } = useLibraryStore();
  const containerRef = useRef<HTMLDivElement>(null);
  const { reader } = settings;
  const theme = THEME_STYLES[reader.theme];

  const [toolbarOpen, setToolbarOpen] = useState(false);
  const [mode, setMode] = useState<'highlight' | 'note'>('highlight');
  const [selectedText, setSelectedText] = useState('');
  const [selectedColor, setSelectedColor] = useState<HighlightColor>('yellow');
  const [noteValue, setNoteValue] = useState('');
  const [toolbarXY, setToolbarXY] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const lastScrollTopRef = useRef(0);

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
      const root = containerRef.current;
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
      setMode('highlight');
      setNoteValue('');
      setToolbarXY({
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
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
    if (!bid) return;
    const loc = String(lastScrollTopRef.current ?? 0);

    await addAnnotation({
      bookId: bid,
      type: 'highlight',
      location: loc,
      chapter: '',
      highlightedText: selectedText,
      noteContent: '',
      color: selectedColor,
    });

    hideToolbar();
    setSelectedText('');
    setNoteValue('');
  };

  const handleAddNote = () => {
    setMode('note');
    // toolbar remains open; user can type note
  };

  const handleSaveNote = async () => {
    const bid = bookIdToUse;
    if (!bid) return;
    const loc = String(lastScrollTopRef.current ?? 0);

    if (!noteValue.trim()) return;

    await addAnnotation({
      bookId: bid,
      type: 'note',
      location: loc,
      chapter: '',
      highlightedText: '',
      noteContent: noteValue.trim(),
      color: selectedColor,
    });

    hideToolbar();
    setSelectedText('');
    setNoteValue('');
  };

  const paragraphs = content.split(/\n\s*\n/);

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

      <div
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
            {para}
          </p>
        ))}
      </div>
    </div>
  );
}
