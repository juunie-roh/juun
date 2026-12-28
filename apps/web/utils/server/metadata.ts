import "server-only";

import type { Metadata } from "next";
import type { Locale } from "next-intl";
import { getTranslations } from "next-intl/server";

import { routing } from "@/i18n/routing";

export const BASE_URL =
  process.env.NEXT_PUBLIC_BASE_URL ?? ("https://juun.vercel.app" as const);

/**
 * Build a full URL with locale prefix for a given path.
 * @param locale - The locale code (e.g., "ko", "en").
 * @param path - The path without locale (e.g., "/blog", "/blog/1"). Root "/" and "" both resolve without trailing slash.
 * @returns Full URL string (e.g., "https://juun.vercel.app/ko/blog").
 */
export function buildLocalizedUrl(locale: string, path: string = "") {
  const normalizedPath =
    path === "/" ? "" : path.startsWith("/") ? path : path ? `/${path}` : "";
  const pathname = `/${locale}${normalizedPath}`;
  return new URL(pathname, BASE_URL).toString();
}

/**
 * Absolute URL per locale the page exists in, plus the `x-default` one.
 */
export type LanguageAlternates = Partial<Record<Locale, string>> & {
  "x-default": string;
};

/**
 * Pick the locale to offer when the requested one is unavailable (`x-default`).
 * @param locales - Locales the page exists in.
 * @returns The site's default locale when available, otherwise the first one.
 */
export function getDefaultLocale(locales: readonly Locale[]): Locale {
  return locales.includes(routing.defaultLocale)
    ? routing.defaultLocale
    : (locales[0] ?? routing.defaultLocale);
}

/**
 * Generate language alternates for a given path.
 * @param path - The path without locale (e.g., "/blog", "/blog/1", "/playground").
 * @param locales - Locales the page exists in. Defaults to every locale; pass the translated ones for database content.
 * @returns Language alternates object for Next.js metadata.
 */
export function getLanguageAlternates(
  path: string = "",
  locales: readonly Locale[] = routing.locales,
): LanguageAlternates {
  return {
    ...Object.fromEntries(
      locales.map((locale) => [locale, buildLocalizedUrl(locale, path)]),
    ),
    "x-default": buildLocalizedUrl(getDefaultLocale(locales), path),
  };
}

/**
 * Metadata for database content that is not translated into the requested locale.
 * @param locale - The requested locale.
 * @param path - The path without locale (e.g., "/blog/15").
 * @param locales - Locales the content exists in.
 * @returns Metadata that keeps the notice out of search results and points to the existing translations.
 */
export async function getTranslationMissingMetadata(
  locale: Locale,
  path: string,
  locales: readonly Locale[],
): Promise<Metadata> {
  const t = await getTranslations({
    locale,
    namespace: "/.translation-missing",
  });

  return {
    title: t("title"),
    description: t("description", { locale: getDefaultLocale(locales) }),
    alternates: { languages: getLanguageAlternates(path, locales) },
    // `notFound()` adds this tag by itself, but the notice renders normally.
    robots: { index: false, follow: true },
  };
}

/**
 * Generate canonical URL for a given path and locale.
 * @param locale - The current locale.
 * @param path - The path without locale (e.g., "/blog", "/blog/1").
 * @returns Canonical URL string.
 */
export function getCanonicalUrl(locale: Locale, path: string = "") {
  return buildLocalizedUrl(locale, path);
}
