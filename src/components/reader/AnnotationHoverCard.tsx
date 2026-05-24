import { Highlighter, StickyNote, Trash2 } from 'lucide-react';
import type { Annotation } from '../../types/annotation';
import type { ReaderTheme } from '../../types/settings';

const CARD_STYLES: Record<ReaderTheme, { bg: string; text: string; muted: string; border: string }> = {
  light: { bg: '#ffffff', text: '#111827', muted: '#6b7280', border: '#e5e7eb' },
  dark: { bg: '#0b1220', text: '#e5e7eb', muted: '#9ca3af', border: '#1e293b' },
  sepia: { bg: '#faf4e6', text: '#3d2b1f', muted: '#8b6e52', border: '#d4b896' },
  contrast: { bg: '#000000', text: '#ffffff', muted: '#aaaaaa', border: '#333333' },
};

export function AnnotationHoverCard({
  annotation,
  theme,
  x,
  y,
  onDelete,
  onMouseEnter,
  onMouseLeave,
}: {
  annotation: Annotation;
  theme: ReaderTheme;
  x: number;
  y: number;
  onDelete: (id: string) => void;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
}) {
  const style = CARD_STYLES[theme];
  const Icon = annotation.type === 'note' ? StickyNote : Highlighter;

  return (
    <div
      className="fixed z-50 w-72 rounded-lg border p-3 shadow-xl"
      data-annotation-hover-card="true"
      style={{
        left: x,
        top: y,
        transform: 'translate(-50%, calc(-100% - 12px))',
        backgroundColor: style.bg,
        borderColor: style.border,
        color: style.text,
      }}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <Icon size={14} />
          <span className="truncate text-xs font-semibold capitalize">{annotation.type}</span>
        </div>
        <button
          type="button"
          onClick={() => onDelete(annotation.id)}
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-red-500/10"
          style={{ color: '#ef4444' }}
          title="Remove annotation"
        >
          <Trash2 size={14} />
        </button>
      </div>

      {annotation.highlightedText && (
        <p className="mb-2 text-xs leading-relaxed" style={{ color: style.text }}>
          "{annotation.highlightedText}"
        </p>
      )}

      {annotation.noteContent ? (
        <p className="rounded-md px-2 py-1.5 text-xs leading-relaxed" style={{ backgroundColor: `${style.border}66`, color: style.text }}>
          {annotation.noteContent}
        </p>
      ) : (
        <p className="text-xs" style={{ color: style.muted }}>
          No note added
        </p>
      )}
    </div>
  );
}
