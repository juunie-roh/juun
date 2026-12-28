import type { PostCategory } from "@juun/db";
import type { AdminPost } from "@juun/db/admin/post";
import type { Locale } from "next-intl";

import { routing } from "@/i18n/routing";
import { toDay } from "@/utils/post-dates";

import type { PostInput } from "./schema";

type TranslationValues = { description: string; content: string };

/**
 * State of the editor. Unlike {@link PostInput}, it has every language, blank
 * when the post is not translated into it.
 */
export type PostValues = Omit<PostInput, "translations"> & {
  translations: Record<Locale, TranslationValues>;
};

/**
 * Get the form values of a post, or of a new one.
 *
 * A missing translation starts blank. It is never filled with the text of
 * another language, which would be saved as if it were a translation.
 */
export function toValues(post?: AdminPost): PostValues {
  const translations = routing.locales.map((locale) => {
    const translation = post?.translations.find((t) => t.locale === locale);
    return [
      locale,
      {
        description: translation?.description ?? "",
        content: translation?.content ?? "",
      },
    ];
  });

  return {
    title: post?.title ?? "",
    // Blank until one is picked, which the schema insists on.
    category: post?.category ?? ("" as PostCategory),
    tags: post?.tags ?? [],
    image: post?.image ?? "",
    date: toDay(post?.created_at ?? new Date()),
    translations: Object.fromEntries(
      translations,
    ) as PostValues["translations"],
  };
}

/**
 * Languages that a save has to write: those that changed, unless they are
 * still missing and blank.
 */
export function getChangedLocales(
  values: PostValues,
  post?: AdminPost,
): Locale[] {
  const before = toValues(post).translations;

  return routing.locales.filter((locale) => {
    const { description, content } = values.translations[locale];
    const changed =
      description !== before[locale].description ||
      content !== before[locale].content;
    const exists = post?.translations.some((t) => t.locale === locale);

    return changed && (exists || !!description.trim() || !!content.trim());
  });
}

/**
 * Turn the form values into what the server should save.
 */
export function toInput(values: PostValues, post?: AdminPost): PostInput {
  return {
    ...values,
    translations: Object.fromEntries(
      getChangedLocales(values, post).map((locale) => [
        locale,
        values.translations[locale],
      ]),
    ),
  };
}

/**
 * Whether saving changes something that visitors can see.
 */
export function isLiveChange(values: PostValues, post?: AdminPost): boolean {
  if (!post) return false;

  const published = post.translations
    .filter((t) => t.status === "PUBLISHED")
    .map((t) => t.locale);
  if (published.length === 0) return false;

  // The other fields are shared, so they show up in every published language.
  const before = toValues(post);
  const isSharedChange = (
    ["title", "category", "tags", "image", "date"] as const
  ).some((key) => JSON.stringify(values[key]) !== JSON.stringify(before[key]));

  return (
    isSharedChange ||
    getChangedLocales(values, post).some((locale) => published.includes(locale))
  );
}
