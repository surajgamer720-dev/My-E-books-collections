import { Search, X } from 'lucide-react';
import { useLibraryStore } from '../../store/libraryStore';

export function SearchBar() {
  const { filter, setFilter } = useLibraryStore();

  return (
    <div className="relative flex-1 max-w-sm">
      <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
      <input
        type="text"
        value={filter.search}
        onChange={(e) => setFilter({ search: e.target.value })}
        placeholder="Search books, authors..."
        className="w-full pl-9 pr-8 py-2 text-sm bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400 placeholder-gray-400 transition-all"
      />
      {filter.search && (
        <button
          onClick={() => setFilter({ search: '' })}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
        >
          <X size={14} />
        </button>
      )}
    </div>
  );
}
