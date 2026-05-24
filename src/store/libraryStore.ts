import { create } from 'zustand';
import type { Book, Collection, ReadingProgress, LibraryFilter, ViewMode } from '../types/book';
import { dbGetAll, dbPut, dbDelete } from '../utils/storage';
import { generateId } from '../utils/fileUtils';

interface LibraryState {
  books: Book[];
  collections: Collection[];
  progress: Record<string, ReadingProgress>;
  filter: LibraryFilter;
  viewMode: ViewMode;
  selectedBookId: string | null;
  isLoading: boolean;

  // Actions
  loadLibrary: () => Promise<void>;
  addBook: (book: Omit<Book, 'id' | 'dateAdded'>, fileBuffer: ArrayBuffer) => Promise<Book>;
  removeBook: (id: string) => Promise<void>;
  updateBook: (id: string, updates: Partial<Book>) => Promise<void>;
  setFilter: (filter: Partial<LibraryFilter>) => void;
  setViewMode: (mode: ViewMode) => void;
  setSelectedBook: (id: string | null) => void;

  // Collections
  createCollection: (name: string, description?: string, color?: string) => Promise<Collection>;
  updateCollection: (id: string, updates: Partial<Collection>) => Promise<void>;
  deleteCollection: (id: string) => Promise<void>;
  addBookToCollection: (collectionId: string, bookId: string) => Promise<void>;
  removeBookFromCollection: (collectionId: string, bookId: string) => Promise<void>;

  // Progress
  saveProgress: (progress: ReadingProgress) => Promise<void>;
  getProgress: (bookId: string) => ReadingProgress | undefined;

  // Filtered books getter
  getFilteredBooks: () => Book[];
}

const DEFAULT_FILTER: LibraryFilter = {
  search: '',
  format: 'all',
  genre: '',
  collectionId: null,
  sortField: 'dateAdded',
  sortOrder: 'desc',
};

const COLLECTION_COLORS = ['#6366f1', '#ec4899', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6'];

export const useLibraryStore = create<LibraryState>((set, get) => ({
  books: [],
  collections: [],
  progress: {},
  filter: DEFAULT_FILTER,
  viewMode: 'grid',
  selectedBookId: null,
  isLoading: false,

  loadLibrary: async () => {
    set({ isLoading: true });
    try {
      const [books, collections, progressList] = await Promise.all([
        dbGetAll<Book>('books'),
        dbGetAll<Collection>('collections'),
        dbGetAll<ReadingProgress>('progress'),
      ]);
      const progress: Record<string, ReadingProgress> = {};
      for (const p of progressList) progress[p.bookId] = p;
      set({ books, collections, progress, isLoading: false });
    } catch (e) {
      console.error('Failed to load library', e);
      set({ isLoading: false });
    }
  },

  addBook: async (bookData, fileBuffer) => {
    const id = generateId();
    const book: Book = {
      ...bookData,
      id,
      dateAdded: new Date().toISOString(),
    };
    await dbPut('books', book);
    await dbPut('bookFiles', { id, buffer: fileBuffer });
    set((s) => ({ books: [...s.books, book] }));
    return book;
  },

  removeBook: async (id) => {
    await dbDelete('books', id);
    await dbDelete('bookFiles', id);
    await dbDelete('progress', id);
    set((s) => ({
      books: s.books.filter((b) => b.id !== id),
      collections: s.collections.map((c) => ({
        ...c,
        bookIds: c.bookIds.filter((bid) => bid !== id),
      })),
      selectedBookId: s.selectedBookId === id ? null : s.selectedBookId,
    }));
  },

  updateBook: async (id, updates) => {
    const book = get().books.find((b) => b.id === id);
    if (!book) return;
    const updated = { ...book, ...updates };
    await dbPut('books', updated);
    set((s) => ({ books: s.books.map((b) => (b.id === id ? updated : b)) }));
  },

  setFilter: (filter) => set((s) => ({ filter: { ...s.filter, ...filter } })),
  setViewMode: (viewMode) => set({ viewMode }),
  setSelectedBook: (selectedBookId) => set({ selectedBookId }),

  createCollection: async (name, description = '', color) => {
    const colors = COLLECTION_COLORS;
    const id = generateId();
    const col: Collection = {
      id,
      name,
      description,
      bookIds: [],
      createdAt: new Date().toISOString(),
      color: color || colors[Math.floor(Math.random() * colors.length)],
    };
    await dbPut('collections', col);
    set((s) => ({ collections: [...s.collections, col] }));
    return col;
  },

  updateCollection: async (id, updates) => {
    const col = get().collections.find((c) => c.id === id);
    if (!col) return;
    const updated = { ...col, ...updates };
    await dbPut('collections', updated);
    set((s) => ({
      collections: s.collections.map((c) => (c.id === id ? updated : c)),
    }));
  },

  deleteCollection: async (id) => {
    await dbDelete('collections', id);
    set((s) => ({ collections: s.collections.filter((c) => c.id !== id) }));
  },

  addBookToCollection: async (collectionId, bookId) => {
    const col = get().collections.find((c) => c.id === collectionId);
    if (!col || col.bookIds.includes(bookId)) return;
    await get().updateCollection(collectionId, { bookIds: [...col.bookIds, bookId] });
  },

  removeBookFromCollection: async (collectionId, bookId) => {
    const col = get().collections.find((c) => c.id === collectionId);
    if (!col) return;
    await get().updateCollection(collectionId, {
      bookIds: col.bookIds.filter((id) => id !== bookId),
    });
  },

  saveProgress: async (progress) => {
    await dbPut('progress', progress);
    set((s) => ({ progress: { ...s.progress, [progress.bookId]: progress } }));
  },

  getProgress: (bookId) => get().progress[bookId],

  getFilteredBooks: () => {
    const { books, collections, filter } = get();
    let result = [...books];

    // Collection filter
    if (filter.collectionId) {
      const col = collections.find((c) => c.id === filter.collectionId);
      if (col) result = result.filter((b) => col.bookIds.includes(b.id));
    }

    // Format filter
    if (filter.format !== 'all') {
      result = result.filter((b) => b.format === filter.format);
    }

    // Genre filter
    if (filter.genre) {
      result = result.filter((b) =>
        b.genre.toLowerCase().includes(filter.genre.toLowerCase())
      );
    }

    // Search
    if (filter.search) {
      const q = filter.search.toLowerCase();
      result = result.filter(
        (b) =>
          b.title.toLowerCase().includes(q) ||
          b.author.toLowerCase().includes(q) ||
          b.tags.some((t) => t.toLowerCase().includes(q))
      );
    }

    // Sort
    result.sort((a, b) => {
      let av: string, bv: string;
      switch (filter.sortField) {
        case 'title': av = a.title; bv = b.title; break;
        case 'author': av = a.author; bv = b.author; break;
        case 'lastRead': av = a.lastRead ?? ''; bv = b.lastRead ?? ''; break;
        case 'format': av = a.format; bv = b.format; break;
        default: av = a.dateAdded; bv = b.dateAdded;
      }
      const cmp = av.localeCompare(bv);
      return filter.sortOrder === 'asc' ? cmp : -cmp;
    });

    return result;
  },
}));
