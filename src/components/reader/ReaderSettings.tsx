import { X, RotateCcw } from 'lucide-react';
import { useReaderStore } from '../../store/readerStore';
import { useSettingsStore } from '../../store/settingsStore';
import type { ReaderTheme, FontFamily, FlowMode } from '../../types/settings';

const THEME_OPTIONS: { value: ReaderTheme; label: string; bg: string; text: string }[] = [
  { value: 'light', label: 'Light', bg: '#ffffff', text: '#1a1a1a' },
  { value: 'dark', label: 'Dark', bg: '#1a1a2e', text: '#e2e8f0' },
  { value: 'sepia', label: 'Sepia', bg: '#faf4e6', text: '#3d2b1f' },
  { value: 'contrast', label: 'Contrast', bg: '#000000', text: '#ffffff' },
];

const FONT_OPTIONS: { value: FontFamily; label: string }[] = [
  { value: 'georgia', label: 'Georgia' },
  { value: 'palatino', label: 'Palatino' },
  { value: 'serif', label: 'Serif' },
  { value: 'sans-serif', label: 'Sans-Serif' },
  { value: 'monospace', label: 'Monospace' },
];

export function ReaderSettings() {
  const { toggleSettings } = useReaderStore();
  const { settings, updateReaderSettings, resetReaderSettings } = useSettingsStore();
  const { reader } = settings;

  const panelStyle = {
    light: { bg: '#f9fafb', text: '#111827', border: '#e5e7eb', muted: '#6b7280', surface: '#ffffff' },
    dark: { bg: '#111827', text: '#f9fafb', border: '#374151', muted: '#9ca3af', surface: '#1f2937' },
    sepia: { bg: '#f5ecd7', text: '#3d2b1f', border: '#d4b896', muted: '#8b6e52', surface: '#faf4e6' },
    contrast: { bg: '#111111', text: '#ffffff', border: '#333333', muted: '#aaaaaa', surface: '#1a1a1a' },
  }[reader.theme];

  return (
    <div
      className="w-80 flex flex-col border-l slide-in-right overflow-y-auto"
      style={{ backgroundColor: panelStyle.bg, borderColor: panelStyle.border }}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b sticky top-0 z-10" style={{ backgroundColor: panelStyle.bg, borderColor: panelStyle.border }}>
        <span className="font-semibold text-sm" style={{ color: panelStyle.text }}>Reading Settings</span>
        <div className="flex items-center gap-2">
          <button
            onClick={resetReaderSettings}
            className="p-1 rounded transition-colors text-xs flex items-center gap-1"
            style={{ color: panelStyle.muted }}
            title="Reset to defaults"
          >
            <RotateCcw size={14} />
          </button>
          <button onClick={toggleSettings} style={{ color: panelStyle.muted }}>
            <X size={16} />
          </button>
        </div>
      </div>

      <div className="p-4 space-y-6">
        {/* Theme */}
        <section>
          <label className="block text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: panelStyle.muted }}>
            Theme
          </label>
          <div className="grid grid-cols-2 gap-2">
            {THEME_OPTIONS.map((theme) => (
              <button
                key={theme.value}
                onClick={() => updateReaderSettings({ theme: theme.value })}
                className="relative p-3 rounded-lg border-2 transition-all text-sm font-medium"
                style={{
                  backgroundColor: theme.bg,
                  color: theme.text,
                  borderColor: reader.theme === theme.value ? '#6366f1' : panelStyle.border,
                }}
              >
                {theme.label}
                {reader.theme === theme.value && (
                  <div className="absolute top-1 right-1 w-2 h-2 rounded-full bg-indigo-500" />
                )}
              </button>
            ))}
          </div>
        </section>

        {/* Font family */}
        <section>
          <label className="block text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: panelStyle.muted }}>
            Font
          </label>
          <div className="space-y-1.5">
            {FONT_OPTIONS.map((font) => (
              <button
                key={font.value}
                onClick={() => updateReaderSettings({ fontFamily: font.value })}
                className="w-full text-left px-3 py-2 rounded-lg transition-colors text-sm"
                style={{
                  backgroundColor: reader.fontFamily === font.value ? '#6366f120' : 'transparent',
                  color: reader.fontFamily === font.value ? '#6366f1' : panelStyle.text,
                  fontFamily: font.value,
                }}
              >
                {font.label}
              </button>
            ))}
          </div>
        </section>

        {/* Font size */}
        <SliderControl
          label="Font Size"
          value={reader.fontSize}
          min={12} max={32} step={1}
          display={`${reader.fontSize}px`}
          onChange={(v) => updateReaderSettings({ fontSize: v })}
          panelStyle={panelStyle}
        />

        {/* Line height */}
        <SliderControl
          label="Line Height"
          value={reader.lineHeight}
          min={1.2} max={2.5} step={0.1}
          display={reader.lineHeight.toFixed(1)}
          onChange={(v) => updateReaderSettings({ lineHeight: v })}
          panelStyle={panelStyle}
        />

        {/* Letter spacing */}
        <SliderControl
          label="Letter Spacing"
          value={reader.letterSpacing}
          min={0} max={5} step={0.5}
          display={`${reader.letterSpacing}px`}
          onChange={(v) => updateReaderSettings({ letterSpacing: v })}
          panelStyle={panelStyle}
        />

        {/* Margins */}
        <SliderControl
          label="Page Margins"
          value={reader.marginH}
          min={0} max={20} step={1}
          display={`${reader.marginH}%`}
          onChange={(v) => updateReaderSettings({ marginH: v })}
          panelStyle={panelStyle}
        />

        {/* Flow mode */}
        <section>
          <label className="block text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: panelStyle.muted }}>
            Flow Mode
          </label>
          <div className="flex gap-2">
            {(['paginated', 'scrolled'] as FlowMode[]).map((mode) => (
              <button
                key={mode}
                onClick={() => updateReaderSettings({ flowMode: mode })}
                className="flex-1 py-2 text-sm font-medium rounded-lg border transition-all capitalize"
                style={{
                  backgroundColor: reader.flowMode === mode ? '#6366f1' : panelStyle.surface,
                  color: reader.flowMode === mode ? '#ffffff' : panelStyle.text,
                  borderColor: reader.flowMode === mode ? '#6366f1' : panelStyle.border,
                }}
              >
                {mode}
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

function SliderControl({
  label, value, min, max, step, display, onChange, panelStyle
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  onChange: (v: number) => void;
  panelStyle: { text: string; muted: string };
}) {
  return (
    <section>
      <div className="flex items-center justify-between mb-2">
        <label className="text-xs font-semibold uppercase tracking-wider" style={{ color: panelStyle.muted }}>
          {label}
        </label>
        <span className="text-xs font-medium" style={{ color: panelStyle.text }}>{display}</span>
      </div>
      <input
        type="range"
        min={min} max={max} step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full h-1.5 rounded-full appearance-none cursor-pointer accent-indigo-500"
        style={{ background: `linear-gradient(to right, #6366f1 ${((value - min) / (max - min)) * 100}%, #d1d5db ${((value - min) / (max - min)) * 100}%)` }}
      />
    </section>
  );
}
