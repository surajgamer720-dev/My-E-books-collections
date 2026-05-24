import { create } from 'zustand';
import type { Annotation } from '../types/annotation';
import { dbGetAll, dbPut, dbDelete } from '../utils/storage';
import { generateId } from '../utils/fileUtils';

interface TOCItem {
  label: string;
  href: string;
  subitems?: TOCItem[];
  depth: number;
}

interface ReaderState {
  openBookId: string | null;
  currentLocation: string;
  currentChapter: string;
  percentage: number;
  navigationTarget: string | null;
  toc: TOCItem[];
  annotations: Annotation[];
  showTOC: boolean;
  showAnnotations: boolean;
  showSettings: boolean;
  isLoading: boolean;

  openBook: (bookId: string) => void;
  closeBook: () => void;
  setLocation: (location: string, chapter: string, percentage: number) => void;
  navigateTo: (href: string) => void;
  clearNavigationTarget: () => void;
  setTOC: (toc: TOCItem[]) => void;
  toggleTOC: () => void;
  toggleAnnotations: () => void;
  toggleSettings: () => void;
  setLoading: (loading: boolean) => void;

  loadAnnotations: (bookId: string) => Promise<void>;
  addAnnotation: (ann: Omit<Annotation, 'id' | 'createdAt'>) => Promise<Annotation>;
  updateAnnotation: (id: string, updates: Partial<Annotation>) => Promise<void>;
  deleteAnnotation: (id: string) => Promise<void>;
}

export const useReaderStore = create<ReaderState>((set, get) => ({
  openBookId: null,
  currentLocation: '',
  currentChapter: '',
  percentage: 0,
  navigationTarget: null,
  toc: [],
  annotations: [],
  showTOC: false,
  showAnnotations: false,
  showSettings: false,
  isLoading: false,

  openBook: (bookId) => set({
    openBookId: bookId,
    currentLocation: '',
    currentChapter: '',
    percentage: 0,
    navigationTarget: null,
    toc: [],
    annotations: [],
    showTOC: false,
    showAnnotations: false,
    showSettings: false,
    isLoading: true,
  }),

  closeBook: () => set({
    openBookId: null,
    currentLocation: '',
    currentChapter: '',
    percentage: 0,
    navigationTarget: null,
    toc: [],
    annotations: [],
    isLoading: false,
  }),

  setLocation: (currentLocation, currentChapter, percentage) =>
    set({ currentLocation, currentChapter, percentage }),

  navigateTo: (navigationTarget) => set({ navigationTarget }),
  clearNavigationTarget: () => set({ navigationTarget: null }),

  setTOC: (toc) => set({ toc }),
  toggleTOC: () => set((s) => ({ showTOC: !s.showTOC, showAnnotations: false, showSettings: false })),
  toggleAnnotations: () => set((s) => ({ showAnnotations: !s.showAnnotations, showTOC: false, showSettings: false })),
  toggleSettings: () => set((s) => ({ showSettings: !s.showSettings, showTOC: false, showAnnotations: false })),
  setLoading: (isLoading) => set({ isLoading }),

  loadAnnotations: async (bookId) => {
    try {
      const all = await dbGetAll<Annotation>('annotations');
      const filtered = all.filter((a) => a.bookId === bookId);
      set({ annotations: filtered });
    } catch (e) {
      console.error(e);
    }
  },

  addAnnotation: async (annData) => {
    const ann: Annotation = {
      ...annData,
      id: generateId(),
      createdAt: new Date().toISOString(),
    };
    await dbPut('annotations', ann);
    set((s) => ({ annotations: [...s.annotations, ann] }));
    return ann;
  },

  updateAnnotation: async (id, updates) => {
    const ann = get().annotations.find((a) => a.id === id);
    if (!ann) return;
    const updated = { ...ann, ...updates };
    await dbPut('annotations', updated);
    set((s) => ({ annotations: s.annotations.map((a) => (a.id === id ? updated : a)) }));
  },

  deleteAnnotation: async (id) => {
    await dbDelete('annotations', id);
    set((s) => ({ annotations: s.annotations.filter((a) => a.id !== id) }));
  },
}));

export type { TOCItem };
