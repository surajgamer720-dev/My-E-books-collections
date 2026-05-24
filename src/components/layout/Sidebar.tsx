import React, { useState } from 'react';
import {
  BookOpen, Library, Settings, Plus, ChevronDown,
  ChevronRight, Trash2, X, Check
} from 'lucide-react';
import { useLibraryStore } from '../../store/libraryStore';
import { useReaderStore } from '../../store/readerStore';

type NavSection = 'library' | 'collections' | 'settings';

interface SidebarProps {
  activeSection: NavSection;
  onNavigate: (section: NavSection) => void;
}

export function Sidebar({ activeSection, onNavigate }: SidebarProps) {
  const { collections, filter, setFilter, createCollection, deleteCollection } = useLibraryStore();
  const { openBookId } = useReaderStore();
  const [collectionsOpen, setCollectionsOpen] = useState(true);
  const [newColName, setNewColName] = useState('');
  const [creatingCol, setCreatingCol] = useState(false);

  const handleCreateCollection = async () => {
    if (!newColName.trim()) return;
    await createCollection(newColName.trim());
    setNewColName('');
    setCreatingCol(false);
  };

  if (openBookId) return null;

  return (
    <aside className="w-60 shrink-0 bg-gray-900 text-gray-200 flex flex-col h-full">
      {/* Logo */}
      <div className="px-5 py-5 flex items-center gap-3 border-b border-gray-800">
        <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg flex items-center justify-center shadow-lg">
          <BookOpen size={16} className="text-white" />
        </div>
        <span className="text-white font-bold text-lg tracking-tight">E-Book Library</span>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        <NavItem
          icon={<Library size={16} />}
          label="Library"
          active={activeSection === 'library' && !filter.collectionId}
          onClick={() => { onNavigate('library'); setFilter({ collectionId: null }); }}
        />

        {/* Collections section */}
        <div className="mt-4">
          <button
            className="w-full flex items-center justify-between px-2 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider hover:text-gray-400 transition-colors"
            onClick={() => setCollectionsOpen((v) => !v)}
          >
            <span>Collections</span>
            {collectionsOpen ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
          </button>

          {collectionsOpen && (
            <div className="mt-1 space-y-0.5">
              {collections.map((col) => (
                <div
                  key={col.id}
                  className={`group flex items-center gap-2 px-2 py-2 rounded-lg cursor-pointer transition-colors ${
                    filter.collectionId === col.id
                      ? 'bg-gray-700 text-white'
                      : 'text-gray-400 hover:bg-gray-800 hover:text-gray-200'
                  }`}
                  onClick={() => { onNavigate('library'); setFilter({ collectionId: col.id }); }}
                >
                  <div
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: col.color }}
                  />
                  <span className="flex-1 text-sm truncate">{col.name}</span>
                  <span className="text-xs text-gray-600">{col.bookIds.length}</span>
                  <button
                    className="opacity-0 group-hover:opacity-100 text-gray-600 hover:text-red-400 transition-all"
                    onClick={(e) => { e.stopPropagation(); deleteCollection(col.id); }}
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ))}

              {/* New collection */}
              {creatingCol ? (
                <div className="flex items-center gap-1 px-2 py-1">
                  <input
                    autoFocus
                    value={newColName}
                    onChange={(e) => setNewColName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleCreateCollection();
                      if (e.key === 'Escape') setCreatingCol(false);
                    }}
                    placeholder="Collection name..."
                    className="flex-1 bg-gray-800 text-gray-200 text-sm rounded px-2 py-1 outline-none border border-gray-700 focus:border-indigo-500"
                  />
                  <button onClick={handleCreateCollection} className="text-indigo-400 hover:text-indigo-300">
                    <Check size={14} />
                  </button>
                  <button onClick={() => setCreatingCol(false)} className="text-gray-600 hover:text-gray-400">
                    <X size={14} />
                  </button>
                </div>
              ) : (
                <button
                  className="flex items-center gap-2 px-2 py-1.5 text-gray-600 hover:text-indigo-400 text-sm transition-colors w-full"
                  onClick={() => setCreatingCol(true)}
                >
                  <Plus size={14} />
                  <span>New collection</span>
                </button>
              )}
            </div>
          )}
        </div>
      </nav>

      {/* Bottom nav */}
      <div className="border-t border-gray-800 p-3">
        <NavItem
          icon={<Settings size={16} />}
          label="Settings"
          active={activeSection === 'settings'}
          onClick={() => onNavigate('settings')}
        />
      </div>
    </aside>
  );
}

function NavItem({
  icon, label, active, onClick
}: {
  icon: React.ReactNode;
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
        active
          ? 'bg-indigo-600 text-white shadow-sm'
          : 'text-gray-400 hover:bg-gray-800 hover:text-gray-200'
      }`}
      onClick={onClick}
    >
      {icon}
      {label}
    </button>
  );
}
