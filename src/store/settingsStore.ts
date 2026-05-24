import { create } from 'zustand';
import type { AppSettings, ReaderSettings } from '../types/settings';
import { lsGet, lsSet } from '../utils/storage';

const DEFAULT_READER: ReaderSettings = {
  theme: 'light',
  fontFamily: 'georgia',
  fontSize: 18,
  lineHeight: 1.8,
  letterSpacing: 0,
  marginH: 8,
  flowMode: 'paginated',
};

const DEFAULT_SETTINGS: AppSettings = {
  defaultView: 'grid',
  accentColor: '#6366f1',
  autoSaveProgress: true,
  reader: DEFAULT_READER,
};

interface SettingsState {
  settings: AppSettings;
  updateSettings: (updates: Partial<AppSettings>) => void;
  updateReaderSettings: (updates: Partial<ReaderSettings>) => void;
  resetReaderSettings: () => void;
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  settings: lsGet<AppSettings>('folio-settings', DEFAULT_SETTINGS),

  updateSettings: (updates) => {
    const next = { ...get().settings, ...updates };
    lsSet('folio-settings', next);
    set({ settings: next });
  },

  updateReaderSettings: (updates) => {
    const next = {
      ...get().settings,
      reader: { ...get().settings.reader, ...updates },
    };
    lsSet('folio-settings', next);
    set({ settings: next });
  },

  resetReaderSettings: () => {
    const next = { ...get().settings, reader: DEFAULT_READER };
    lsSet('folio-settings', next);
    set({ settings: next });
  },
}));
