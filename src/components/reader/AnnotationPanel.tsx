import { useState } from 'react';
import { X, Bookmark, Highlighter, StickyNote, Trash2 } from 'lucide-react';
import { useReaderStore } from '../../store/readerStore';
import { useSettingsStore } from '../../store/settingsStore';
import type { Annotation, AnnotationType, HighlightColor } from '../../types/annotation';
import type { ReaderTheme } from '../../types/settings';
import { formatDate } from '../../utils/fileUtils';

const PANEL_STYLES: Record<ReaderTheme, { bg: string; text: string; border: string; muted: string; surface: string }> = {
  light: { bg: '#f9fafb', text: '#111827', border: '#e5e7eb', muted: '#6b7280', surface: '#ffffff' },
  dark: { bg: '#111827', text: '#f9fafb', border: '#374151', muted: '#9ca3af', surface: '#1f2937' },
  sepia: { bg: '#f5ecd7', text: '#3d2b1f', border: '#d4b896', muted: '#8b6e52', surface: '#faf4e6' },
  contrast: { bg: '#111111', text: '#ffffff', border: '#333333', muted: '#aaaaaa', surface: '#1a1a1a' },
};

const COLOR_MAP: Record<HighlightColor, string> = {
  yellow: '#fbbf24',
  green: '#22c55e',
  blue: '#3b82f6',
  pink: '#ec4899',
  purple: '#8b5cf6',
};

const COLORS: HighlightColor[] = ['yellow', 'green', 'blue', 'pink', 'purple'];

export function AnnotationPanel() {
  const { annotations, addAnnotation, deleteAnnotation, toggleAnnotations, currentLocation, currentChapter, openBookId } = useReaderStore();
  const { settings } = useSettingsStore();
  const style = PANEL_STYLES[settings.reader.theme];
  const [activeTab, setActiveTab] = useState<AnnotationType | 'all'>('all');
  const [noteText, setNoteText] = useState('');
  const [selectedColor, setSelectedColor] = useState<HighlightColor>('yellow');
  const [adding, setAdding] = useState<AnnotationType | null>(null);
  const [bookmarkTitle, setBookmarkTitle] = useState('');

  const filtered = activeTab === 'all'
    ? annotations
    : annotations.filter((a) => a.type === activeTab);

  const handleAddBookmark = async () => {
    if (!openBookId) return;
    await addAnnotation({
      bookId: openBookId,
      type: 'bookmark',
      location: currentLocation,
      chapter: currentChapter,
      highlightedText: bookmarkTitle || `Page at ${new Date().toLocaleTimeString()}`,
      noteContent: '',
      color: 'yellow',
    });
    setBookmarkTitle('');
    setAdding(null);
  };

  const handleAddNote = async () => {
    if (!openBookId || !noteText.trim()) return;
    await addAnnotation({
      bookId: openBookId,
      type: 'note',
      location: currentLocation,
      chapter: currentChapter,
      highlightedText: '',
      noteContent: noteText.trim(),
      color: selectedColor,
    });
    setNoteText('');
    setAdding(null);
  };

  return (
    <div
      className="w-80 flex flex-col border-l slide-in-right"
      style={{ backgroundColor: style.bg, borderColor: style.border }}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b" style={{ borderColor: style.border }}>
        <span className="font-semibold text-sm" style={{ color: style.text }}>Annotations</span>
        <button onClick={toggleAnnotations} style={{ color: style.muted }}>
          <X size={16} />
        </button>
      </div>

      {/* Add buttons */}
      <div className="px-3 py-2 flex gap-2 border-b" style={{ borderColor: style.border }}>
        <button
          onClick={() => setAdding(adding === 'bookmark' ? null : 'bookmark')}
          className="flex items-center gap-1 px-2 py-1.5 rounded-md text-xs font-medium transition-colors flex-1 justify-center"
          style={{
            backgroundColor: adding === 'bookmark' ? '#6366f1' : style.surface,
            color: adding === 'bookmark' ? '#ffffff' : style.muted,
            border: `1px solid ${style.border}`,
          }}
        >
          <Bookmark size={12} /> Bookmark
        </button>
        <button
          onClick={() => setAdding(adding === 'note' ? null : 'note')}
          className="flex items-center gap-1 px-2 py-1.5 rounded-md text-xs font-medium transition-colors flex-1 justify-center"
          style={{
            backgroundColor: adding === 'note' ? '#6366f1' : style.surface,
            color: adding === 'note' ? '#ffffff' : style.muted,
            border: `1px solid ${style.border}`,
          }}
        >
          <StickyNote size={12} /> Note
        </button>
      </div>

      {/* Add form */}
      {adding === 'bookmark' && (
        <div className="px-3 py-2 border-b fade-in" style={{ borderColor: style.border, backgroundColor: style.surface }}>
          <input
            autoFocus
            value={bookmarkTitle}
            onChange={(e) => setBookmarkTitle(e.target.value)}
            placeholder="Bookmark title (optional)"
            className="w-full text-sm px-2 py-1.5 rounded border outline-none"
            style={{ backgroundColor: style.bg, color: style.text, borderColor: style.border }}
            onKeyDown={(e) => { if (e.key === 'Enter') handleAddBookmark(); }}
          />
          <button
            onClick={handleAddBookmark}
            className="mt-2 w-full py-1.5 text-xs font-medium bg-indigo-600 text-white rounded hover:bg-indigo-700 transition-colors"
          >
            Add Bookmark
          </button>
        </div>
      )}

      {adding === 'note' && (
        <div className="px-3 py-2 border-b fade-in" style={{ borderColor: style.border, backgroundColor: style.surface }}>
          <div className="flex gap-1 mb-2">
            {COLORS.map((c) => (
              <button
                key={c}
                onClick={() => setSelectedColor(c)}
                className="w-5 h-5 rounded-full transition-transform hover:scale-110"
                style={{
                  backgroundColor: COLOR_MAP[c],
                  outline: selectedColor === c ? `2px solid ${COLOR_MAP[c]}` : 'none',
                  outlineOffset: '2px',
                }}
              />
            ))}
          </div>
          <textarea
            autoFocus
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            placeholder="Write your note..."
            rows={3}
            className="w-full text-sm px-2 py-1.5 rounded border outline-none resize-none"
            style={{ backgroundColor: style.bg, color: style.text, borderColor: style.border }}
          />
          <button
            onClick={handleAddNote}
            disabled={!noteText.trim()}
            className="mt-2 w-full py-1.5 text-xs font-medium bg-indigo-600 text-white rounded hover:bg-indigo-700 transition-colors disabled:opacity-50"
          >
            Save Note
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b px-3" style={{ borderColor: style.border }}>
        {(['all', 'bookmark', 'highlight', 'note'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className="px-2 py-2 text-xs font-medium capitalize transition-colors border-b-2"
            style={{
              borderColor: activeTab === tab ? '#6366f1' : 'transparent',
              color: activeTab === tab ? '#6366f1' : style.muted,
            }}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto py-2 space-y-1 px-2">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-32">
            <p className="text-sm" style={{ color: style.muted }}>No annotations yet</p>
          </div>
        ) : (
          filtered.map((ann) => (
            <AnnotationItem key={ann.id} annotation={ann} style={style} onDelete={deleteAnnotation} />
          ))
        )}
      </div>
    </div>
  );
}

function AnnotationItem({
  annotation, style, onDelete
}: {
  annotation: Annotation;
  style: typeof PANEL_STYLES.light;
  onDelete: (id: string) => void;
}) {
  const icon = annotation.type === 'bookmark' ? <Bookmark size={12} /> :
    annotation.type === 'highlight' ? <Highlighter size={12} /> :
    <StickyNote size={12} />;

  const color = annotation.color ? COLOR_MAP[annotation.color] : '#6366f1';

  return (
    <div
      className="group rounded-lg p-2.5 transition-colors relative"
      style={{ backgroundColor: style.surface, border: `1px solid ${style.border}` }}
    >
      <div className="flex items-start gap-2">
        <div className="mt-0.5 shrink-0" style={{ color }}>{icon}</div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1 mb-0.5">
            <span className="text-xs font-medium capitalize" style={{ color }}>{annotation.type}</span>
            <span className="text-xs" style={{ color: style.muted }}>·</span>
            <span className="text-xs" style={{ color: style.muted }}>{formatDate(annotation.createdAt)}</span>
          </div>
          {annotation.highlightedText && (
            <p className="text-xs leading-relaxed mb-1 line-clamp-2" style={{ color: style.text }}>
              "{annotation.highlightedText}"
            </p>
          )}
          {annotation.noteContent && (
            <p className="text-xs leading-relaxed" style={{ color: style.muted }}>
              {annotation.noteContent}
            </p>
          )}
          {annotation.chapter && (
            <p className="text-xs mt-1 truncate" style={{ color: style.muted }}>
              📍 {annotation.chapter}
            </p>
          )}
        </div>
        <button
          onClick={() => onDelete(annotation.id)}
          className="shrink-0 opacity-0 group-hover:opacity-100 transition-opacity"
          style={{ color: style.muted }}
        >
          <Trash2 size={12} />
        </button>
      </div>
    </div>
  );
}
