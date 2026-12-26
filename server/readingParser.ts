export interface ParsedChapter {
  index: number;
  title: string;
  paragraphs: string[];
  wordCount: number;
}

export interface ParsedBook {
  gutenbergId: number;
  chapters: ParsedChapter[];
  totalWords: number;
  fetchedAt: number;
}

const START_MARKER_RE = /\*\*\*\s*START OF (?:THE|THIS) PROJECT GUTENBERG EBOOK[^*]*\*\*\*/i;
const END_MARKER_RE = /\*\*\*\s*END OF (?:THE|THIS) PROJECT GUTENBERG EBOOK[^*]*\*\*\*/i;

const CHAPTER_HEADING_RE =
  /^(?:(?:CHAPTER|LETTER|ACT|PART|BOOK|STAVE|FABLE|STORY|TALE|ADVENTURE)\s+(?:[IVXLCDM]+|\d+|[A-Z][a-z]+)(?:[.:—–\-\s].{0,90})?|(?:[IVXLCDM]{1,7})\.\s+[A-Z0-9][^\n]{2,80}|(?:[IVXLCDM]{1,7})\.?)$/;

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
  // Remove standalone [Illustration ...] tags
  text = text.replace(/\[Illustration[^\]]*\]/gi, '');
  // Remove Gutenberg _italics_ underscores cleanly while preserving words
  text = text.replace(/_([^_\n]{1,120})_/g, '$1');

  return text.trim();
}

function isLikelyHeadingLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed || trimmed.length > 96) return false;
  // Avoid matching sentences that happen to start with Roman numeral I.
  if (trimmed === 'I.' || trimmed === 'I') return false;
  if (/[;,!?"]$/.test(trimmed)) return false;
  // Reject lowercase-heavy lines that look like prose
  if (/^(?:Chapter|Letter|Book|Part)\s+\d+[a-z\s]{20,}/i.test(trimmed)) return false;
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

export function parseGutenbergText(gutenbergId: number, rawText: string): ParsedBook {
  const body = stripGutenbergBoilerplate(rawText);
  const rawBlocks = body.split(/\n\s*\n+/);

  // Detect heading block positions
  const headings: { blockIndex: number; title: string }[] = [];
  for (let i = 0; i < rawBlocks.length; i++) {
    const trimmed = rawBlocks[i].trim();
    if (!trimmed) continue;
    const lines = trimmed.split('\n').map((l) => l.trim()).filter(Boolean);
    if (lines.length === 1 && isLikelyHeadingLine(lines[0])) {
      // Combine with next short block if it's an uppercase/title subtitle right beneath "CHAPTER I"
      let title = lines[0].replace(/\s{2,}/g, ' ').trim();
      const nextTrimmed = i + 1 < rawBlocks.length ? rawBlocks[i + 1].trim() : '';
      const nextLines = nextTrimmed ? nextTrimmed.split('\n').map((l) => l.trim()).filter(Boolean) : [];
      if (
        /^CHAPTER\s+(?:[IVXLCDM]+|\d+)\.?$/i.test(title) &&
        nextLines.length === 1 &&
        nextLines[0].length <= 68 &&
        !isLikelyHeadingLine(nextLines[0]) &&
        !/[.!?]$/.test(nextLines[0])
      ) {
        title = `${title} — ${nextLines[0]}`;
      }
      headings.push({ blockIndex: i, title });
    } else if (
      lines.length === 2 &&
      isLikelyHeadingLine(lines[0]) &&
      lines[1].length <= 72 &&
      !/[.!?]$/.test(lines[1])
    ) {
      headings.push({
        blockIndex: i,
        title: `${lines[0]} — ${lines[1]}`.replace(/\s{2,}/g, ' ').trim(),
      });
    }
  }

  // Build candidate sections while skipping Table of Contents clusters (very short sections < 80 words)
  const validChapters: ParsedChapter[] = [];
  if (headings.length >= 2) {
    for (let h = 0; h < headings.length; h++) {
      const start = headings[h].blockIndex + 1;
      const end = h + 1 < headings.length ? headings[h + 1].blockIndex : rawBlocks.length;
      const sectionRaw = rawBlocks.slice(start, end).join('\n\n');
      const paras = splitIntoParagraphs(sectionRaw);

      // Avoid duplicating combined subtitle paragraph as first body paragraph
      if (paras.length > 0 && headings[h].title.includes(` — ${paras[0]}`)) {
        paras.shift();
      }

      const words = paras.reduce((acc, p) => acc + countWords(p), 0);
      // Skip TOC stubs or empty dividers
      if (words < 90 || paras.length === 0) continue;

      // Avoid accidental duplicate chapter headings with same title back-to-back
      if (
        validChapters.length > 0 &&
        validChapters[validChapters.length - 1].title.toLowerCase() ===
          headings[h].title.toLowerCase() &&
        validChapters[validChapters.length - 1].wordCount < 200
      ) {
        validChapters.pop();
      }

      validChapters.push({
        index: validChapters.length,
        title: headings[h].title.slice(0, 140),
        paragraphs: paras,
        wordCount: words,
      });
    }
  }

  // If heading detection produced very few/huge chapters or none, fall back to clean word-based chunking
  let chapters: ParsedChapter[];
  const allParagraphs = splitIntoParagraphs(body);
  const allWords = allParagraphs.reduce((acc, p) => acc + countWords(p), 0);

  if (validChapters.length >= 2 && validChapters.reduce((a, c) => a + c.wordCount, 0) >= allWords * 0.55) {
    chapters = validChapters;
  } else if (allWords <= 2400) {
    // Short single story (e.g., Beatrix Potter tales)
    chapters = [
      {
        index: 0,
        title: 'Full Story',
        paragraphs: allParagraphs,
        wordCount: allWords,
      },
    ];
  } else {
    chapters = chunkParagraphsByWords(allParagraphs, 1400, 'Section');
  }

  // Guard against extreme chapter counts in huge anthologies by capping at 450 chapters
  if (chapters.length > 450) {
    chapters = chunkParagraphsByWords(allParagraphs, Math.ceil(allWords / 180), 'Part');
  }

  // Re-index cleanly
  const normalized = chapters.map((c, idx) => ({
    ...c,
    index: idx,
  }));

  const totalWords = normalized.reduce((acc, c) => acc + c.wordCount, 0);

  return {
    gutenbergId,
    chapters: normalized,
    totalWords,
    fetchedAt: Date.now(),
  };
}
