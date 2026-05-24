import { useEffect, useState } from 'react';
import { useLibraryStore } from './store/libraryStore';
import { useReaderStore } from './store/readerStore';
import { Sidebar } from './components/layout/Sidebar';
import { LibraryView } from './components/library/LibraryView';
import { ReaderView } from './components/reader/ReaderView';
import { SettingsView } from './components/settings/SettingsView';

type NavSection = 'library' | 'collections' | 'settings';

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('library');
  const { loadLibrary, isLoading } = useLibraryStore();
  const { openBookId } = useReaderStore();

  useEffect(() => {
    loadLibrary();
  }, []);

  if (isLoading) {
    return (
      <div className="fixed inset-0 flex flex-col items-center justify-center bg-gray-900">
        <div className="space-y-4 text-center">
          <div className="w-16 h-16 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl flex items-center justify-center mx-auto shadow-xl shadow-indigo-900/40">
            <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
            </svg>
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">E-Book Library</h1>
            <p className="text-gray-400 text-sm mt-1">Loading your library...</p>
          </div>
          <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto" />
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex overflow-hidden bg-gray-50">
      {/* Sidebar */}
      {!openBookId && (
        <Sidebar activeSection={activeSection} onNavigate={setActiveSection} />
      )}

      {/* Main content */}
      <main className="flex-1 flex flex-col min-w-0">
        {activeSection === 'library' && <LibraryView />}
        {activeSection === 'settings' && <SettingsView />}
      </main>

      {/* Reader overlay */}
      {openBookId && <ReaderView />}
    </div>
  );
}
