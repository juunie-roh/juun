import type { Locale } from "next-intl";

/** Too little text to tell a language from the names and terms in it. */
const MIN_LETTERS = 40;

/** Code and links are the same in every language. */
const NEUTRAL = /```[\s\S]*?(?:```|$)|`[^`\n]*`|https?:\/\/\S+/g;

/**
 * Whether a text is probably written in another language than its locale.
 *
 * Only tells Korean from everything else, which is enough for the two
 * languages of this site. Korean articles use many English terms, so little
 * Hangul is needed for a text to count as Korean.
 */
export function isWrongLanguage(locale: Locale, text: string): boolean {
  const letters = text.replace(NEUTRAL, " ").match(/\p{L}/gu) ?? [];
  if (letters.length < MIN_LETTERS) return false;

  const hangul = letters.filter((letter) => /\p{sc=Hangul}/u.test(letter));
  const share = hangul.length / letters.length;
  return locale === "ko" ? share < 0.1 : share > 0.3;
}
