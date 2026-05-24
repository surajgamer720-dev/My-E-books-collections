export type BookFormat = 'epub' | 'pdf' | 'txt' | 'mobi' | 'fb2';

export interface Book {
  id: string;
  title: string;
  author: string;
  description: string;
  coverUrl: string | null;
  fileSize: number;
  format: BookFormat;
  genre: string;
  tags: string[];
  series: string;
  dateAdded: string;
  lastRead: string | null;
  totalPages?: number;
}

export interface ReadingProgress {
  bookId: string;
  currentLocation: string;
  chapter: string;
  percentage: number;
  updatedAt: string;
}

export interface Collection {
  id: string;
  name: string;
  description: string;
  bookIds: string[];
  createdAt: string;
  color: string;
}

export type SortField = 'title' | 'author' | 'dateAdded' | 'lastRead' | 'format';
export type SortOrder = 'asc' | 'desc';
export type ViewMode = 'grid' | 'list';

export interface LibraryFilter {
  search: string;
  format: BookFormat | 'all';
  genre: string;
  collectionId: string | null;
  sortField: SortField;
  sortOrder: SortOrder;
}
