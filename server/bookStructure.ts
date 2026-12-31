export interface FrontMatterSpec {
  title: string;
  startPattern: RegExp;
  /** Optional prerequisite marker that must appear BEFORE `startPattern` (skips TOC lines). */
  afterPattern?: RegExp;
  /** Optional exclusive end boundary. If omitted, runs until the book's bodyStartPattern. */
  endPattern?: RegExp;
  /** If true, start from the match index itself (default: true). */
  includeStartBlock?: boolean;
  /** Skip the matching start block itself (useful when startPattern is a heading already used as title). */
  skipStartHeading?: boolean;
}

export interface BookStructureSpec {
  /**
   * Regex matched against normalized blocks (after Project Gutenberg boilerplate stripping)
   * to find the EXACT block where the true literary body begins (skipping title page,
   * publisher, printing credits, copyright, dedication, TOC, list of illustrations, etc.).
   */
  bodyStartPattern: RegExp;
  /**
   * Optional prerequisite marker that must appear BEFORE `bodyStartPattern` is accepted
   * (prevents matching an identical title inside a Table of Contents!).
   */
  bodyStartAfterPattern?: RegExp;
  /**
   * Which occurrence of `bodyStartPattern` (after optional `bodyStartAfterPattern`) marks the start.
   * Default: 'first'. Use 'last' only when strictly verified.
   */
  bodyStartOccurrence?: 'first' | 'last';
  /** If true, the block matching `bodyStartPattern` is kept as the first paragraph/heading of the body. Default: true. */
  includeStartBlock?: boolean;
  /** Clean title assigned to the opening chapter when the book has no explicit Chapter I heading. */
  firstChapterTitle?: string;
  /** Optional custom chapter heading regex for books with non-standard chapter markers. */
  chapterHeadingPattern?: RegExp;
  /** When `true`, only lines matching `chapterHeadingPattern` are treated as chapters (prevents numbered aphorisms from splitting books). */
  onlyCustomHeadings?: boolean;
  /** When `true`, enables standalone Roman numerals `I`, `II`, `III` (even `I` / `I.`) as chapter markers. */
  allowSingleRomanI?: boolean;
  /** Optional literary front matter sections preserved separately (never mixed into Chapter 1). */
  frontMatter?: FrontMatterSpec[];
  /** Optional explicit end marker before Gutenberg back matter (e.g. transcriber notes). */
  bodyEndPattern?: RegExp;
  /** Clean fallback label when a book is split into a single story without chapter headings. */
  singleStoryTitle?: string;
  /** Force keeping the whole book as a single story (ideal for Beatrix Potter picture books). */
  forceSingleStory?: boolean;
}

/**
 * Individually audited structure manifest for all 36 public-domain books in BOOKS_CATALOG.
 * Every rule was verified against the actual Project Gutenberg plain-text source.
 */
export const BOOK_STRUCTURE_MANIFEST: Readonly<Record<number, BookStructureSpec>> = {
  // ───────────────────────────── A1 (6) ─────────────────────────────
  // The Tale of Peter Rabbit — Beatrix Potter (1902)
  // Skips title page, Frederick Warne imprint, First published 1902, William Clowes printing credit.
  14838: {
    bodyStartPattern: /^Once upon a time there were four little Rabbits\b/i,
    forceSingleStory: true,
    singleStoryTitle: 'The Tale of Peter Rabbit',
  },
  // The Tale of Tom Kitten — Beatrix Potter (1907)
  // Skips PG prep credit, title page, Frederick Warne, printing credit, dedication to Pickles.
  14837: {
    bodyStartPattern: /^Once upon a time there were three little kittens\b/i,
    forceSingleStory: true,
    singleStoryTitle: 'The Tale of Tom Kitten',
  },
  // The Tale of Mr. Jeremy Fisher — Beatrix Potter (1906)
  // Skips transcriber's note, title page, Frederick Warne, copyright, dedication "FOR STEPHANIE".
  15077: {
    bodyStartPattern: /^Once upon a time there was a frog called Mr\. Jeremy Fisher\b/i,
    forceSingleStory: true,
    singleStoryTitle: 'The Tale of Mr. Jeremy Fisher',
  },
  // The Tale of Jemima Puddle-Duck — Beatrix Potter (1908)
  // Skips PG HTML note, title page, Frederick Warne, 1908, dedication "A FARMYARD TALE".
  14814: {
    bodyStartPattern: /^What a funny sight it is to see a brood of ducklings with a hen!/i,
    forceSingleStory: true,
    singleStoryTitle: 'The Tale of Jemima Puddle-Duck',
  },
  // The Tale of the Flopsy Bunnies — Beatrix Potter (1909)
  // Skips title page, Frederick Warne, 1909, dedication "FOR ALL LITTLE FRIENDS".
  14220: {
    bodyStartPattern: /^It is said that the effect of eating too much lettuce is/i,
    forceSingleStory: true,
    singleStoryTitle: 'The Tale of the Flopsy Bunnies',
  },
  // The Real Mother Goose — Blanche Fisher Wright (1916)
  // Skips title page, 1916, List of Rhymes, and Alphabetical List of First Lines.
  10607: {
    bodyStartAfterPattern: /^AN ALPHABETICAL LIST OF FIRST LINES/i,
    bodyStartPattern: /^LITTLE BO-PEEP$/i,
    firstChapterTitle: 'The Real Mother Goose',
  },

  // ───────────────────────────── A2 (6) ─────────────────────────────
  // The Aesop for Children — Milo Winter (1919)
  // Skips PG prep credit, title page, Rand McNally, copyright, and List of Fables.
  19994: {
    bodyStartAfterPattern: /^A LIST OF THE FABLES$/i,
    bodyStartPattern: /^THE WOLF AND THE KID$/i,
  },
  // Aesop's Fables — V. S. Vernon Jones (1912), intro G. K. Chesterton
  // Preserves Chesterton's Introduction separately; skips title page & Contents list.
  11339: {
    bodyStartAfterPattern: /^CONTENTS$/i,
    bodyStartPattern: /^THE FOX AND THE GRAPES$/i,
    bodyStartOccurrence: 'last',
    frontMatter: [
      {
        title: 'Introduction — G. K. Chesterton',
        startPattern: /^INTRODUCTION$/i,
        endPattern: /^CONTENTS$/i,
        skipStartHeading: true,
      },
    ],
  },
  // The Velveteen Rabbit — Margery Williams (1922)
  // Skips eBook credit, title page, Doubleday imprint, dedication, List of Illustrations.
  11757: {
    bodyStartPattern: /^(?:T)?HERE was once a velveteen rabbit\b/i,
    forceSingleStory: true,
    singleStoryTitle: 'The Velveteen Rabbit',
  },
  // The Tale of Johnny Town-Mouse — Beatrix Potter (1918)
  // Skips PG prep credit, HTML note, title page, Frederick Warne, 1918, dedication.
  15284: {
    bodyStartPattern: /^Johnny Town-mouse was born in a cupboard\b/i,
    forceSingleStory: true,
    singleStoryTitle: 'The Tale of Johnny Town-Mouse',
  },
  // Grimms' Fairy Tales — Jacob & Wilhelm Grimm
  // Skips title, author, Preparer's Note, and Contents.
  2591: {
    bodyStartAfterPattern: /^CONTENTS:?$/i,
    bodyStartPattern: /^THE GOLDEN BIRD$/i,
  },
  // Andersen's Fairy Tales — Hans Christian Andersen
  // Skips title, author, Contents; restores the first 5 tales previously dropped by the parser.
  1597: {
    bodyStartAfterPattern: /^CONTENTS$/i,
    bodyStartPattern: /^THE EMPEROR'S NEW CLOTHES$/i,
    chapterHeadingPattern:
      /^(?:THE\s+[A-Z0-9'’,.\-\s]{3,56}|[IVXLCDM]+\.\s+[A-Z][^\n]{2,60})$/,
  },

  // ───────────────────────────── B1 (6) ─────────────────────────────
  // The Wonderful Wizard of Oz — L. Frank Baum (1900)
  // Preserves Baum's Introduction separately; skips title, author, dedication, Contents.
  55: {
    bodyStartAfterPattern: /^Contents$/i,
    bodyStartPattern: /^Chapter I\b/i,
    bodyStartOccurrence: 'last',
    frontMatter: [
      {
        title: 'Introduction — L. Frank Baum',
        startPattern: /^Introduction$/i,
        endPattern: /^The Wonderful Wizard of Oz$/i,
        skipStartHeading: true,
      },
    ],
  },
  // Peter Pan — J. M. Barrie (1911)
  // Skips title, subtitle, author, Millennium Fulcrum edition note, Contents.
  16: {
    bodyStartAfterPattern: /^Contents$/i,
    bodyStartPattern: /^Chapter I\.?\s+PETER BREAKS THROUGH$/i,
    bodyStartOccurrence: 'last',
  },
  // Alice's Adventures in Wonderland — Lewis Carroll (1865)
  // Skips title, author, Millennium Fulcrum edition line, Contents.
  11: {
    bodyStartAfterPattern: /^Contents$/i,
    bodyStartPattern: /^CHAPTER I\.?\s+Down the Rabbit-Hole$/i,
    bodyStartOccurrence: 'last',
  },
  // The Story of Doctor Dolittle — Hugh Lofting (1920)
  // Preserves Hugh Walpole's Introduction separately; skips title, publisher, printings, dedication, TOC, illustrations.
  501: {
    bodyStartPattern: /^_?THE FIRST CHAPTER_?$/i,
    chapterHeadingPattern: /^_?THE [A-Z-]+ CHAPTER_?$/i,
    frontMatter: [
      {
        title: 'Introduction to the Tenth Printing — Hugh Walpole',
        startPattern: /^_?INTRODUCTION TO THE TENTH PRINTING_?$/i,
        endPattern: /^_?CONTENTS_?$/i,
        skipStartHeading: true,
      },
    ],
  },
  // Heidi — Johanna Spyri (1881)
  // Preserves Introduction separately; skips version tag, title, author, Contents.
  1448: {
    bodyStartPattern: /^CHAPTER I\.?\s+UP THE MOUNTAIN TO ALM-UNCLE$/i,
    frontMatter: [
      {
        title: 'Introduction',
        startPattern: /^INTRODUCTION$/i,
        endPattern: /^HEIDI$/i,
        skipStartHeading: true,
      },
    ],
  },
  // Black Beauty — Anna Sewell (1877)
  // Skips title, subtitle, author, etext note, dedication, Contents.
  271: {
    bodyStartPattern: /^01\s+My Early Home$/i,
    chapterHeadingPattern: /^(?:0[1-9]|[1-4]\d)\s+[A-Z][^\n]{2,70}$/,
  },

  // ───────────────────────────── B2 (6) ─────────────────────────────
  // The Secret Garden — Frances Hodgson Burnett (1911)
  // Skips title, author, "Author of..." list, Contents.
  113: {
    bodyStartAfterPattern: /^Contents$/i,
    bodyStartPattern: /^CHAPTER I\.?\s+THERE IS NO ONE LEFT$/i,
    bodyStartOccurrence: 'last',
  },
  // The Jungle Book — Rudyard Kipling (1894)
  // Skips title, author, Contents.
  236: {
    bodyStartAfterPattern: /^Contents$/i,
    bodyStartPattern: /^Mowgli[’']s Brothers$/i,
    bodyStartOccurrence: 'last',
    chapterHeadingPattern:
      /^(?:Mowgli[’']s Brothers|Hunting-Song of the Seeonee Pack|Kaa[’']s Hunting|Road-Song of the Bandar-Log|[“"]Tiger!\s*Tiger![”"]|Mowgli[’']s Song|The White Seal|Lukannon|Rikki-Tikki-Tavi|Darzee[’']s Chaunt|Toomai of the Elephants|Shiv and the Grasshopper|Her Majesty[’']s Servants|Parade-Song of the Camp Animals)$/i,
  },
  // Treasure Island — Robert Louis Stevenson (1883)
  // Preserves "To the Hesitating Purchaser" poem; starts cleanly at Part One / Chapter I (restores missing Ch. I).
  120: {
    bodyStartAfterPattern: /^PART ONE/i,
    bodyStartPattern: /^I\s+The Old Sea-dog/i,
    bodyStartOccurrence: 'last',
    firstChapterTitle: 'I — The Old Sea-dog at the Admiral Benbow',
    allowSingleRomanI: true,
    frontMatter: [
      {
        title: 'To the Hesitating Purchaser',
        startPattern: /^TO THE HESITATING PURCHASER$/i,
        endPattern: /^CONTENTS$/i,
        skipStartHeading: true,
      },
    ],
  },
  // The Call of the Wild — Jack London (1903)
  // Skips "cover", title, author, Contents.
  215: {
    bodyStartAfterPattern: /^Contents$/i,
    bodyStartPattern: /^Chapter I\.?\s+Into the Primitive$/i,
    bodyStartOccurrence: 'last',
  },
  // The Adventures of Tom Sawyer — Mark Twain (1876)
  // Skips title, author, full 35-chapter Contents, and full Illustrations list (207 blocks!).
  74: {
    bodyStartAfterPattern: /^ILLUSTRATIONS$/i,
    bodyStartPattern: /^CHAPTER I$/i,
    bodyStartOccurrence: 'first',
  },
  // The Time Machine — H. G. Wells (1895)
  // Skips title, subtitle, author, Contents; restores missing Chapter I (Introduction).
  35: {
    bodyStartAfterPattern: /^CONTENTS$/i,
    bodyStartPattern: /^I\.?\s+Introduction$/i,
    bodyStartOccurrence: 'last',
    allowSingleRomanI: true,
  },

  // ───────────────────────────── C1 (6) ─────────────────────────────
  // The Adventures of Sherlock Holmes — Arthur Conan Doyle (1892)
  // Skips title, author, Contents.
  1661: {
    bodyStartAfterPattern: /^Contents$/i,
    bodyStartPattern: /^I\.?\s+A SCANDAL IN BOHEMIA$/i,
    bodyStartOccurrence: 'last',
    chapterHeadingPattern: /^[IVXLCDM]{1,4}\.\s+[A-Z][A-Z\s’'.,-]{3,64}$/,
  },
  // The Hound of the Baskervilles — Arthur Conan Doyle (1902)
  // Preserves dedication letter to Robinson separately; skips title, subtitle, author, Contents.
  2852: {
    bodyStartAfterPattern: /^Contents$/i,
    bodyStartPattern: /^Chapter 1\.?\s+Mr\. Sherlock Holmes$/i,
    bodyStartOccurrence: 'last',
    frontMatter: [
      {
        title: 'Dedication — To My Dear Robinson',
        startPattern: /^My dear Robinson,?$/i,
        endPattern: /^Contents$/i,
      },
    ],
  },
  // The Strange Case of Dr. Jekyll and Mr. Hyde — Robert Louis Stevenson (1886)
  // Skips title, author, Contents (all 10 story chapter headings).
  43: {
    bodyStartAfterPattern: /^Contents$/i,
    bodyStartPattern: /^STORY OF THE DOOR$/i,
    bodyStartOccurrence: 'last',
    chapterHeadingPattern:
      /^(?:STORY OF THE DOOR|SEARCH FOR MR\. HYDE|DR\. JEKYLL WAS QUITE AT EASE|THE CAREW MURDER CASE|INCIDENT OF THE LETTER|INCIDENT OF DR\. LANYON|INCIDENT AT THE WINDOW|THE LAST NIGHT|DR\. LANYON[’']S NARRATIVE|HENRY JEKYLL[’']S FULL STATEMENT OF THE CASE)$/i,
  },
  // The War of the Worlds — H. G. Wells (1898)
  // Preserves Kepler epigraph separately; skips "/", title, author, Contents.
  36: {
    bodyStartAfterPattern: /^BOOK ONE THE COMING OF THE MARTIANS$/i,
    bodyStartPattern: /^I\.?\s+THE EVE OF THE WAR\.?$/i,
    allowSingleRomanI: true,
    frontMatter: [
      {
        title: 'Epigraph',
        startPattern: /^[‘'"]But who shall dwell in these worlds/i,
        endPattern: /^Contents$/i,
      },
    ],
  },
  // The Great Gatsby — F. Scott Fitzgerald (1925)
  // Preserves dedication & Thomas Parke d'Invilliers epigraph separately; restores missing Chapter I.
  64317: {
    bodyStartAfterPattern: /^Table of Contents$/i,
    bodyStartPattern: /^I$/i,
    bodyStartOccurrence: 'first',
    allowSingleRomanI: true,
    firstChapterTitle: 'I',
    frontMatter: [
      {
        title: 'Dedication & Epigraph',
        startPattern: /^Once again to Zelda$/i,
        endPattern: /^I$/i,
      },
    ],
  },
  // The Picture of Dorian Gray — Oscar Wilde (1890)
  // Preserves Oscar Wilde's Preface separately; starts cleanly at Chapter I.
  174: {
    bodyStartAfterPattern: /^Contents$/i,
    bodyStartPattern: /^CHAPTER I\.?$/i,
    bodyStartOccurrence: 'last',
    frontMatter: [
      {
        title: 'The Preface',
        startPattern: /^THE PREFACE$/i,
        endPattern: /^CHAPTER I\.?$/i,
        skipStartHeading: true,
      },
    ],
  },

  // ───────────────────────────── C2 (6) ─────────────────────────────
  // Frankenstein; or, The Modern Prometheus — Mary Shelley (1818)
  // Skips title, author, Contents.
  84: {
    bodyStartAfterPattern: /^CONTENTS$/i,
    bodyStartPattern: /^Letter 1$/i,
    bodyStartOccurrence: 'last',
    chapterHeadingPattern: /^(?:Letter\s+[1-4]|Chapter\s+(?:[1-9]|1\d|2[0-4]))$/i,
  },
  // Dracula — Bram Stoker (1897)
  // Preserves Bram Stoker's prefatory note separately; skips title, colophon, publisher, copyright, dedication, Contents.
  345: {
    bodyStartAfterPattern: /^Contents$/i,
    bodyStartPattern: /^CHAPTER I$/i,
    bodyStartOccurrence: 'last',
    frontMatter: [
      {
        title: 'Prefatory Note',
        startPattern: /^How these papers have been placed in sequence/i,
        endPattern: /^DRACULA$/i,
      },
    ],
  },
  // Pride and Prejudice — Jane Austen (1813)
  // Preserves George Saintsbury's Preface separately; skips George Allen credits & list of illustrations; restores Chapter I.
  1342: {
    bodyStartPattern: /^It is a truth universally acknowledged/i,
    firstChapterTitle: 'CHAPTER I.',
    frontMatter: [
      {
        title: 'Preface — George Saintsbury',
        startPattern: /^PREFACE\.?$/i,
        endPattern: /^PAGE$/i,
        skipStartHeading: true,
      },
    ],
  },
  // Jane Eyre — Charlotte Brontë (1847)
  // Preserves Preface (2nd ed.) & Note to the Third Edition separately; skips title, publisher, copyright, dedication.
  1260: {
    bodyStartPattern: /^CHAPTER I$/i,
    frontMatter: [
      {
        title: 'Preface (Second Edition)',
        startPattern: /^PREFACE$/i,
        endPattern: /^NOTE TO THE THIRD EDITION$/i,
        skipStartHeading: true,
      },
      {
        title: 'Note to the Third Edition',
        startPattern: /^NOTE TO THE THIRD EDITION$/i,
        endPattern: /^CHAPTER I$/i,
        skipStartHeading: true,
      },
    ],
  },
  // Moby-Dick; or, The Whale — Herman Melville (1851)
  // Preserves Etymology & Extracts separately; skips title, author, 135-chapter Contents; restores Chapter 1 Loomings.
  2701: {
    bodyStartAfterPattern: /^CHAPTER 135\.?/i,
    bodyStartPattern: /^CHAPTER 1\.?\s+Loomings\.?$/i,
    bodyStartOccurrence: 'last',
    frontMatter: [
      {
        title: 'Etymology',
        afterPattern: /^Original Transcriber|^Epilogue$/i,
        startPattern: /^ETYMOLOGY\.?$/i,
        endPattern: /^EXTRACTS\.?\s*\(Supplied/i,
        skipStartHeading: true,
      },
      {
        title: 'Extracts (Supplied by a Sub-Sub-Librarian)',
        afterPattern: /^Original Transcriber|^Epilogue$/i,
        startPattern: /^EXTRACTS\.?\s*\(Supplied/i,
        endPattern: /^CHAPTER 1\.?\s+Loomings\.?$/i,
        skipStartHeading: true,
      },
    ],
  },
  // Heart of Darkness — Joseph Conrad (1899)
  // Skips title, author, Contents ("I II III"); restores Part I.
  219: {
    bodyStartAfterPattern: /^Contents$/i,
    bodyStartPattern: /^I$/i,
    bodyStartOccurrence: 'first',
    allowSingleRomanI: true,
    firstChapterTitle: 'I',
  },

  // ─────────────────────── Novas obras aprovadas (5) ───────────────────────
  // Crime and Punishment — Fyodor Dostoevsky, transl. Constance Garnett (1914)
  // Preserves Constance Garnett's Translator's Preface separately; skips title, author, Contents.
  2554: {
    bodyStartAfterPattern: /^PART I$/i,
    bodyStartPattern: /^CHAPTER I$/i,
    bodyStartOccurrence: 'first',
    frontMatter: [
      {
        title: 'Translator’s Preface — Constance Garnett',
        afterPattern: /^EPILOGUE$/i,
        startPattern: /^TRANSLATOR[’']S PREFACE$/i,
        endPattern: /^CRIME AND PUNISHMENT$/i,
        skipStartHeading: true,
      },
    ],
  },
  // The Call of Cthulhu — H. P. Lovecraft (Weird Tales, Feb. 1928)
  // Preserves Algernon Blackwood epigraph separately; skips title, author, Transcriber's Note, illustration caption.
  68283: {
    bodyStartPattern: /^1\.\s+The Horror in Clay\.?$/i,
    chapterHeadingPattern: /^[123]\.\s+(?:The Horror in Clay|The Tale of Inspector Legrasse|The Madness from the Sea)\.?$/i,
    frontMatter: [
      {
        title: 'Epigraph — Algernon Blackwood',
        startPattern: /^"Of such great powers or beings/i,
        endPattern: /^\[Footnote 1:|^1\.\s+The Horror in Clay/i,
      },
    ],
  },
  // The Art of War — Sun Tzu, transl. Lionel Giles (1910)
  // Skips title, subtitle, translator note, editorial extraction note, and Contents.
  17405: {
    bodyStartAfterPattern: /^Contents$/i,
    bodyStartPattern: /^I\.\s+LAYING PLANS$/i,
    bodyStartOccurrence: 'last',
    chapterHeadingPattern: /^[IVXLCDM]{1,4}\.\s+[A-ZŒ\s]{4,40}$/,
  },
  // The Prince — Niccolò Machiavelli, transl. W. K. Marriott (1908)
  // Preserves Marriott's Introduction and Machiavelli's Dedication separately; ends treatise cleanly before bonus essays.
  1232: {
    bodyStartAfterPattern: /^DEDICATION$/i,
    bodyStartPattern: /^CHAPTER I\./i,
    bodyStartOccurrence: 'first',
    bodyEndPattern: /^DESCRIPTION OF THE METHODS ADOPTED BY THE DUKE VALENTINO/i,
    chapterHeadingPattern: /^CHAPTER\s+[IVXLCDM]+\.(?:\[\d+\])?$/i,
    onlyCustomHeadings: true,
    frontMatter: [
      {
        title: 'Introduction — W. K. Marriott',
        afterPattern: /^THE LIFE OF CASTRUCCIO/i,
        startPattern: /^INTRODUCTION$/i,
        endPattern: /^DEDICATION$/i,
        skipStartHeading: true,
      },
      {
        title: 'Dedication — To the Magnificent Lorenzo di Piero de’ Medici',
        afterPattern: /^THE LIFE OF CASTRUCCIO/i,
        startPattern: /^DEDICATION$/i,
        endPattern: /^THE PRINCE$/i,
        skipStartHeading: true,
      },
    ],
  },
  // Meditations — Marcus Aurelius, transl. George Long (1862)
  // Preserves George Long's Introduction separately; skips TOC and old title stub; ends before Appendix/Glossary.
  2680: {
    bodyStartPattern: /^THE FIRST BOOK$/i,
    bodyEndPattern: /^APPENDIX$/i,
    chapterHeadingPattern: /^THE (?:FIRST|SECOND|THIRD|FOURTH|FIFTH|SIXTH|SEVENTH|EIGHTH|NINTH|TENTH|ELEVENTH|TWELFTH) BOOK$/i,
    onlyCustomHeadings: true,
    frontMatter: [
      {
        title: 'Introduction — George Long',
        startPattern: /^INTRODUCTION$/i,
        afterPattern: /^GLOSSARY$/i,
        endPattern: /^MARCUS AURELIUS ANTONINUS THE ROMAN EMPEROR$/i,
        skipStartHeading: true,
      },
    ],
  },
};
