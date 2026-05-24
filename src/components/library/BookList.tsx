import { BookOpen, Trash2, Clock } from 'lucide-react';
import type { Book } from '../../types/book';
import { useLibraryStore } from '../../store/libraryStore';
import { formatDate, formatFileSize, getFormatBg } from '../../utils/fileUtils';

interface BookListProps {
  books: Book[];
  onOpen: (id: string) => void;
}

const COVER_GRADIENTS = [
  'from-indigo-400 to-purple-600',
  'from-rose-400 to-pink-600',
  'from-amber-400 to-orange-600',
  'from-teal-400 to-cyan-600',
  'from-emerald-400 to-green-600',
  'from-blue-400 to-indigo-600',
];

export function BookList({ books, onOpen }: BookListProps) {
  const { removeBook, progress } = useLibraryStore();

  return (
    <div className="space-y-2">
      {books.map((book) => {
        const bookProgress = progress[book.id];
        const gradientIndex = book.title.charCodeAt(0) % COVER_GRADIENTS.length;
        const gradient = COVER_GRADIENTS[gradientIndex];

        return (
          <div
            key={book.id}
            className="group flex items-center gap-4 bg-white rounded-xl p-3 border border-gray-100 hover:border-gray-200 hover:shadow-sm transition-all cursor-pointer fade-in"
            onClick={() => onOpen(book.id)}
          >
            {/* Mini cover */}
            <div className="w-12 h-16 rounded-lg overflow-hidden shrink-0 shadow-sm">
              {book.coverUrl ? (
                <img src={book.coverUrl} alt={book.title} className="w-full h-full object-cover" />
              ) : (
                <div className={`w-full h-full bg-gradient-to-br ${gradient} flex items-center justify-center`}>
                  <BookOpen size={18} className="text-white/60" />
                </div>
              )}
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="font-semibold text-gray-900 text-sm truncate">{book.title}</h3>
                  <p className="text-gray-500 text-xs">{book.author || 'Unknown Author'}</p>
                </div>
                <span className={`text-xs font-bold px-1.5 py-0.5 rounded uppercase shrink-0 ${getFormatBg(book.format)}`}>
                  {book.format}
                </span>
              </div>

              <div className="flex items-center gap-4 mt-1.5">
                {book.genre && (
                  <span className="text-xs text-gray-400">{book.genre}</span>
                )}
                <span className="text-xs text-gray-400">{formatFileSize(book.fileSize)}</span>
                <span className="text-xs text-gray-400">Added {formatDate(book.dateAdded)}</span>
                {bookProgress && bookProgress.percentage > 0 && (
                  <span className="flex items-center gap-1 text-xs text-indigo-600">
                    <Clock size={11} />
                    {Math.round(bookProgress.percentage * 100)}%
                  </span>
                )}
              </div>

              {/* Progress bar */}
              {bookProgress && bookProgress.percentage > 0 && (
                <div className="mt-2 h-1 bg-gray-100 rounded-full overflow-hidden w-48">
                  <div
                    className="h-full bg-indigo-400 rounded-full"
                    style={{ width: `${bookProgress.percentage * 100}%` }}
                  />
                </div>
              )}
            </div>

            {/* Delete */}
            <button
              className="opacity-0 group-hover:opacity-100 p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
              onClick={(e) => { e.stopPropagation(); removeBook(book.id); }}
            >
              <Trash2 size={16} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
