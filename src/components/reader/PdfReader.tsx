import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';
import { useReaderStore } from '../../store/readerStore';
import { useLibraryStore } from '../../store/libraryStore';
import { dbGet } from '../../utils/storage';

interface PdfReaderProps {
  bookId: string;
}

export function PdfReader({ bookId }: PdfReaderProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [pdfDoc, setPdfDoc] = useState<any>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [scale, setScale] = useState(1.2);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const { setLoading: setGlobalLoading, setLocation } = useReaderStore();
  const { saveProgress, getProgress, updateBook } = useLibraryStore();

  useEffect(() => {
    let isMounted = true;
    const loadPdf = async () => {
      try {
        setGlobalLoading(true);
        setLoading(true);

        const record = await dbGet<{ id: string; buffer: ArrayBuffer }>('bookFiles', bookId);
        if (!record) throw new Error('PDF file not found');

        // Dynamically import pdfjs-dist
        const pdfjsLib = await import('pdfjs-dist');
        pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;

        const loadingTask = pdfjsLib.getDocument({ data: record.buffer });
        const pdf = await loadingTask.promise;

        if (!isMounted) return;

        setPdfDoc(pdf);
        setTotalPages(pdf.numPages);

        // Restore progress
        const saved = getProgress(bookId);
        const startPage = saved?.currentLocation ? parseInt(saved.currentLocation, 10) : 1;
        setCurrentPage(Math.max(1, Math.min(startPage, pdf.numPages)));

        setGlobalLoading(false);
        setLoading(false);
      } catch (e: any) {
        if (isMounted) {
          setError(e.message);
          setGlobalLoading(false);
          setLoading(false);
        }
      }
    };
    loadPdf();
    return () => { isMounted = false; };
  }, [bookId]);

  useEffect(() => {
    if (!pdfDoc || !canvasRef.current) return;

    let renderTask: any;
    const render = async () => {
      try {
        const page = await pdfDoc.getPage(currentPage);
        const viewport = page.getViewport({ scale });
        const canvas = canvasRef.current!;
        const ctx = canvas.getContext('2d')!;

        canvas.width = viewport.width;
        canvas.height = viewport.height;

        renderTask = page.render({ canvasContext: ctx, viewport });
        await renderTask.promise;

        // Update progress
        const percentage = currentPage / totalPages;
        setLocation(String(currentPage), `Page ${currentPage}`, percentage);
        saveProgress({
          bookId,
          currentLocation: String(currentPage),
          chapter: `Page ${currentPage}`,
          percentage,
          updatedAt: new Date().toISOString(),
        });
        updateBook(bookId, { lastRead: new Date().toISOString() });
      } catch (e) {
        if ((e as any)?.name !== 'RenderingCancelledException') {
          console.error(e);
        }
      }
    };

    render();
    return () => { if (renderTask) renderTask.cancel(); };
  }, [pdfDoc, currentPage, scale]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight' || e.key === ' ') goNext();
    if (e.key === 'ArrowLeft') goPrev();
  };

  const goNext = () => setCurrentPage((p) => Math.min(p + 1, totalPages));
  const goPrev = () => setCurrentPage((p) => Math.max(p - 1, 1));

  if (error) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gray-900">
        <div className="text-center">
          <div className="text-4xl mb-3">⚠️</div>
          <p className="text-red-400 font-semibold">Failed to load PDF</p>
          <p className="text-gray-500 text-sm mt-1">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div
      className="flex-1 flex flex-col min-h-0 bg-gray-800 outline-none"
      tabIndex={0}
      onKeyDown={handleKeyDown}
    >
      {/* PDF Controls */}
      <div className="bg-gray-900 border-b border-gray-700 px-4 py-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            onClick={goPrev}
            disabled={currentPage <= 1}
            className="p-1.5 rounded text-gray-400 hover:text-white hover:bg-gray-700 disabled:opacity-30 transition-colors"
          >
            <ChevronLeft size={18} />
          </button>
          <span className="text-gray-300 text-sm">
            <input
              type="number"
              value={currentPage}
              onChange={(e) => setCurrentPage(Math.max(1, Math.min(parseInt(e.target.value) || 1, totalPages)))}
              className="w-12 bg-gray-700 text-white text-center rounded px-1 py-0.5 text-sm"
            />
            <span className="ml-1 text-gray-500">/ {totalPages}</span>
          </span>
          <button
            onClick={goNext}
            disabled={currentPage >= totalPages}
            className="p-1.5 rounded text-gray-400 hover:text-white hover:bg-gray-700 disabled:opacity-30 transition-colors"
          >
            <ChevronRight size={18} />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setScale((s) => Math.max(0.5, s - 0.2))}
            className="p-1.5 rounded text-gray-400 hover:text-white hover:bg-gray-700 transition-colors"
          >
            <ZoomOut size={16} />
          </button>
          <span className="text-gray-400 text-xs w-12 text-center">{Math.round(scale * 100)}%</span>
          <button
            onClick={() => setScale((s) => Math.min(3, s + 0.2))}
            className="p-1.5 rounded text-gray-400 hover:text-white hover:bg-gray-700 transition-colors"
          >
            <ZoomIn size={16} />
          </button>
          <button
            onClick={() => setScale(1.2)}
            className="p-1.5 rounded text-gray-400 hover:text-white hover:bg-gray-700 transition-colors"
            title="Reset zoom"
          >
            <RotateCcw size={14} />
          </button>
        </div>
      </div>

      {/* Canvas */}
      <div className="flex-1 overflow-auto flex items-start justify-center p-6">
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <canvas
            ref={canvasRef}
            className="shadow-2xl"
            style={{ maxWidth: '100%' }}
          />
        )}
      </div>

      {/* Progress */}
      {totalPages > 0 && (
        <div className="h-1 bg-gray-700">
          <div
            className="h-full bg-indigo-500 transition-all duration-300"
            style={{ width: `${(currentPage / totalPages) * 100}%` }}
          />
        </div>
      )}
    </div>
  );
}
