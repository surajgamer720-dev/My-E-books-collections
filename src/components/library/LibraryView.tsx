import { useState } from 'react';
import { LayoutGrid, List, Upload, BookOpen } from 'lucide-react';
import { useLibraryStore } from '../../store/libraryStore';
import { useReaderStore } from '../../store/readerStore';
import { SearchBar } from './SearchBar';
import { FilterPanel } from './FilterPanel';
import { BookCard } from './BookCard';
import { BookList } from './BookList';
import { DropZone } from './DropZone';

export function LibraryView() {
  const { viewMode, setViewMode, getFilteredBooks, filter, collections } = useLibraryStore();
  const { openBook } = useReaderStore();
  const [showUpload, setShowUpload] = useState(false);

  const books = getFilteredBooks();
  const activeCollection = collections.find((c) => c.id === filter.collectionId);

  const handleOpenBook = (id: string) => {
    openBook(id);
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-gray-50">
      {/* Top bar */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-gray-900">
              {activeCollection ? activeCollection.name : 'E-Book Library'}
            </h1>
            <p className="text-sm text-gray-500 mt-0.5">
              {books.length} {books.length === 1 ? 'book' : 'books'}
              {activeCollection && ` in this collection`}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <SearchBar />
            <FilterPanel />

            {/* View toggle */}
            <div className="flex items-center bg-gray-100 rounded-lg p-1">
              <button
                className={`p-1.5 rounded-md transition-colors ${
                  viewMode === 'grid' ? 'bg-white shadow text-indigo-600' : 'text-gray-500 hover:text-gray-700'
                }`}
                onClick={() => setViewMode('grid')}
                title="Grid view"
              >
                <LayoutGrid size={16} />
              </button>
              <button
                className={`p-1.5 rounded-md transition-colors ${
                  viewMode === 'list' ? 'bg-white shadow text-indigo-600' : 'text-gray-500 hover:text-gray-700'
                }`}
                onClick={() => setViewMode('list')}
                title="List view"
              >
                <List size={16} />
              </button>
            </div>

            {/* Upload button */}
            <button
              onClick={() => setShowUpload((v) => !v)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-sm ${
                showUpload
                  ? 'bg-indigo-700 text-white'
                  : 'bg-indigo-600 text-white hover:bg-indigo-700'
              }`}
            >
              <Upload size={16} />
              Add Books
            </button>
          </div>
        </div>

        {/* Upload zone */}
        {showUpload && (
          <div className="mt-4 fade-in">
            <DropZone onBooksAdded={(count) => { if (count > 0) setShowUpload(false); }} />
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6">
        {books.length === 0 ? (
          <EmptyState
            hasFilter={!!(filter.search || filter.format !== 'all' || filter.genre || filter.collectionId)}
            onAddBooks={() => setShowUpload(true)}
          />
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {books.map((book) => (
              <BookCard key={book.id} book={book} onOpen={handleOpenBook} />
            ))}
          </div>
        ) : (
          <BookList books={books} onOpen={handleOpenBook} />
        )}
      </div>
    </div>
  );
}

function EmptyState({ hasFilter, onAddBooks }: { hasFilter: boolean; onAddBooks: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center h-full min-h-64 text-center">
      <div className="w-20 h-20 bg-indigo-50 rounded-2xl flex items-center justify-center mb-4">
        <BookOpen size={36} className="text-indigo-400" />
      </div>
      {hasFilter ? (
        <>
          <h3 className="text-lg font-semibold text-gray-700 mb-1">No books found</h3>
          <p className="text-gray-400 text-sm">Try adjusting your search or filters</p>
        </>
      ) : (
        <>
          <h3 className="text-lg font-semibold text-gray-700 mb-1">Your library is empty</h3>
          <p className="text-gray-400 text-sm mb-4">Add your first book to get started</p>
          <button
            onClick={onAddBooks}
            className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-medium shadow-sm"
          >
            <Upload size={18} />
            Add Books
          </button>
        </>
      )}
    </div>
  );
}
