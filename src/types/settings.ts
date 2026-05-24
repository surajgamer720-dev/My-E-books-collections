export type ReaderTheme = 'light' | 'dark' | 'sepia' | 'contrast';
export type FontFamily = 'serif' | 'sans-serif' | 'monospace' | 'georgia' | 'palatino';
export type FlowMode = 'paginated' | 'scrolled';

export interface ReaderSettings {
  theme: ReaderTheme;
  fontFamily: FontFamily;
  fontSize: number;        // 12-32
  lineHeight: number;      // 1.2-2.5
  letterSpacing: number;   // 0-5
  marginH: number;         // 0-20 (percent)
  flowMode: FlowMode;
}

export interface AppSettings {
  defaultView: 'grid' | 'list';
  accentColor: string;
  autoSaveProgress: boolean;
  reader: ReaderSettings;
}
