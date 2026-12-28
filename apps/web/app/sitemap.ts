import type { MetadataRoute } from "next";
import type { Locale } from "next-intl";

import { routing } from "@/i18n/routing";
import cache from "@/lib/cache";
import {
  buildLocalizedUrl,
  getLanguageAlternates,
} from "@/utils/server/metadata";

import { API_KEYS } from "./[locale]/cesium-utils/_data";
import { PLAYGROUND_ITEMS } from "./[locale]/playground/_data";

type SitemapEntry = MetadataRoute.Sitemap[number];

/**
 * Create a sitemap entry with language alternates.
 */
function createEntry(
  path: string,
  locale: Locale,
  lastModified?: Date,
  options?: Partial<SitemapEntry>,
): SitemapEntry {
  return {
    url: buildLocalizedUrl(locale, path),
    lastModified: lastModified ?? new Date(),
    changeFrequency: "weekly",
    priority: 0.6,
    alternates: {
      languages: getLanguageAlternates(path),
    },
    ...options,
  };
}

// Helper to create entries for all locales
function createEntriesForAllLocales(
  path: string,
  lastModified?: Date,
  options?: Partial<SitemapEntry>,
): SitemapEntry[] {
  return routing.locales.map((locale) =>
    createEntry(path, locale, lastModified, options),
  );
}

/**
 * Create entries for database content, only in the locales it is translated into.
 */
function createContentEntries(
  basePath: string,
  locale: Locale,
  items: { id: number; updated_at: Date; locales: Locale[] }[],
): SitemapEntry[] {
  return items.map((item) => {
    const path = `${basePath}/${item.id}`;
    return createEntry(path, locale, item.updated_at, {
      alternates: { languages: getLanguageAlternates(path, item.locales) },
    });
  });
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Static pages
  const staticPages: MetadataRoute.Sitemap = [
    ...createEntriesForAllLocales("", new Date(), { priority: 1.0 }),
    ...createEntriesForAllLocales("/about", undefined, { priority: 0.8 }),
    ...createEntriesForAllLocales("/blog", undefined, { priority: 0.8 }),
    ...createEntriesForAllLocales("/playground", undefined, { priority: 0.8 }),
    ...createEntriesForAllLocales("/cesium-utils", undefined, {
      priority: 0.8,
    }),
  ];

  // Blog posts and timeline items
  const contentEntries = await Promise.all(
    routing.locales.map(async (locale) => {
      const [posts, timelineItems] = await Promise.all([
        cache.post.select.all(locale),
        cache.timeline.select.all("desc", locale),
      ]);

      return [
        ...createContentEntries("/blog", locale, posts),
        ...createContentEntries("/timeline", locale, timelineItems),
      ];
    }),
  );

  // Playground items
  const playgroundEntries = PLAYGROUND_ITEMS.filter((item) =>
    item.href.startsWith("/playground/"),
  ).flatMap((item) =>
    createEntriesForAllLocales(
      item.href,
      item.date instanceof Date ? item.date : new Date(item.date),
    ),
  );

  // Cesium API pages
  const cesiumEntries = API_KEYS.flatMap((api) =>
    createEntriesForAllLocales(`/cesium-utils/${api}`),
  );

  return [
    ...staticPages,
    ...contentEntries.flat(),
    ...playgroundEntries,
    ...cesiumEntries,
  ];
}
