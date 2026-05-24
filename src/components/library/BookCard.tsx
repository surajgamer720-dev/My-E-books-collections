import { useState } from 'react';
import { BookOpen, Trash2, MoreVertical, Clock, FolderPlus } from 'lucide-react';
import type { Book } from '../../types/book';
import { useLibraryStore } from '../../store/libraryStore';
import { getFormatBg } from '../../utils/fileUtils';

interface BookCardProps {
  book: Book;
  onOpen: (id: string) => void;
}

export function BookCard({ book, onOpen }: BookCardProps) {
  const { removeBook, collections, addBookToCollection, progress } = useLibraryStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const [showColMenu, setShowColMenu] = useState(false);

  const bookProgress = progress[book.id];

  const COVER_GRADIENTS = [
    'from-indigo-400 to-purple-600',
    'from-rose-400 to-pink-600',
    'from-amber-400 to-orange-600',
    'from-teal-400 to-cyan-600',
    'from-emerald-400 to-green-600',
    'from-blue-400 to-indigo-600',
    'from-violet-400 to-purple-600',
    'from-fuchsia-400 to-pink-600',
  ];
  const gradientIndex = book.title.charCodeAt(0) % COVER_GRADIENTS.length;
  const gradient = COVER_GRADIENTS[gradientIndex];

  return (
    <div className="group relative bg-white rounded-xl overflow-hidden shadow-sm border border-gray-100 hover:shadow-md hover:border-gray-200 transition-all duration-200 cursor-pointer fade-in">
      {/* Cover */}
      <div
        className="relative aspect-[2/3] overflow-hidden"
        onClick={() => onOpen(book.id)}
      >
        {book.coverUrl ? (
          <img
            src={book.coverUrl}
            alt={book.title}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className={`w-full h-full bg-gradient-to-br ${gradient} flex flex-col items-center justify-center p-4`}>
            <BookOpen size={32} className="text-white/60 mb-3" />
            <p className="text-white text-sm font-semibold text-center leading-tight line-clamp-3">
              {book.title}
            </p>
            {book.author && (
              <p className="text-white/70 text-xs mt-1 text-center">{book.author}</p>
            )}
          </div>
        )}

        {/* Progress overlay */}
        {bookProgress && bookProgress.percentage > 0 && (
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-black/20">
            <div
              className="h-full bg-indigo-400"
              style={{ width: `${bookProgress.percentage * 100}%` }}
            />
          </div>
        )}

        {/* Format badge */}
        <div className="absolute top-2 left-2">
          <span className={`text-xs font-bold px-1.5 py-0.5 rounded uppercase ${getFormatBg(book.format)} shadow-sm`}>
            {book.format}
          </span>
        </div>

        {/* Hover overlay */}
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors flex items-center justify-center">
          <div className="opacity-0 group-hover:opacity-100 transition-opacity">
            <div className="bg-white/90 backdrop-blur rounded-full p-3 shadow-lg">
              <BookOpen size={20} className="text-indigo-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Info */}
      <div className="p-3">
        <h3
          className="font-semibold text-gray-900 text-sm leading-tight line-clamp-2 mb-0.5"
          onClick={() => onOpen(book.id)}
        >
          {book.title}
        </h3>
        <p className="text-gray-500 text-xs truncate">{book.author || 'Unknown Author'}</p>

        {bookProgress && bookProgress.percentage > 0 && (
          <div className="mt-2 flex items-center gap-1 text-xs text-indigo-600">
            <Clock size={11} />
            <span>{Math.round(bookProgress.percentage * 100)}% read</span>
          </div>
        )}
      </div>

      {/* Menu button */}
      <button
        className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 bg-white/90 backdrop-blur rounded-full p-1 shadow transition-opacity z-10"
        onClick={(e) => { e.stopPropagation(); setMenuOpen((v) => !v); setShowColMenu(false); }}
      >
        <MoreVertical size={14} className="text-gray-600" />
      </button>

      {/* Context menu */}
      {menuOpen && (
        <>
          <div className="fixed inset-0 z-20" onClick={() => setMenuOpen(false)} />
          <div className="absolute top-8 right-2 z-30 bg-white rounded-lg shadow-xl border border-gray-100 py-1 w-44 fade-in">
            <button
              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
              onClick={() => { onOpen(book.id); setMenuOpen(false); }}
            >
              <BookOpen size={14} /> Open
            </button>
            <button
              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
              onClick={() => { setShowColMenu(true); }}
            >
              <FolderPlus size={14} /> Add to collection
            </button>
            <div className="border-t border-gray-100 my-1" />
            <button
              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50"
              onClick={() => { removeBook(book.id); setMenuOpen(false); }}
            >
              <Trash2 size={14} /> Remove
            </button>
          </div>
          {showColMenu && (
            <div className="absolute top-8 right-46 z-30 bg-white rounded-lg shadow-xl border border-gray-100 py-1 w-44 fade-in" style={{ right: '176px', top: '32px' }}>
              {collections.length === 0 && (
                <p className="px-3 py-2 text-xs text-gray-500">No collections yet</p>
              )}
              {collections.map((col) => (
                <button
                  key={col.id}
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
                  onClick={() => {
                    addBookToCollection(col.id, book.id);
                    setMenuOpen(false);
                    setShowColMenu(false);
                  }}
                >
                  <div className="w-2 h-2 rounded-full" style={{ backgroundColor: col.color }} />
                  {col.name}
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
