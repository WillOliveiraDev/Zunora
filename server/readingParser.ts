import {
  BOOK_STRUCTURE_MANIFEST,
  type BookStructureSpec,
} from './bookStructure.ts';

export interface ParsedChapter {
  index: number;
  title: string;
  paragraphs: string[];
  wordCount: number;
}

export interface ParsedBook {
  gutenbergId: number;
  chapters: ParsedChapter[];
  frontMatter: ParsedChapter[];
  totalWords: number;
  fetchedAt: number;
}

const START_MARKER_RE = /\*\*\*\s*START OF (?:THE|THIS) PROJECT GUTENBERG EBOOK[^*]*\*\*\*/i;
const END_MARKER_RE = /\*\*\*\s*END OF (?:THE|THIS) PROJECT GUTENBERG EBOOK[^*]*\*\*\*/i;

const CHAPTER_HEADING_RE =
  /^(?:(?:CHAPTER|Chapter|LETTER|Letter|ACT|Act|PART|Part|BOOK|Book|STAVE|Stave|FABLE|Fable|STORY|Story|TALE|Tale|ADVENTURE|Adventure)\s+(?:[IVXLCDM]+|\d+|[A-Z][a-z]+)(?:[.:—–\-\s].{0,90})?|(?:[IVXLCDM]{1,7})\.\s+[A-Z0-9][^\n]{2,80}|(?:[IVXLCDM]{1,7})\.?)$/;

function countWords(text: string): number {
  const m = text.match(/\S+/g);
  return m ? m.length : 0;
}

function stripGutenbergBoilerplate(raw: string): string {
  let text = raw.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  const startMatch = text.match(START_MARKER_RE);
  if (startMatch && startMatch.index !== undefined) {
    text = text.slice(startMatch.index + startMatch[0].length);
  }

  const endMatch = text.match(END_MARKER_RE);
  if (endMatch && endMatch.index !== undefined) {
    text = text.slice(0, endMatch.index);
  }

  // Strip common "Produced by ..." preface line block if right at top
  text = text.replace(/^\s*(?:Produced by|Transcribed from|Transcriber.?s note)[^\n]*(?:\n[^\n]+){0,4}\n+/i, '');
  // Remove standalone [Illustration ...] tags (including multi-line illustration captions)
  text = text.replace(/\[Illustration(?:\s*:[^\]]*|\s*)\]/gi, '');
  // Remove Gutenberg _italics_ underscores cleanly while preserving words
  text = text.replace(/_([^_\n]{1,120})_/g, '$1');

  return text.trim();
}

function normalizeForMatch(block: string): string {
  return block
    .replace(/\n+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .replace(/^_+|_{1,}$/g, '')
    .trim();
}

function findBlockIndex(
  blocks: string[],
  pattern: RegExp,
  options?: { from?: number; to?: number; occurrence?: 'first' | 'last' },
): number {
  const from = Math.max(0, options?.from ?? 0);
  const to = Math.min(blocks.length, options?.to ?? blocks.length);
  const occurrence = options?.occurrence ?? 'first';
  let found = -1;
  for (let i = from; i < to; i++) {
    if (pattern.test(normalizeForMatch(blocks[i]))) {
      if (occurrence === 'first') return i;
      found = i;
    }
  }
  return found;
}

function isLikelyHeadingLine(line: string, spec?: BookStructureSpec): boolean {
  const trimmed = line.trim();
  if (!trimmed || trimmed.length > 96) return false;
  if (/[;,!?"]$/.test(trimmed)) {
    // Allow explicit titles like "Tiger! Tiger!" when matched by a curated pattern
    if (!spec?.chapterHeadingPattern?.test(trimmed)) return false;
  }
  if (spec?.chapterHeadingPattern?.test(trimmed)) return true;
  if (spec?.onlyCustomHeadings) return false;
  // Avoid matching sentences that happen to start with Roman numeral I.
  if ((trimmed === 'I.' || trimmed === 'I') && !spec?.allowSingleRomanI) return false;
  // Reject lowercase-heavy lines that look like prose
  if (/^(?:Chapter|Letter|Book|Part)\s+\d+[a-z\s]{20,}/i.test(trimmed)) return false;
  // Allow bare "I" / "II" / "I Title" when explicitly enabled by curated structure spec
  if (spec?.allowSingleRomanI && /^[IVXLCDM]{1,7}(?:\.?\s+[A-Z][^\n]{1,72})?$/.test(trimmed)) {
    return true;
  }
  if (spec?.chapterHeadingPattern && !spec.allowSingleRomanI && /^(?:[IVXLCDM]{1,7})\.?$/.test(trimmed)) {
    return false;
  }
  // Reject person initials followed by lowercase prose (e.g., "M. Krempe had now commenced...")
  if (/^[MCLDXVI]\.\s+[A-Z][a-z]+\s+(?:had|has|have|was|were|is|are|said|wrote|went|came|made|took|knew|will|would|could|should|did|do)\b/.test(trimmed)) {
    return false;
  }
  return CHAPTER_HEADING_RE.test(trimmed);
}

function normalizeParagraph(block: string): string {
  const lines = block
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !/^\*{3,}|^-{3,}|^={3,}$/.test(l));
  if (lines.length === 0) return '';
  return lines.join(' ').replace(/\s{2,}/g, ' ').trim();
}

function splitIntoParagraphs(text: string): string[] {
  const rawBlocks = text.split(/\n\s*\n+/);
  const paragraphs: string[] = [];
  for (const b of rawBlocks) {
    const clean = normalizeParagraph(b);
    if (!clean) continue;
    // Skip lingering license/table-of-contents lines
    if (/^(?:CONTENTS|TABLE OF CONTENTS|LIST OF ILLUSTRATIONS|ILLUSTRATIONS)$/i.test(clean)) {
      continue;
    }
    paragraphs.push(clean);
  }
  return paragraphs;
}

function splitBlocksIntoParagraphs(blocks: string[]): string[] {
  const paragraphs: string[] = [];
  for (const b of blocks) {
    const clean = normalizeParagraph(b);
    if (!clean) continue;
    if (/^(?:CONTENTS|TABLE OF CONTENTS|LIST OF ILLUSTRATIONS|ILLUSTRATIONS)$/i.test(clean)) {
      continue;
    }
    paragraphs.push(clean);
  }
  return paragraphs;
}

function chunkParagraphsByWords(
  paragraphs: string[],
  targetWords = 1400,
  labelPrefix = 'Part',
): ParsedChapter[] {
  const chapters: ParsedChapter[] = [];
  let bucket: string[] = [];
  let bucketWords = 0;

  for (const p of paragraphs) {
    const w = countWords(p);
    if (bucket.length > 0 && bucketWords + w > targetWords) {
      chapters.push({
        index: chapters.length,
        title: `${labelPrefix} ${chapters.length + 1}`,
        paragraphs: bucket,
        wordCount: bucketWords,
      });
      bucket = [];
      bucketWords = 0;
    }
    bucket.push(p);
    bucketWords += w;
  }

  if (bucket.length > 0) {
    chapters.push({
      index: chapters.length,
      title: chapters.length === 0 ? 'Full Story' : `${labelPrefix} ${chapters.length + 1}`,
      paragraphs: bucket,
      wordCount: bucketWords,
    });
  }

  return chapters;
}

function extractFrontMatterSections(
  allBlocks: string[],
  spec: BookStructureSpec | undefined,
  bodyStartIdx: number,
): ParsedChapter[] {
  if (!spec?.frontMatter || spec.frontMatter.length === 0) return [];
  const sections: ParsedChapter[] = [];

  for (const fm of spec.frontMatter) {
    let searchFrom = 0;
    if (fm.afterPattern) {
      const afterIdx = findBlockIndex(allBlocks, fm.afterPattern, {
        from: 0,
        to: Math.max(0, bodyStartIdx + 1),
        occurrence: 'first',
      });
      if (afterIdx >= 0) searchFrom = afterIdx + 1;
    }

    const startIdx = findBlockIndex(allBlocks, fm.startPattern, {
      from: searchFrom,
      to: Math.max(0, bodyStartIdx + 1),
      occurrence: 'first',
    });
    if (startIdx < 0 || startIdx >= bodyStartIdx) continue;

    let endIdx = bodyStartIdx;
    if (fm.endPattern) {
      const explicitEnd = findBlockIndex(allBlocks, fm.endPattern, {
        from: startIdx + 1,
        to: Math.max(startIdx + 1, bodyStartIdx + 1),
        occurrence: 'first',
      });
      if (explicitEnd > startIdx) {
        endIdx = explicitEnd;
      }
    }

    const sliceStart = fm.skipStartHeading ? startIdx + 1 : startIdx;
    const paras = splitBlocksIntoParagraphs(allBlocks.slice(sliceStart, endIdx));
    if (paras.length === 0) continue;

    sections.push({
      index: sections.length,
      title: fm.title,
      paragraphs: paras,
      wordCount: paras.reduce((acc, p) => acc + countWords(p), 0),
    });
  }

  return sections;
}

function resolveBodyBounds(
  allBlocks: string[],
  spec: BookStructureSpec | undefined,
): { bodyStartIdx: number; bodyEndIdx: number } {
  let bodyStartIdx = 0;

  if (spec) {
    let searchFrom = 0;
    if (spec.bodyStartAfterPattern) {
      const afterIdx = findBlockIndex(allBlocks, spec.bodyStartAfterPattern, {
        from: 0,
        to: allBlocks.length,
        occurrence: 'first',
      });
      if (afterIdx >= 0) {
        searchFrom = afterIdx + 1;
      }
    }

    const foundStart = findBlockIndex(allBlocks, spec.bodyStartPattern, {
      from: searchFrom,
      to: allBlocks.length,
      occurrence: spec.bodyStartOccurrence ?? 'first',
    });

    if (foundStart >= 0) {
      bodyStartIdx = spec.includeStartBlock === false ? foundStart + 1 : foundStart;
    } else if (searchFrom > 0 && spec.bodyStartOccurrence === 'last') {
      // Secondary safety check if marker appears before end
      const fallbackStart = findBlockIndex(allBlocks, spec.bodyStartPattern, {
        from: 0,
        to: allBlocks.length,
        occurrence: 'last',
      });
      if (fallbackStart >= 0) {
        bodyStartIdx = spec.includeStartBlock === false ? fallbackStart + 1 : fallbackStart;
      }
    }
  }

  const safeStart = Math.min(bodyStartIdx, Math.max(0, allBlocks.length - 1));
  let bodyEndIdx = allBlocks.length;
  if (spec?.bodyEndPattern) {
    const foundEnd = findBlockIndex(allBlocks, spec.bodyEndPattern, {
      from: safeStart + 1,
      to: allBlocks.length,
      occurrence: 'first',
    });
    if (foundEnd > safeStart) {
      bodyEndIdx = foundEnd;
    }
  }

  return {
    bodyStartIdx: safeStart,
    bodyEndIdx: Math.min(bodyEndIdx, allBlocks.length),
  };
}

export function parseGutenbergText(gutenbergId: number, rawText: string): ParsedBook {
  const spec = BOOK_STRUCTURE_MANIFEST[gutenbergId];
  const fullBody = stripGutenbergBoilerplate(rawText);
  const allBlocks = fullBody.split(/\n\s*\n+/).filter((b) => b.trim().length > 0);

  const { bodyStartIdx, bodyEndIdx } = resolveBodyBounds(allBlocks, spec);
  const frontMatter = extractFrontMatterSections(allBlocks, spec, bodyStartIdx);
  const rawBlocks = allBlocks.slice(bodyStartIdx, bodyEndIdx);

  // Single-story picture books (e.g., Beatrix Potter tales, The Velveteen Rabbit)
  if (spec?.forceSingleStory) {
    const paras = splitBlocksIntoParagraphs(rawBlocks);
    const totalWords = paras.reduce((acc, p) => acc + countWords(p), 0);
    return {
      gutenbergId,
      chapters: [
        {
          index: 0,
          title: spec.singleStoryTitle || 'Full Story',
          paragraphs: paras,
          wordCount: totalWords,
        },
      ],
      frontMatter,
      totalWords,
      fetchedAt: Date.now(),
    };
  }

  // Detect heading block positions inside the isolated literary body
  const headings: { blockIndex: number; title: string }[] = [];
  for (let i = 0; i < rawBlocks.length; i++) {
    const trimmed = rawBlocks[i].trim();
    if (!trimmed) continue;
    const lines = trimmed.split('\n').map((l) => l.trim()).filter(Boolean);
    if (lines.length === 1 && isLikelyHeadingLine(lines[0], spec)) {
      // Combine with next short block if it's an uppercase/title subtitle right beneath "CHAPTER I"
      let title = lines[0].replace(/\s{2,}/g, ' ').trim();
      const nextTrimmed = i + 1 < rawBlocks.length ? rawBlocks[i + 1].trim() : '';
      const nextLines = nextTrimmed ? nextTrimmed.split('\n').map((l) => l.trim()).filter(Boolean) : [];
      if (
        /^(?:CHAPTER\s+(?:[IVXLCDM]+|\d+)\.?|_?THE [A-Z-]+ CHAPTER_?)$/i.test(title) &&
        nextLines.length === 1 &&
        nextLines[0].length <= 68 &&
        !isLikelyHeadingLine(nextLines[0], spec) &&
        !/[.!?”"':;—–-]$/.test(nextLines[0])
      ) {
        title = `${title} — ${nextLines[0]}`;
      }
      headings.push({ blockIndex: i, title });
    } else if (
      lines.length >= 2 &&
      lines.length <= 4 &&
      isLikelyHeadingLine(lines[0], spec) &&
      lines.slice(1).every((l) => l.length <= 84 && !/[:;—–-]$/.test(l))
    ) {
      headings.push({
        blockIndex: i,
        title: `${lines[0]} — ${lines.slice(1).join(' ')}`.replace(/\s{2,}/g, ' ').trim(),
      });
    }
  }

  // Special case: book starts directly on Chapter I prose (e.g., Pride and Prejudice where
  // "[Illustration: ... Chapter I.]" was stripped leaving "It is a truth universally acknowledged...").
  if (spec?.firstChapterTitle && (headings.length === 0 || headings[0].blockIndex > 2)) {
    headings.unshift({ blockIndex: -1, title: spec.firstChapterTitle });
  }

  // Build candidate sections while skipping Table of Contents stubs
  const validChapters: ParsedChapter[] = [];
  if (headings.length >= 2) {
    for (let h = 0; h < headings.length; h++) {
      const start = headings[h].blockIndex + 1;
      const end = h + 1 < headings.length ? headings[h + 1].blockIndex : rawBlocks.length;
      const paras = splitBlocksIntoParagraphs(rawBlocks.slice(start, end));

      // Avoid duplicating combined subtitle paragraph as first body paragraph
      if (paras.length > 0 && headings[h].title.includes(` — ${paras[0]}`)) {
        paras.shift();
      }

      const words = paras.reduce((acc, p) => acc + countWords(p), 0);
      // Skip empty dividers or TOC stubs (preserve legitimately short chapters in curated books whose TOC is already stripped)
      const minWords = spec?.chapterHeadingPattern ? 15 : spec ? 25 : 80;
      if (words < minWords || paras.length === 0) continue;

      // Avoid accidental duplicate chapter headings with same title back-to-back
      if (
        validChapters.length > 0 &&
        validChapters[validChapters.length - 1].title.toLowerCase() ===
          headings[h].title.toLowerCase() &&
        validChapters[validChapters.length - 1].wordCount < 200
      ) {
        validChapters.pop();
      }

      // Apply curated firstChapterTitle when block 0 matched a bare Roman numeral or untitled start
      const title =
        validChapters.length === 0 && spec?.firstChapterTitle && /^(?:[IVXLCDM]+\.?)$/i.test(headings[h].title)
          ? spec.firstChapterTitle
          : headings[h].title.slice(0, 140);

      validChapters.push({
        index: validChapters.length,
        title,
        paragraphs: paras,
        wordCount: words,
      });
    }
  }

  // If heading detection produced very few/huge chapters or none, fall back to clean word-based chunking
  let chapters: ParsedChapter[];
  const allParagraphs = splitIntoParagraphs(rawBlocks.join('\n\n'));
  const allWords = allParagraphs.reduce((acc, p) => acc + countWords(p), 0);

  if (validChapters.length >= 2 && validChapters.reduce((a, c) => a + c.wordCount, 0) >= allWords * 0.55) {
    chapters = validChapters;
  } else if (allWords <= 2400) {
    chapters = [
      {
        index: 0,
        title: spec?.singleStoryTitle || spec?.firstChapterTitle || 'Full Story',
        paragraphs: allParagraphs,
        wordCount: allWords,
      },
    ];
  } else {
    chapters = chunkParagraphsByWords(allParagraphs, 1400, 'Section');
    if (spec?.firstChapterTitle && chapters.length > 0) {
      chapters[0] = { ...chapters[0], title: spec.firstChapterTitle };
    }
  }

  // Guard against extreme chapter counts in huge anthologies by capping at 450 chapters
  if (chapters.length > 450) {
    chapters = chunkParagraphsByWords(allParagraphs, Math.ceil(allWords / 180), 'Part');
  }

  const normalized = chapters.map((c, idx) => ({
    ...c,
    index: idx,
  }));

  const totalWords = normalized.reduce((acc, c) => acc + c.wordCount, 0);

  return {
    gutenbergId,
    chapters: normalized,
    frontMatter,
    totalWords,
    fetchedAt: Date.now(),
  };
}
