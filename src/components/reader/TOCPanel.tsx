import { BookOpen, ChevronRight, ChevronDown, X } from 'lucide-react';
import { useState } from 'react';
import { useReaderStore, type TOCItem } from '../../store/readerStore';
import { useSettingsStore } from '../../store/settingsStore';
import type { ReaderTheme } from '../../types/settings';

const PANEL_STYLES: Record<ReaderTheme, { bg: string; text: string; hover: string; border: string; muted: string }> = {
  light: { bg: '#f9fafb', text: '#111827', hover: '#f3f4f6', border: '#e5e7eb', muted: '#6b7280' },
  dark: { bg: '#111827', text: '#f9fafb', hover: '#1f2937', border: '#374151', muted: '#9ca3af' },
  sepia: { bg: '#f5ecd7', text: '#3d2b1f', hover: '#ede3c9', border: '#d4b896', muted: '#8b6e52' },
  contrast: { bg: '#111111', text: '#ffffff', hover: '#222222', border: '#333333', muted: '#aaaaaa' },
};

export function TOCPanel() {
  const { toc, toggleTOC, currentChapter, navigateTo } = useReaderStore();
  const { settings } = useSettingsStore();
  const style = PANEL_STYLES[settings.reader.theme];
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());

  const toggleExpand = (href: string) => {
    setExpandedItems((prev) => {
      const next = new Set(prev);
      if (next.has(href)) next.delete(href);
      else next.add(href);
      return next;
    });
  };

  return (
    <div
      className="w-72 flex flex-col border-r slide-in-right"
      style={{ backgroundColor: style.bg, borderColor: style.border }}
    >
      <div
        className="flex items-center justify-between px-4 py-3 border-b"
        style={{ borderColor: style.border }}
      >
        <div className="flex items-center gap-2">
          <BookOpen size={16} style={{ color: '#6366f1' }} />
          <span className="font-semibold text-sm" style={{ color: style.text }}>Table of Contents</span>
        </div>
        <button
          onClick={toggleTOC}
          className="p-1 rounded transition-colors"
          style={{ color: style.muted }}
        >
          <X size={16} />
        </button>
      </div>

      {toc.length === 0 ? (
        <div className="flex-1 flex items-center justify-center">
          <p className="text-sm" style={{ color: style.muted }}>No table of contents</p>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto py-2">
          {toc.map((item) => (
            <TOCItemRow
              key={item.href}
              item={item}
              currentChapter={currentChapter}
              style={style}
              expandedItems={expandedItems}
              onToggleExpand={toggleExpand}
              onNavigate={navigateTo}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function TOCItemRow({
  item,
  currentChapter,
  style,
  expandedItems,
  onToggleExpand,
  onNavigate,
  depth = 0,
}: {
  item: TOCItem;
  currentChapter: string;
  style: typeof PANEL_STYLES.light;
  expandedItems: Set<string>;
  onToggleExpand: (href: string) => void;
  onNavigate: (href: string) => void;
  depth?: number;
}) {
  const isExpanded = expandedItems.has(item.href);
  const hasChildren = item.subitems && item.subitems.length > 0;
  const isActive = Boolean(currentChapter) && (currentChapter.includes(item.href) || item.href.includes(currentChapter));

  return (
    <>
      <div
        className="flex items-center gap-1 cursor-pointer transition-colors"
        style={{
          paddingLeft: `${12 + depth * 16}px`,
          paddingRight: '12px',
          paddingTop: '6px',
          paddingBottom: '6px',
          backgroundColor: isActive ? '#6366f120' : 'transparent',
          color: isActive ? '#6366f1' : style.text,
        }}
        onClick={() => onNavigate(item.href)}
        onMouseEnter={(e) => { if (!isActive) (e.currentTarget as HTMLElement).style.backgroundColor = style.hover; }}
        onMouseLeave={(e) => { if (!isActive) (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent'; }}
      >
        {hasChildren && (
          <button
            onClick={(event) => {
              event.stopPropagation();
              onToggleExpand(item.href);
            }}
            className="shrink-0"
          >
            {isExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
          </button>
        )}
        {!hasChildren && <div className="w-3" />}
        <span className="text-sm flex-1 truncate">{item.label}</span>
      </div>
      {hasChildren && isExpanded && item.subitems?.map((sub) => (
        <TOCItemRow
          key={sub.href}
          item={sub}
          currentChapter={currentChapter}
          style={style}
          expandedItems={expandedItems}
          onToggleExpand={onToggleExpand}
          onNavigate={onNavigate}
          depth={depth + 1}
        />
      ))}
    </>
  );
}
