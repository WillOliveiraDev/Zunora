export type CefrLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';

export type BookGenre =
  | 'fable'
  | 'fairy_tale'
  | 'children'
  | 'poetry'
  | 'fantasy'
  | 'adventure'
  | 'classic'
  | 'mystery'
  | 'sci_fi'
  | 'gothic'
  | 'romance'
  | 'philosophy';

export type CoverMotif =
  | 'botanical'
  | 'celestial'
  | 'compass'
  | 'keyhole'
  | 'waves'
  | 'lantern'
  | 'crown'
  | 'quill'
  | 'moon'
  | 'archway'
  | 'prism'
  | 'feather';

export type EditionKind = 'original_children' | 'original_classic' | 'original_translation';

export type CoverKind = 'original_public_domain' | 'historic_edition_art' | 'zunora_editorial';

export interface BookLicenseInfo {
  textSource: string;
  sourceUrl: string;
  gutenbergId: number;
  copyrightStatus: string;
  licenseType: string;
  coverSource: string;
  coverLicense: string;
  coverSourceUrl?: string;
  editionNote: string;
}

export interface BookMetadata {
  id: string;
  gutenbergId: number;
  title: string;
  author: string;
  year: number;
  level: CefrLevel;
  genre: BookGenre;
  editionKind: EditionKind;
  popular: boolean;
  estimatedMinutes: number;
  wordCountApprox: string;
  coverImageUrl?: string;
  coverKind: CoverKind;
  description: {
    pt: string;
    en: string;
    es: string;
  };
  difficultyNote: {
    pt: string;
    en: string;
    es: string;
  };
  coverPalette: {
    from: string;
    via: string;
    to: string;
    accent: string;
    ink: string;
    motif: CoverMotif;
  };
  license: BookLicenseInfo;
}

export interface BookChapterSummary {
  index: number;
  title: string;
  wordCount: number;
}

export interface BookChapterContent {
  index: number;
  title: string;
  paragraphs: string[];
  wordCount: number;
}

export interface BookPayload {
  ok: true;
  bookId: string;
  gutenbergId: number;
  title: string;
  author: string;
  totalChapters: number;
  totalWords: number;
  chapters: BookChapterSummary[];
  chapter: BookChapterContent;
  frontMatter?: BookChapterContent[];
  sourceUrl: string;
}

export interface ReadingProgressRecord {
  progressId: string;
  userId: string;
  bookId: string;
  chapterIndex: number;
  chapterTitle: string;
  scrollPercent: number;
  percentComplete: number;
  totalChapters: number;
  completed: boolean;
  lastReadAtMs: number;
  updatedAtMs: number;
}

export interface VocabularyItemRecord {
  vocabId: string;
  userId: string;
  word: string;
  normalizedWord: string;
  lemma?: string;
  translation: string;
  targetLanguage: string;
  partOfSpeech: string;
  phonetic?: string;
  audioUrl?: string;
  contextMeaning: string;
  example: string;
  bookId: string;
  bookTitle: string;
  sentence: string;
  createdAtMs: number;
}

export interface WordTranslationRequest {
  word: string;
  sentence: string;
  bookTitle: string;
  targetLanguage: string;
  uiLanguage: 'pt' | 'en' | 'es';
}

export interface WordTranslationResult {
  word: string;
  lemma: string;
  translation: string;
  targetLanguage: string;
  partOfSpeech: string;
  phonetic: string;
  audioUrl: string;
  contextMeaning: string;
  otherMeanings: string[];
  example: string;
  exampleTranslation: string;
}
