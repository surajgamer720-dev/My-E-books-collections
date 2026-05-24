export type AnnotationType = 'bookmark' | 'highlight' | 'note';
export type HighlightColor = 'yellow' | 'green' | 'blue' | 'pink' | 'purple';

export interface Annotation {
  id: string;
  bookId: string;
  type: AnnotationType;
  location: string;
  chapter: string;
  highlightedText: string;
  noteContent: string;
  color: HighlightColor;
  createdAt: string;
}
