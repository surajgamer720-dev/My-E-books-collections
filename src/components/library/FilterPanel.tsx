import { ArrowUpDown, ChevronDown } from 'lucide-react';
import { useLibraryStore } from '../../store/libraryStore';
import type { BookFormat, SortField } from '../../types/book';

const FORMATS: { value: BookFormat | 'all'; label: string }[] = [
  { value: 'all', label: 'All Formats' },
  { value: 'epub', label: 'EPUB' },
  { value: 'pdf', label: 'PDF' },
  { value: 'txt', label: 'TXT' },
  { value: 'mobi', label: 'MOBI' },
  { value: 'fb2', label: 'FB2' },
];

const SORT_OPTIONS: { value: SortField; label: string }[] = [
  { value: 'dateAdded', label: 'Date Added' },
  { value: 'title', label: 'Title' },
  { value: 'author', label: 'Author' },
  { value: 'lastRead', label: 'Last Read' },
  { value: 'format', label: 'Format' },
];

export function FilterPanel() {
  const { filter, setFilter, books } = useLibraryStore();

  const genres = [...new Set(books.map((b) => b.genre).filter(Boolean))];

  return (
    <div className="flex items-center gap-2 flex-wrap">
      {/* Format filter */}
      <div className="relative">
        <select
          value={filter.format}
          onChange={(e) => setFilter({ format: e.target.value as BookFormat | 'all' })}
          className="appearance-none pl-3 pr-8 py-2 text-sm bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400 text-gray-700 cursor-pointer"
        >
          {FORMATS.map((f) => (
            <option key={f.value} value={f.value}>{f.label}</option>
          ))}
        </select>
        <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
      </div>

      {/* Genre filter */}
      {genres.length > 0 && (
        <div className="relative">
          <select
            value={filter.genre}
            onChange={(e) => setFilter({ genre: e.target.value })}
            className="appearance-none pl-3 pr-8 py-2 text-sm bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400 text-gray-700 cursor-pointer"
          >
            <option value="">All Genres</option>
            {genres.map((g) => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>
          <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
        </div>
      )}

      {/* Sort */}
      <div className="relative">
        <select
          value={filter.sortField}
          onChange={(e) => setFilter({ sortField: e.target.value as SortField })}
          className="appearance-none pl-3 pr-8 py-2 text-sm bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400 text-gray-700 cursor-pointer"
        >
          {SORT_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>Sort: {o.label}</option>
          ))}
        </select>
        <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
      </div>

      {/* Sort order toggle */}
      <button
        onClick={() => setFilter({ sortOrder: filter.sortOrder === 'asc' ? 'desc' : 'asc' })}
        className="flex items-center gap-1.5 px-3 py-2 text-sm bg-white border border-gray-200 rounded-lg hover:border-gray-300 text-gray-700 transition-colors"
        title={filter.sortOrder === 'asc' ? 'Ascending' : 'Descending'}
      >
        <ArrowUpDown size={14} />
        <span className="text-xs font-medium">{filter.sortOrder === 'asc' ? 'A→Z' : 'Z→A'}</span>
      </button>
    </div>
  );
}
