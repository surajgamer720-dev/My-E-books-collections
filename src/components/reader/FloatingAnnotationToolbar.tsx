import { StickyNote, Highlighter } from 'lucide-react';
import type { HighlightColor } from '../../types/annotation';
import type { ReaderTheme } from '../../types/settings';

const TOOLBAR_STYLES: Record<ReaderTheme, { bg: string; border: string; text: string }> = {
  light: { bg: '#ffffff', border: '#e5e7eb', text: '#111827' },
  dark: { bg: '#0b1220', border: '#1e293b', text: '#e5e7eb' },
  sepia: { bg: '#faf4e6', border: '#d4b896', text: '#3d2b1f' },
  contrast: { bg: '#000000', border: '#222222', text: '#ffffff' },
};

const COLOR_MAP: Record<HighlightColor, string> = {
  yellow: '#fbbf24',
  green: '#22c55e',
  blue: '#3b82f6',
  pink: '#ec4899',
  purple: '#8b5cf6',
};

export function FloatingAnnotationToolbar({
  theme,
  x,
  y,
  open,
  selectedText,
  mode,
  selectedColor,
  onChangeColor,
  onHighlight,
  onAddNote,
  onSaveNote,
  onClose,
  noteValue,
  setNoteValue,
}: {
  theme: ReaderTheme;
  x: number;
  y: number;
  open: boolean;
  selectedText: string;
  mode: 'highlight' | 'note';
  selectedColor: HighlightColor;
  onChangeColor: (c: HighlightColor) => void;
  onHighlight: () => void;
  onAddNote: () => void;
  onSaveNote: () => void;
  onClose: () => void;
  noteValue: string;
  setNoteValue: (v: string) => void;
}) {
  if (!open) return null;

  const style = TOOLBAR_STYLES[theme];

  const COLORS: HighlightColor[] = ['yellow', 'green', 'blue', 'pink', 'purple'];

  return (
    <div
      className="absolute z-50"
      data-floating-annotation-toolbar="true"
      style={{
        left: x,
        top: y,
        transform: 'translate(-50%, -100%)',
        backgroundColor: style.bg,
        border: `1px solid ${style.border}`,
        borderRadius: 9999,
        padding: '8px 10px',
        boxShadow: '0 10px 25px rgba(0,0,0,0.18)',
        color: style.text,
        width: 320,
      }}
      onMouseDown={(e) => e.stopPropagation()}
    >
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="text-xs font-semibold" style={{ color: style.text }}>
          {mode === 'highlight' ? 'Highlight' : 'Sticky note'}
        </div>
        <button
          className="text-xs px-2 py-1 rounded hover:opacity-80"
          style={{ backgroundColor: 'transparent', color: style.text }}
          onClick={onClose}
          title="Close"
        >
          ✕
        </button>
      </div>

      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onHighlight}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-full text-xs font-medium"
            style={{ backgroundColor: '#6366f1', color: '#fff' }}
            disabled={!selectedText.trim()}
            title="Highlight selected text"
          >
            <Highlighter size={14} />
            Highlight
          </button>

          <button
            type="button"
            onClick={onAddNote}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-full text-xs font-medium"
            style={{ backgroundColor: mode === 'note' ? '#6366f1' : style.bg, color: mode === 'note' ? '#fff' : style.text, border: `1px solid ${style.border}` }}
            title="Create sticky note for selected text"
            disabled={!selectedText.trim()}
          >
            <StickyNote size={14} />
            Note
          </button>
        </div>
      </div>

      {mode === 'note' && (
        <div className="mt-2">
          <div className="flex gap-2 mb-2">
            {COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => onChangeColor(c)}
                className="w-5 h-5 rounded-full hover:scale-110 transition-transform"
                style={{
                  backgroundColor: COLOR_MAP[c],
                  outline: selectedColor === c ? `2px solid ${style.text}` : 'none',
                  outlineOffset: 2,
                }}
                title={c}
              />
            ))}
          </div>

          <textarea
            value={noteValue}
            onChange={(e) => setNoteValue(e.target.value)}
            rows={2}
            className="w-full text-xs px-2 py-1 rounded border outline-none resize-none"
            style={{ backgroundColor: style.bg, color: style.text, borderColor: style.border }}
            placeholder="Write a note..."
          />
          <button
            type="button"
            onClick={onSaveNote}
            disabled={!noteValue.trim()}
            className="mt-2 w-full py-2 text-xs font-medium rounded transition-colors disabled:opacity-50"
            style={{ backgroundColor: '#6366f1', color: '#fff' }}
          >
            Save
          </button>
        </div>
      )}
    </div>
  );
}
