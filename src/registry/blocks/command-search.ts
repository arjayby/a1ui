import type { CommandPaletteItem } from "./command-palette";

export interface CommandMatch {
  /** Higher is a better match. */
  score: number;
  /** Positions in the text of the matched characters, in order. */
  indices: number[];
}

const NO_MATCH = Number.NEGATIVE_INFINITY;
const GAP_OUTER = -0.005;
const GAP_INNER = -0.01;
const RUN = 1;

/** How much a match at each position is worth: word starts and camelCase humps beat mid-word letters. */
function positionBonus(text: string, index: number) {
  if (index === 0) return 0.9;
  const before = text[index - 1];
  if (/[\s\-_/.:]/.test(before)) return 0.8;
  const here = text[index];
  if (before === before.toLowerCase() && here !== here.toLowerCase()) return 0.7;
  return 0;
}

// Letters that are a variant of another one without carrying a separate accent to take off.
const LETTERS: Record<string, string> = {
  ı: "i",
  ł: "l",
  đ: "d",
  ð: "d",
  ħ: "h",
  ø: "o",
  ß: "ss",
  æ: "ae",
  œ: "oe",
  þ: "th",
  ς: "σ",
};

/**
 * Lowercases text and takes its accents off, one written character at a time, so "wisniewska" finds
 * "Wiśniewska". `sources[i]` is where in the text the character behind `folded[i]` starts and ends.
 * Only the accents of Latin, Greek and Cyrillic go: marks in other scripts make different letters.
 */
function fold(text: string) {
  let folded = "";
  const sources: [start: number, end: number][] = [];
  for (const { 0: character, index } of text.matchAll(/\P{M}\p{M}*|\p{M}+/gu)) {
    let plain = character.toLowerCase();
    // Plain English letters have nothing to take off, and a long list folds thousands of them.
    if (plain.length > 1 || plain > "\x7f") {
      plain = plain
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .normalize("NFC")
        .replace(/[ıłđðħøßæœþς]/g, (letter) => LETTERS[letter]);
    }
    folded += plain;
    for (let unit = 0; unit < plain.length; unit++) sources.push([index, index + character.length]);
  }
  return { folded, sources };
}

/**
 * Matches the query's characters in order anywhere in the text, ignoring case and accents, and picks
 * the alignment that favors word starts and unbroken runs. Returns `null` when a character is missing.
 */
export function matchCommand(query: string, text: string): CommandMatch | null {
  const needle = fold(query).folded.replace(/\s+/g, "");
  if (!needle) return { score: 0, indices: [] };
  const { folded: hay, sources } = fold(text);
  const rows = needle.length;
  const columns = hay.length;
  if (rows > columns) return null;

  // ending[i][j]: best score with needle[i] matched exactly at hay[j].
  // within[i][j]: best score for needle[0..i] matched anywhere in hay[0..j].
  const ending: number[][] = [];
  const within: number[][] = [];
  for (let i = 0; i < rows; i++) {
    const endingRow = new Array<number>(columns).fill(NO_MATCH);
    const withinRow = new Array<number>(columns).fill(NO_MATCH);
    const gap = i === rows - 1 ? GAP_OUTER : GAP_INNER;
    let best = NO_MATCH;
    for (let j = 0; j < columns; j++) {
      if (needle[i] === hay[j]) {
        let score = NO_MATCH;
        if (i === 0) score = j * GAP_OUTER + positionBonus(text, sources[j][0]);
        else if (j > 0) {
          score = Math.max(
            within[i - 1][j - 1] + positionBonus(text, sources[j][0]),
            ending[i - 1][j - 1] + RUN,
          );
        }
        endingRow[j] = score;
        best = Math.max(score, best + gap);
      } else {
        best += gap;
      }
      withinRow[j] = best;
    }
    ending.push(endingRow);
    within.push(withinRow);
  }

  const score = within[rows - 1][columns - 1];
  if (score === NO_MATCH) return null;

  // Walk back from the end to recover which characters the best alignment used.
  const used = new Array<number>(rows);
  let inRun = false;
  for (let i = rows - 1, j = columns - 1; i >= 0; i--) {
    for (; j >= 0; j--) {
      if (ending[i][j] !== NO_MATCH && (inRun || ending[i][j] === within[i][j])) {
        inRun = i > 0 && j > 0 && within[i][j] === ending[i - 1][j - 1] + RUN;
        used[i] = j--;
        break;
      }
    }
  }
  // The whole character is marked, with its accent, even when only part of it was typed.
  const indices: number[] = [];
  for (const position of used) {
    const [start, end] = sources[position];
    for (let index = start; index < end; index++) {
      if (index > (indices.at(-1) ?? -1)) indices.push(index);
    }
  }
  return { score, indices };
}

export type Row = {
  item: CommandPaletteItem;
  domId: string;
  indices: number[];
  score: number;
  order: number;
};
export type Section = { key: string; heading?: string; rows: Row[]; best: number; order: number };

/** Filters and ranks one page of items, keeping them under their headings. */
export function buildSections(items: CommandPaletteItem[], query: string, idPrefix: string) {
  const searching = query.trim() !== "";
  const sections = new Map<string, Section>();
  items.forEach((item, order) => {
    let match: CommandMatch | null = { score: 0, indices: [] };
    if (searching) {
      match = matchCommand(query, item.label);
      for (const keyword of item.keywords ?? []) {
        // A keyword hit ranks slightly below the same hit in the label, and marks nothing.
        const hit = matchCommand(query, keyword);
        if (hit && (!match || hit.score * 0.9 > match.score)) {
          match = { score: hit.score * 0.9, indices: match?.indices ?? [] };
        }
      }
    }
    if (!match) return;
    const key = item.group ?? "";
    let section = sections.get(key);
    if (!section) {
      section = { key, heading: item.group, rows: [], best: NO_MATCH, order };
      sections.set(key, section);
    }
    section.rows.push({ item, domId: `${idPrefix}-${order}`, order, ...match });
    section.best = Math.max(section.best, match.score);
  });

  const ordered = [...sections.values()];
  if (searching) {
    for (const section of ordered) section.rows.sort((a, b) => b.score - a.score || a.order - b.order);
    ordered.sort((a, b) => b.best - a.best || a.order - b.order);
  } else {
    ordered.sort((a, b) => Number(a.key !== "") - Number(b.key !== "") || a.order - b.order);
  }
  return ordered;
}
