import { useSettingsStore } from '../../store/settingsStore';
import { useLibraryStore } from '../../store/libraryStore';
import { Database, BookOpen, LayoutGrid, List, Info } from 'lucide-react';
import { formatFileSize } from '../../utils/fileUtils';

export function SettingsView() {
  const { settings, updateSettings } = useSettingsStore();
  const { books } = useLibraryStore();

  const totalSize = books.reduce((acc, b) => acc + b.fileSize, 0);
  const formatCount = books.reduce<Record<string, number>>((acc, b) => {
    acc[b.format] = (acc[b.format] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="flex-1 bg-gray-50 overflow-y-auto">
      <div className="max-w-2xl mx-auto p-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Settings</h1>

        <div className="space-y-6">
          {/* Library */}
          <SettingsCard
            icon={<LayoutGrid size={20} className="text-indigo-600" />}
            title="Library"
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-700">Default View</p>
                  <p className="text-xs text-gray-500">Choose how books are displayed by default</p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => updateSettings({ defaultView: 'grid' })}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm border transition-all ${
                      settings.defaultView === 'grid'
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <LayoutGrid size={14} /> Grid
                  </button>
                  <button
                    onClick={() => updateSettings({ defaultView: 'list' })}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm border transition-all ${
                      settings.defaultView === 'list'
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <List size={14} /> List
                  </button>
                </div>
              </div>
            </div>
          </SettingsCard>

          {/* Reading */}
          <SettingsCard
            icon={<BookOpen size={20} className="text-indigo-600" />}
            title="Reading"
          >
            <div className="space-y-4">
              <ToggleSetting
                label="Auto-save Progress"
                description="Automatically save your reading position"
                value={settings.autoSaveProgress}
                onChange={(v) => updateSettings({ autoSaveProgress: v })}
              />
            </div>
          </SettingsCard>

          {/* Library Stats */}
          <SettingsCard
            icon={<Database size={20} className="text-indigo-600" />}
            title="Library Statistics"
          >
            <div className="grid grid-cols-2 gap-4">
              <StatItem label="Total Books" value={String(books.length)} />
              <StatItem label="Total Size" value={formatFileSize(totalSize)} />
              {Object.entries(formatCount).map(([format, count]) => (
                <StatItem key={format} label={format.toUpperCase()} value={String(count)} />
              ))}
            </div>
          </SettingsCard>

          {/* About */}
          <SettingsCard
            icon={<Info size={20} className="text-indigo-600" />}
            title="About E-Book Library"
          >
            <div className="space-y-2">
              <p className="text-sm text-gray-600">
                <strong>E-Book Library</strong> is a beautiful, privacy-first e-book reader. All your books and data
                stay in your browser — nothing is sent to any server.
              </p>
              <div className="flex gap-4 mt-3">
                <div>
                  <p className="text-xs text-gray-500">Version</p>
                  <p className="text-sm font-medium text-gray-700">1.0.0</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Storage</p>
                  <p className="text-sm font-medium text-gray-700">IndexedDB (local)</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Formats</p>
                  <p className="text-sm font-medium text-gray-700">EPUB, PDF, TXT, MOBI, FB2</p>
                </div>
              </div>
            </div>
          </SettingsCard>
        </div>
      </div>
    </div>
  );
}

function SettingsCard({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      <div className="flex items-center gap-3 px-5 py-4 border-b border-gray-100">
        {icon}
        <h2 className="font-semibold text-gray-900">{title}</h2>
      </div>
      <div className="px-5 py-4">{children}</div>
    </div>
  );
}

function ToggleSetting({ label, description, value, onChange }: {
  label: string;
  description: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm font-medium text-gray-700">{label}</p>
        <p className="text-xs text-gray-500">{description}</p>
      </div>
      <button
        onClick={() => onChange(!value)}
        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
          value ? 'bg-indigo-600' : 'bg-gray-200'
        }`}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
            value ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </button>
    </div>
  );
}

function StatItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-gray-50 rounded-lg p-3">
      <p className="text-xs text-gray-500 mb-1">{label}</p>
      <p className="text-lg font-bold text-gray-900">{value}</p>
    </div>
  );
}
