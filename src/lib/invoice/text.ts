/**
 * Text handling shared by the preview and the PDF.
 *
 * The bundled invoice font covers Latin letters, the rupee and euro signs and
 * common punctuation. Anything else would print as a blank box, so it is
 * replaced with "?" before layout: what you see is then exactly what prints.
 */

const EXTRA = new Set([0x2013, 0x2014, 0x2018, 0x2019, 0x201c, 0x201d, 0x2022, 0x2026, 0x20ac, 0x20b9]);

const supported = (code: number) =>
  (code >= 0x20 && code <= 0x7e) || (code >= 0xa0 && code <= 0x17f) || EXTRA.has(code);

/** Single-line text: tabs and line breaks become spaces. */
export function cleanLine(text: string): string {
  return clean(text.replace(/[\r\n\t]+/g, " "));
}

/** Multi-line text: keeps line breaks, tidies the rest. */
export function cleanBlock(text: string): string {
  return clean(text.replace(/\r\n?/g, "\n").replace(/\t/g, " "));
}

function clean(text: string): string {
  let out = "";
  for (const char of text.normalize("NFC")) {
    const code = char.codePointAt(0)!;
    out += code === 0x0a || supported(code) ? char : "?";
  }
  return out;
}

/** Anything that can say how wide a piece of text is, in millimetres. */
export interface TextMeasurer {
  width(text: string, weight: "regular" | "semibold", sizePt: number): number;
}

/** Breaks a very long word that cannot fit on one line, a character at a time. */
function breakWord(word: string, max: number, fits: (s: string) => boolean): string[] {
  const parts: string[] = [];
  let current = "";
  for (const char of word) {
    if (current && !fits(current + char)) {
      parts.push(current);
      current = char;
    } else current += char;
  }
  if (current) parts.push(current);
  return parts.length ? parts : [word];
}

/** Wraps text to a width. Blank lines in the input are kept as blank lines. */
export function wrapText(
  text: string,
  maxWidth: number,
  weight: "regular" | "semibold",
  sizePt: number,
  measurer: TextMeasurer,
): string[] {
  const fits = (s: string) => measurer.width(s, weight, sizePt) <= maxWidth;
  const lines: string[] = [];

  for (const paragraph of text.split("\n")) {
    const words = paragraph.split(/ +/).filter(Boolean);
    if (words.length === 0) {
      lines.push("");
      continue;
    }
    let line = "";
    for (const word of words) {
      const attempt = line ? `${line} ${word}` : word;
      if (fits(attempt)) {
        line = attempt;
        continue;
      }
      if (line) lines.push(line);
      if (fits(word)) line = word;
      else {
        const pieces = breakWord(word, maxWidth, fits);
        lines.push(...pieces.slice(0, -1));
        line = pieces.at(-1) ?? "";
      }
    }
    lines.push(line);
  }
  return lines;
}

/** Shortens text with an ellipsis so it fits one line. */
export function fitText(
  text: string,
  maxWidth: number,
  weight: "regular" | "semibold",
  sizePt: number,
  measurer: TextMeasurer,
): string {
  if (measurer.width(text, weight, sizePt) <= maxWidth) return text;
  let end = text.length;
  while (end > 1 && measurer.width(`${text.slice(0, end)}…`, weight, sizePt) > maxWidth) end -= 1;
  return `${text.slice(0, end).trimEnd()}…`;
}
