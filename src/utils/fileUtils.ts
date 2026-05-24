import type { BookFormat } from '../types/book';

export function getFormat(filename: string): BookFormat {
  const ext = filename.split('.').pop()?.toLowerCase() ?? '';
  if (['epub'].includes(ext)) return 'epub';
  if (['pdf'].includes(ext)) return 'pdf';
  if (['txt'].includes(ext)) return 'txt';
  if (['mobi', 'azw', 'azw3'].includes(ext)) return 'mobi';
  if (['fb2'].includes(ext)) return 'fb2';
  return 'epub';
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function formatDate(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function readFileAsArrayBuffer(file: File): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(file);
  });
}

export function readFileAsDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export function arrayBufferToDataURL(buffer: ArrayBuffer, mimeType: string): string {
  const blob = new Blob([buffer], { type: mimeType });
  return URL.createObjectURL(blob);
}

export function getFormatColor(format: BookFormat): string {
  switch (format) {
    case 'epub': return '#6366f1';
    case 'pdf': return '#ef4444';
    case 'txt': return '#6b7280';
    case 'mobi': return '#f59e0b';
    case 'fb2': return '#10b981';
    default: return '#6366f1';
  }
}

export function getFormatBg(format: BookFormat): string {
  switch (format) {
    case 'epub': return 'bg-indigo-100 text-indigo-700';
    case 'pdf': return 'bg-red-100 text-red-700';
    case 'txt': return 'bg-gray-100 text-gray-700';
    case 'mobi': return 'bg-amber-100 text-amber-700';
    case 'fb2': return 'bg-emerald-100 text-emerald-700';
    default: return 'bg-indigo-100 text-indigo-700';
  }
}
