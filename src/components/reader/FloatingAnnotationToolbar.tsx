import { Check, Highlighter, Save, StickyNote, X } from 'lucide-react';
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
      className="fixed z-50"
      data-floating-annotation-toolbar="true"
      style={{
        left: x,
        top: y,
        transform: 'translate(-50%, calc(-100% - 10px))',
        backgroundColor: style.bg,
        border: `1px solid ${style.border}`,
        borderRadius: 24,
        padding: mode === 'note' ? '10px' : '8px',
        boxShadow: '0 10px 25px rgba(0,0,0,0.18)',
        color: style.text,
        width: mode === 'note' ? 280 : 'auto',
      }}
      onMouseDown={(e) => e.stopPropagation()}
    >
      <div className="flex items-center gap-2">
        {COLORS.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => onChangeColor(c)}
            className="relative h-8 w-8 rounded-full transition-transform hover:scale-105"
            style={{
              backgroundColor: COLOR_MAP[c],
              boxShadow: selectedColor === c ? `0 0 0 2px ${style.bg}, 0 0 0 4px ${style.text}` : 'none',
            }}
            title={`${c} highlight`}
          >
            {selectedColor === c && <Check className="mx-auto" size={14} color="#111827" strokeWidth={3} />}
          </button>
        ))}

        <div className="h-6 w-px" style={{ backgroundColor: style.border }} />

        <button
          type="button"
          onClick={onHighlight}
          className="inline-flex h-9 w-9 items-center justify-center rounded-full transition-colors disabled:opacity-40"
          style={{ backgroundColor: '#6366f1', color: '#fff' }}
          disabled={!selectedText.trim()}
          title="Highlight selected text"
        >
          <Highlighter size={17} />
        </button>

        <button
          type="button"
          onClick={onAddNote}
          className="inline-flex h-9 w-9 items-center justify-center rounded-full transition-colors disabled:opacity-40"
          style={{ backgroundColor: mode === 'note' ? '#6366f1' : 'transparent', color: mode === 'note' ? '#fff' : style.text, border: `1px solid ${style.border}` }}
          title="Add sticky note"
          disabled={!selectedText.trim()}
        >
          <StickyNote size={17} />
        </button>

        <button
          type="button"
          className="inline-flex h-9 w-9 items-center justify-center rounded-full hover:opacity-80"
          style={{ backgroundColor: 'transparent', color: style.text, border: `1px solid ${style.border}` }}
          onClick={onClose}
          title="Close"
        >
          <X size={16} />
        </button>
      </div>

      {mode === 'note' && (
        <div className="mt-2">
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
            className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-full py-2 text-xs font-medium transition-colors disabled:opacity-50"
            style={{ backgroundColor: '#6366f1', color: '#fff' }}
            title="Save sticky note"
          >
            <Save size={14} />
            Save
          </button>
        </div>
      )}
    </div>
  );
}
