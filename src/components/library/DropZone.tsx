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

function makeGeneratedCover(title: string, author: string, hint: string, format: BookFormat): string {
  const colors: Record<BookFormat, { top: string; bottom: string; accent: string }> = {
    epub: { top: '#4f46e5', bottom: '#14b8a6', accent: '#ffffff' },
    pdf: { top: '#dc2626', bottom: '#f97316', accent: '#ffffff' },
    txt: { top: '#334155', bottom: '#0f766e', accent: '#ffffff' },
    mobi: { top: '#7c3aed', bottom: '#2563eb', accent: '#ffffff' },
    fb2: { top: '#be123c', bottom: '#7c2d12', accent: '#ffffff' },
  };
  const palette = colors[format];
  const escapeXml = (value: string) =>
    value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const shortTitle = escapeXml(title.slice(0, 70));
  const shortAuthor = escapeXml(author.slice(0, 44));
  const shortHint = escapeXml(hint.replace(/\s+/g, ' ').trim().slice(0, 120));

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="360" height="540" viewBox="0 0 360 540">
      <defs>
        <linearGradient id="g" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stop-color="${palette.top}"/>
          <stop offset="1" stop-color="${palette.bottom}"/>
        </linearGradient>
      </defs>
      <rect width="360" height="540" rx="18" fill="url(#g)"/>
      <rect x="28" y="28" width="304" height="484" rx="14" fill="rgba(255,255,255,0.12)" stroke="rgba(255,255,255,0.28)"/>
      <text x="44" y="82" fill="${palette.accent}" font-family="Arial, sans-serif" font-size="16" font-weight="700" letter-spacing="2">${format.toUpperCase()}</text>
      <foreignObject x="44" y="132" width="272" height="180">
        <div xmlns="http://www.w3.org/1999/xhtml" style="font-family: Georgia, serif; color: white; font-size: 34px; line-height: 1.08; font-weight: 700; overflow: hidden;">${shortTitle}</div>
      </foreignObject>
      <text x="44" y="350" fill="rgba(255,255,255,0.82)" font-family="Arial, sans-serif" font-size="17">${shortAuthor}</text>
      <foreignObject x="44" y="386" width="272" height="74">
        <div xmlns="http://www.w3.org/1999/xhtml" style="font-family: Arial, sans-serif; color: rgba(255,255,255,0.78); font-size: 14px; line-height: 1.35; overflow: hidden;">${shortHint}</div>
      </foreignObject>
    </svg>
  `;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

async function extractEpubFirstSectionText(book: any): Promise<string> {
  try {
    const firstSection = book.spine?.get?.(0) ?? book.spine?.spineItems?.[0];
    if (!firstSection?.load) return '';
    const contents = await firstSection.load(book.load.bind(book));
    const text = contents?.textContent ?? firstSection.document?.body?.textContent ?? '';
    firstSection.unload?.();
    return text.replace(/\s+/g, ' ').trim();
  } catch {
    return '';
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
    const navigation = await book.loaded.navigation.catch(() => null);
    const tocHint = navigation?.toc?.map((item: any) => item.label).filter(Boolean).slice(0, 3).join(' · ') ?? '';
    const firstText = await extractEpubFirstSectionText(book);
    const title = metadata.title || '';
    const author = metadata.creator || '';

    book.destroy();

    return {
      title,
      author,
      description: metadata.description || '',
      genre: metadata.subject || '',
      coverUrl: coverUrl || makeGeneratedCover(title || 'Untitled Book', author, firstText || tocHint || 'EPUB book', 'epub'),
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

        if (!metadata.coverUrl) {
          const hint = format === 'txt' || format === 'fb2'
            ? new TextDecoder().decode(buffer.slice(0, 2000)).replace(/\s+/g, ' ').trim()
            : `${format.toUpperCase()} book`;
          metadata.coverUrl = makeGeneratedCover(metadata.title || baseName, metadata.author || '', hint, format as BookFormat);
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
