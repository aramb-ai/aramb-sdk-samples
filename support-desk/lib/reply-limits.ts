/** Longest reply that is formatted; a longer one is shown as plain text. */
const MAX_LENGTH = 10_000;

/** 10 quote or list markers opening one line. */
const DEEP_LINE = /^(?:[ \t]*(?:>|[-+*](?=\s)|\d{1,9}[.)](?=\s))){10}/m;

/** A table row of more than 20 cells. Every row is padded to the widest, so a wide table multiplies. */
const WIDE_ROW = /^(?:[^|\n]*\|){21}/m;

/** What can open or close a nested link, image or emphasis; `snake_case` can't. */
const INLINE_MARKERS = /\[|[*~]+|(?<!\w)_+|_+(?!\w)/g;
const MAX_INLINE_MARKERS = 300;

/**
 * `true` when a reply is cheap enough to format on the page's main thread. The
 * time a markdown parser needs grows much faster than its input when markers
 * nest: `- ` 2,000 times takes seconds and then overflows the stack. Real
 * replies stay far below these limits.
 */
export function canFormat(text: string): boolean {
  if (text.length > MAX_LENGTH || DEEP_LINE.test(text) || WIDE_ROW.test(text)) return false;
  // Links and emphasis nest only within one paragraph, so count per block.
  return text.split(/\n[ \t]*\n/).every((block) => (block.match(INLINE_MARKERS)?.length ?? 0) <= MAX_INLINE_MARKERS);
}
