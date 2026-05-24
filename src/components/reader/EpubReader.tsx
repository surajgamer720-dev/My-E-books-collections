import { useEffect, useRef, useState, useCallback } from 'react';
import Epub, { Book, Rendition } from 'epubjs';
import { useReaderStore } from '../../store/readerStore';
import { useLibraryStore } from '../../store/libraryStore';
import { useSettingsStore } from '../../store/settingsStore';
import { dbGet } from '../../utils/storage';
import type { ReaderTheme, FontFamily } from '../../types/settings';

interface EpubReaderProps {
  bookId: string;
}

const THEME_STYLES: Record<ReaderTheme, Record<string, string>> = {
  light: { background: '#ffffff', color: '#1a1a1a' },
  dark: { background: '#1a1a2e', color: '#e2e8f0' },
  sepia: { background: '#faf4e6', color: '#3d2b1f' },
  contrast: { background: '#000000', color: '#ffffff' },
};

const FONT_MAP: Record<FontFamily, string> = {
  serif: 'serif',
  'sans-serif': 'sans-serif',
  monospace: 'monospace',
  georgia: 'Georgia, serif',
  palatino: 'Palatino Linotype, Book Antiqua, Palatino, serif',
};

export function EpubReader({ bookId }: EpubReaderProps) {
  const viewerRef = useRef<HTMLDivElement>(null);
  const bookRef = useRef<Book | null>(null);
  const renditionRef = useRef<Rendition | null>(null);

  const { setLocation, setTOC, setLoading } = useReaderStore();
  const { updateBook, saveProgress, getProgress } = useLibraryStore();
  const { settings } = useSettingsStore();
  const { reader } = settings;

  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  const applyTheme = useCallback((rendition: Rendition) => {
    const themeStyles = THEME_STYLES[reader.theme];
    const font = FONT_MAP[reader.fontFamily];

    rendition.themes.override('color', themeStyles.color);
    rendition.themes.override('background', themeStyles.background);
    rendition.themes.override('font-family', font);
    rendition.themes.override('font-size', `${reader.fontSize}px`);
    rendition.themes.override('line-height', `${reader.lineHeight}`);
    rendition.themes.override('letter-spacing', `${reader.letterSpacing}px`);
  }, [reader]);

  useEffect(() => {
    if (!viewerRef.current) return;

    let isMounted = true;

    const init = async () => {
      try {
        setLoading(true);
        setError(null);

        // Load file from IndexedDB
        const fileRecord = await dbGet<{ id: string; buffer: ArrayBuffer }>('bookFiles', bookId);
        if (!fileRecord) throw new Error('Book file not found');

        if (!isMounted) return;

        // Clean up old instance
        if (bookRef.current) {
          bookRef.current.destroy();
          bookRef.current = null;
          renditionRef.current = null;
        }

        // Create epub book
        const epubBook = Epub(fileRecord.buffer.slice(0));
        bookRef.current = epubBook;

        await epubBook.ready;
        if (!isMounted) return;

        // Create rendition
        const rendition = epubBook.renderTo(viewerRef.current!, {
          width: '100%',
          height: '100%',
          flow: reader.flowMode === 'paginated' ? 'paginated' : 'scrolled',
          spread: 'none',
        });
        renditionRef.current = rendition;

        applyTheme(rendition);

        // Restore progress or start from beginning
        const savedProgress = getProgress(bookId);
        if (savedProgress?.currentLocation) {
          await rendition.display(savedProgress.currentLocation);
        } else {
          await rendition.display();
        }

        if (!isMounted) return;

        // Load TOC
        const navItems = await epubBook.loaded.navigation;
        const buildTOC = (items: typeof navItems.toc, depth = 0): any[] =>
          items.map((item) => ({
            label: item.label.trim(),
            href: item.href,
            depth,
            subitems: item.subitems?.length ? buildTOC(item.subitems, depth + 1) : undefined,
          }));
        setTOC(buildTOC(navItems.toc));

        // Location tracking
        rendition.on('locationChanged', async (location: any) => {
          if (!isMounted) return;
          const cfi = location?.start?.cfi ?? '';
          const chapter = location?.start?.href ?? '';

          // Calculate percentage
          let percentage = 0;
          try {
            const locs = epubBook.locations;
            if (locs && cfi) {
              if (!locs.length()) {
                await epubBook.locations.generate(1024);
              }
              percentage = locs.percentageFromCfi(cfi) ?? 0;
            }
          } catch {}

          setLocation(cfi, chapter, percentage);

          // Auto-save progress
          if (settings.autoSaveProgress) {
            await saveProgress({
              bookId,
              currentLocation: cfi,
              chapter,
              percentage,
              updatedAt: new Date().toISOString(),
            });
            await updateBook(bookId, { lastRead: new Date().toISOString() });
          }
        });

        // Keyboard navigation
        const handleKey = (e: KeyboardEvent) => {
          if (e.key === 'ArrowRight' || e.key === ' ') rendition.next();
          if (e.key === 'ArrowLeft') rendition.prev();
        };
        rendition.on('keyup', handleKey);
        document.addEventListener('keyup', handleKey);

        setReady(true);
        setLoading(false);

        return () => {
          document.removeEventListener('keyup', handleKey);
        };
      } catch (e: any) {
        if (isMounted) {
          setError(e.message ?? 'Failed to load book');
          setLoading(false);
        }
      }
    };

    init();

    return () => {
      isMounted = false;
      if (bookRef.current) {
        try { bookRef.current.destroy(); } catch {}
        bookRef.current = null;
        renditionRef.current = null;
      }
      setReady(false);
    };
  }, [bookId]);

  // Apply theme changes without reinitializing
  useEffect(() => {
    if (renditionRef.current && ready) {
      applyTheme(renditionRef.current);
    }
  }, [reader, applyTheme, ready]);

  const goNext = () => renditionRef.current?.next();
  const goPrev = () => renditionRef.current?.prev();

  const themeStyles = THEME_STYLES[reader.theme];

  return (
    <div
      className="flex-1 flex flex-col min-h-0 relative"
      style={{ backgroundColor: themeStyles.background }}
    >
      {/* Main reader area */}
      <div className="flex-1 flex min-h-0 relative">
        {/* Prev page button */}
        <button
          onClick={goPrev}
          className="absolute left-0 top-0 bottom-0 w-16 flex items-center justify-center z-10 opacity-0 hover:opacity-100 transition-opacity group"
          style={{ backgroundColor: 'transparent' }}
        >
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center shadow-lg transition-all group-hover:scale-110"
            style={{ backgroundColor: themeStyles.background + 'cc', color: themeStyles.color }}
          >
            ‹
          </div>
        </button>

        {/* EPUB viewport */}
        <div
          ref={viewerRef}
          className="flex-1 epub-container"
          style={{
            margin: `0 ${reader.marginH}%`,
            backgroundColor: themeStyles.background,
          }}
        />

        {/* Next page button */}
        <button
          onClick={goNext}
          className="absolute right-0 top-0 bottom-0 w-16 flex items-center justify-center z-10 opacity-0 hover:opacity-100 transition-opacity group"
        >
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center shadow-lg transition-all group-hover:scale-110"
            style={{ backgroundColor: themeStyles.background + 'cc', color: themeStyles.color }}
          >
            ›
          </div>
        </button>
      </div>

      {/* Error state */}
      {error && (
        <div className="absolute inset-0 flex items-center justify-center bg-red-50">
          <div className="text-center p-8">
            <div className="text-red-500 text-4xl mb-4">⚠️</div>
            <h3 className="text-red-700 font-semibold text-lg mb-2">Failed to load book</h3>
            <p className="text-red-500 text-sm">{error}</p>
          </div>
        </div>
      )}

      {/* Loading state */}
      {!ready && !error && (
        <div
          className="absolute inset-0 flex items-center justify-center"
          style={{ backgroundColor: themeStyles.background }}
        >
          <div className="text-center space-y-3">
            <div className="w-10 h-10 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto" />
            <p style={{ color: themeStyles.color }} className="text-sm opacity-60">Opening book...</p>
          </div>
        </div>
      )}
    </div>
  );
}
