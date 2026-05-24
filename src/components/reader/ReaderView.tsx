import { useEffect } from 'react';
import { ArrowLeft, List, BookmarkIcon, Settings, StickyNote } from 'lucide-react';
import { useReaderStore } from '../../store/readerStore';
import { useLibraryStore } from '../../store/libraryStore';
import { useSettingsStore } from '../../store/settingsStore';
import { EpubReader } from './EpubReader';
import { PdfReader } from './PdfReader';
import { TxtReader } from './TxtReader';
import { TOCPanel } from './TOCPanel';
import { AnnotationPanel } from './AnnotationPanel';
import { ReaderSettings } from './ReaderSettings';
import type { ReaderTheme } from '../../types/settings';

const TOOLBAR_STYLES: Record<ReaderTheme, { bg: string; text: string; border: string; btnHover: string }> = {
  light: { bg: '#ffffff', text: '#374151', border: '#e5e7eb', btnHover: '#f3f4f6' },
  dark: { bg: '#0f172a', text: '#e2e8f0', border: '#1e293b', btnHover: '#1e293b' },
  sepia: { bg: '#f0e6d0', text: '#3d2b1f', border: '#d4b896', btnHover: '#e6d9c0' },
  contrast: { bg: '#000000', text: '#ffffff', border: '#222222', btnHover: '#1a1a1a' },
};

export function ReaderView() {
  const {
    openBookId, closeBook, percentage, showTOC, showAnnotations, showSettings,
    toggleTOC, toggleAnnotations, toggleSettings, loadAnnotations, annotations
  } = useReaderStore();
  const { books } = useLibraryStore();
  const { settings } = useSettingsStore();

  const book = books.find((b) => b.id === openBookId);
  const toolbar = TOOLBAR_STYLES[settings.reader.theme];

  useEffect(() => {
    if (openBookId) {
      loadAnnotations(openBookId);
    }
  }, [openBookId]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeBook();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [closeBook]);

  if (!openBookId || !book) return null;

  const renderReader = () => {
    switch (book.format) {
      case 'epub': return <EpubReader bookId={openBookId} />;
      case 'pdf': return <PdfReader bookId={openBookId} />;
      case 'txt':
      case 'mobi':
      case 'fb2':
      default: return <TxtReader bookId={openBookId} />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col" style={{ backgroundColor: toolbar.bg }}>
      {/* Top toolbar */}
      <div
        className="flex items-center justify-between px-4 py-2 border-b shrink-0"
        style={{ backgroundColor: toolbar.bg, borderColor: toolbar.border }}
      >
        {/* Left: back + book info */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={closeBook}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors text-sm font-medium shrink-0"
            style={{ color: toolbar.text, backgroundColor: 'transparent' }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = toolbar.btnHover)}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
          >
            <ArrowLeft size={16} />
            Library
          </button>
          <div className="w-px h-5 shrink-0" style={{ backgroundColor: toolbar.border }} />
          <div className="min-w-0">
            <p className="text-sm font-semibold truncate" style={{ color: toolbar.text }}>{book.title}</p>
            {book.author && (
              <p className="text-xs truncate" style={{ color: toolbar.text + '80' }}>{book.author}</p>
            )}
          </div>
        </div>

        {/* Center: progress */}
        <div className="flex items-center gap-3 mx-4">
          <div className="w-32 h-1 rounded-full overflow-hidden" style={{ backgroundColor: toolbar.border }}>
            <div
              className="h-full rounded-full bg-indigo-500 transition-all duration-500"
              style={{ width: `${percentage * 100}%` }}
            />
          </div>
          <span className="text-xs shrink-0" style={{ color: toolbar.text + '80' }}>
            {Math.round(percentage * 100)}%
          </span>
        </div>

        {/* Right: tools */}
        <div className="flex items-center gap-1">
          <ToolBtn
            icon={<List size={18} />}
            active={showTOC}
            label="Table of Contents"
            onClick={toggleTOC}
            toolbar={toolbar}
          />
          <ToolBtn
            icon={<BookmarkIcon size={18} />}
            active={showAnnotations}
            label="Annotations"
            onClick={toggleAnnotations}
            toolbar={toolbar}
          />
          <ToolBtn
            icon={<Settings size={18} />}
            active={showSettings}
            label="Reading Settings"
            onClick={toggleSettings}
            toolbar={toolbar}
          />
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 flex min-h-0">
        {showTOC && <TOCPanel />}

        <div className="flex-1 min-w-0 flex flex-col">
          {renderReader()}
        </div>

        {showAnnotations && <AnnotationPanel />}
        {showSettings && <ReaderSettings />}
      </div>

      {!showAnnotations && annotations.length > 0 && (
        <button
          type="button"
          onClick={toggleAnnotations}
          className="absolute bottom-5 right-5 inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium shadow-lg transition-transform hover:scale-105"
          style={{
            backgroundColor: toolbar.bg,
            color: toolbar.text,
            border: `1px solid ${toolbar.border}`,
          }}
          title="Show notes and highlights"
        >
          <StickyNote size={16} />
          Notes
          <span
            className="inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-xs"
            style={{ backgroundColor: '#6366f1', color: '#ffffff' }}
          >
            {annotations.length}
          </span>
        </button>
      )}
    </div>
  );
}

function ToolBtn({
  icon, active, label, onClick, toolbar
}: {
  icon: React.ReactNode;
  active: boolean;
  label: string;
  onClick: () => void;
  toolbar: typeof TOOLBAR_STYLES.light;
}) {
  return (
    <button
      onClick={onClick}
      title={label}
      className="p-2 rounded-lg transition-colors"
      style={{
        color: active ? '#6366f1' : toolbar.text,
        backgroundColor: active ? '#6366f120' : 'transparent',
      }}
      onMouseEnter={(e) => {
        if (!active) (e.currentTarget as HTMLElement).style.backgroundColor = toolbar.btnHover;
      }}
      onMouseLeave={(e) => {
        if (!active) (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent';
      }}
    >
      {icon}
    </button>
  );
}
