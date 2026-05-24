import { useState, useCallback, useRef } from 'react';
import { Upload, BookOpen } from 'lucide-react';
import { useLibraryStore } from '../../store/libraryStore';
import { getFormat, readFileAsArrayBuffer } from '../../utils/fileUtils';
import type { Book, BookFormat } from '../../types/book';

const ACCEPTED_FORMATS = '.epub,.pdf,.txt,.mobi,.fb2';

async function blobUrlToDataUrl(url: string | null): Promise<string | null> {
  if (!url) return null;
  try {
    const blob = await fetch(url).then((res) => res.blob());
    return await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

async function extractEpubMetadata(buffer: ArrayBuffer): Promise<Partial<Book>> {
  try {
    // Try to extract title/author from EPUB's container.xml
    const { default: Epub } = await import('epubjs');
    const book = Epub(buffer.slice(0));
    await book.ready;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const metadata = (book as any).package?.metadata ?? {};
    const coverUrl = await blobUrlToDataUrl(await book.coverUrl().catch(() => null));

    book.destroy();

    return {
      title: metadata.title || '',
      author: metadata.creator || '',
      description: metadata.description || '',
      genre: metadata.subject || '',
      coverUrl: coverUrl || null,
    };
  } catch {
    return {};
  }
}

async function extractPdfFirstPageCover(buffer: ArrayBuffer): Promise<string | null> {
  try {
    const pdfjsLib = await import('pdfjs-dist');
    pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
      'pdfjs-dist/build/pdf.worker.min.mjs',
      import.meta.url
    ).toString();

    const pdf = await pdfjsLib.getDocument({ data: buffer.slice(0) }).promise;
    const page = await pdf.getPage(1);
    const baseViewport = page.getViewport({ scale: 1 });
    const scale = Math.min(1.6, 360 / baseViewport.width);
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');

    if (!context) {
      pdf.destroy();
      return null;
    }

    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);

    await page.render({ canvasContext: context, viewport }).promise;
    const coverUrl = canvas.toDataURL('image/jpeg', 0.86);
    pdf.destroy();
    return coverUrl;
  } catch (error) {
    console.warn('Failed to generate PDF cover preview', error);
    return null;
  }
}

interface DropZoneProps {
  onBooksAdded?: (count: number) => void;
}

export function DropZone({ onBooksAdded }: DropZoneProps) {
  const { addBook } = useLibraryStore();
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processFiles = useCallback(async (files: File[]) => {
    const validFiles = files.filter((f) => {
      const ext = f.name.split('.').pop()?.toLowerCase();
      return ['epub', 'pdf', 'txt', 'mobi', 'fb2'].includes(ext ?? '');
    });

    if (validFiles.length === 0) return;

    setIsProcessing(true);
    setProgress({ current: 0, total: validFiles.length });
    let added = 0;

    for (let i = 0; i < validFiles.length; i++) {
      const file = validFiles[i];
      setProgress({ current: i + 1, total: validFiles.length });

      try {
        const buffer = await readFileAsArrayBuffer(file);
        const format = getFormat(file.name);
        const baseName = file.name.replace(/\.[^.]+$/, '');

        let metadata: Partial<Book> = {
          title: baseName,
          author: '',
          description: '',
          genre: '',
          coverUrl: null,
        };

        if (format === 'epub') {
          const epubMeta = await extractEpubMetadata(buffer);
          metadata = { ...metadata, ...epubMeta };
          if (!metadata.title) metadata.title = baseName;
        } else if (format === 'pdf') {
          metadata.coverUrl = await extractPdfFirstPageCover(buffer);
        }

        await addBook(
          {
            title: metadata.title || baseName,
            author: metadata.author || '',
            description: metadata.description || '',
            coverUrl: metadata.coverUrl || null,
            fileSize: file.size,
            format: format as BookFormat,
            genre: metadata.genre || '',
            tags: [],
            series: '',
            lastRead: null,
          },
          buffer
        );
        added++;
      } catch (e) {
        console.error(`Failed to add ${file.name}:`, e);
      }
    }

    setIsProcessing(false);
    setProgress(null);
    onBooksAdded?.(added);
  }, [addBook, onBooksAdded]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = Array.from(e.dataTransfer.files);
    processFiles(files);
  }, [processFiles]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    processFiles(files);
    e.target.value = '';
  }, [processFiles]);

  return (
    <div
      className={`relative border-2 border-dashed rounded-2xl p-8 text-center transition-all duration-200 ${
        isDragging
          ? 'border-indigo-500 bg-indigo-50/50 scale-[1.01]'
          : 'border-gray-200 bg-gray-50/50 hover:border-gray-300'
      }`}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept={ACCEPTED_FORMATS}
        multiple
        onChange={handleFileInput}
        className="hidden"
      />

      {isProcessing ? (
        <div className="space-y-3">
          <div className="w-12 h-12 mx-auto bg-indigo-100 rounded-full flex items-center justify-center">
            <BookOpen size={24} className="text-indigo-600 animate-pulse" />
          </div>
          <p className="text-sm font-medium text-gray-700">
            Processing {progress?.current} of {progress?.total} books...
          </p>
          <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden max-w-xs mx-auto">
            <div
              className="h-full bg-indigo-500 rounded-full transition-all duration-300"
              style={{ width: `${((progress?.current ?? 0) / (progress?.total ?? 1)) * 100}%` }}
            />
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className={`w-12 h-12 mx-auto rounded-full flex items-center justify-center transition-colors ${
            isDragging ? 'bg-indigo-200' : 'bg-gray-100'
          }`}>
            <Upload size={24} className={isDragging ? 'text-indigo-600' : 'text-gray-400'} />
          </div>
          <div>
            <p className="text-sm font-medium text-gray-700">
              {isDragging ? 'Drop your books here!' : 'Drag & drop your books here'}
            </p>
            <p className="text-xs text-gray-400 mt-1">EPUB, PDF, TXT, MOBI, FB2</p>
          </div>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition-colors shadow-sm"
          >
            Browse Files
          </button>
        </div>
      )}
    </div>
  );
}
