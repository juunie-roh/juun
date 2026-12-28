import type { PostCategory } from "@juun/db";
import { z } from "zod";

import { routing } from "@/i18n/routing";

/**
 * Every post category. Listed here because the enum of `@juun/db` comes with
 * the database client, which must stay out of the browser. The type makes
 * a missing or unknown category an error.
 */
const categories: Record<PostCategory, true> = {
  ANALYSIS: true,
  CASE_STUDY: true,
  FIELD_NOTES: true,
  OPINION: true,
};
export const POST_CATEGORIES = Object.keys(categories) as [
  PostCategory,
  ...PostCategory[],
];

const id = z.number().int().positive().max(2147483647);
const locale = z.enum(routing.locales);
const day = z.iso.date("Pick a date");
/** Identifies the state of the post that the editor was opened with. */
const version = z.string().min(1).max(100);

const translation = z.object({
  description: z.string().trim().max(1000, "Keep it under 1000 characters"),
  content: z.string().max(500_000, "The text is too long"),
});

/**
 * What `next/image` can show as a cover: files of this site, and SVG files from
 * elsewhere. It has to resize anything else, which it only does for sites that
 * are allowed in `next.config.ts`.
 */
export const COVER_PATTERN = /^(\/(?!\/)\S*|https:\/\/[^\s?#]+\.svg)?$/;

/**
 * The editor form. Locales left out are not touched when saving.
 */
export const postSchema = z.object({
  title: z.string().trim().min(1, "Enter a title").max(255),
  category: z.enum(POST_CATEGORIES, "Pick a category"),
  tags: z.array(z.string().trim().min(1).max(100)).max(20, "Too many tags"),
  image: z
    .string()
    .trim()
    .max(500)
    .regex(
      COVER_PATTERN,
      "Use a path such as /images/blog/cover.png, or an https link to an SVG file",
    ),
  date: day,
  translations: z.partialRecord(locale, translation),
});

export type PostInput = z.infer<typeof postSchema>;

export const saveSchema = z.object({
  id,
  version,
  markUpdated: z.boolean(),
  post: postSchema,
});

export type SaveInput = z.infer<typeof saveSchema>;

export const publishSchema = z.object({
  id,
  version,
  locale,
  /** Used when no translation of the post is published yet. */
  date: day,
});

export type PublishInput = z.infer<typeof publishSchema>;

export const unpublishSchema = z.object({ id, version, locale });

export type UnpublishInput = z.infer<typeof unpublishSchema>;

export const removeSchema = z.object({ id, version });

export type RemoveInput = z.infer<typeof removeSchema>;

export const removeTranslationSchema = z.object({ id, version, locale });

export type RemoveTranslationInput = z.infer<typeof removeTranslationSchema>;
