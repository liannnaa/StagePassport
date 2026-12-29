const NON_LATIN_LETTER = /[^\P{L}\p{Script=Latin}]/u;

function cleanText(value: string, removed: RegExp): string {
  return value.replace(removed, '').replace(/\s+/g, ' ').trim();
}

// Keys are Firestore document IDs, so changing one for an existing name orphans its entry.
export function normalizeCatalogText(value: string): string {
  const text = value.trim().toLowerCase();
  const latinKey = cleanText(text, /[^a-z0-9\s-]/g);

  if (latinKey && !NON_LATIN_LETTER.test(text)) return latinKey;

  const normalized = text.normalize('NFKC');
  const key = cleanText(normalized, /[^\p{L}\p{M}\p{N}\s-]/gu);

  if (key || !normalized) return key;

  // A name made only of symbols still needs its own valid ID, and "/" or "." isn't one.
  return ['u', ...Array.from(normalized, (char) => char.codePointAt(0)!.toString(16))].join('-');
}
