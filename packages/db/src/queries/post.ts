import { prisma } from "@/client";
import { DEFAULT_LOCALE } from "@/constants";
import type { Prisma } from "@/generated/prisma/client";
import type { Locale, PostCategory } from "@/generated/prisma/enums";
import type {
  post_translationModel,
  postModel,
} from "@/generated/prisma/models";

// Base post type without translatable fields
export type PostBase = Pick<
  postModel,
  "id" | "title" | "category" | "image" | "created_at" | "updated_at"
> & {
  tags: string[];
  /** Locales this post is published in. */
  locales: Locale[];
};

// Translation fields
type PostTranslation = Pick<
  post_translationModel,
  "locale" | "description" | "content" | "word_count"
>;

// Post with translation (full content)
export type Post = PostBase & {
  translation: PostTranslation;
};

// Post without content (for list views)
export type PostWithoutContent = PostBase & {
  translation: Omit<PostTranslation, "content">;
};

/**
 * Drafts are visible to the admin only, so every query in this file filters on
 * this. Drafts are read through `@juun/db/admin/post`.
 */
const published = { status: "PUBLISHED" } as const;

const baseSelect = {
  id: true,
  title: true,
  category: true,
  image: true,
  created_at: true,
  updated_at: true,
  translations: {
    where: published,
    select: { locale: true },
    orderBy: { locale: "asc" },
  },
  post_tags: {
    select: { tag: { select: { name: true } } },
    orderBy: { tag: { name: "asc" } },
  },
} satisfies Prisma.postSelect;

function toBase({
  translations,
  post_tags,
  ...post
}: Prisma.postGetPayload<{ select: typeof baseSelect }>): PostBase {
  return {
    ...post,
    tags: post_tags.map((pt) => pt.tag.name),
    locales: translations.map((t) => t.locale),
  };
}

/**
 * List posts published in `locale`, newest first, without contents.
 *
 * Reads from the translation side, so a post without a published `locale`
 * translation has no row to return. There is deliberately no fallback to another locale.
 */
async function list(
  locale: Locale,
  where?: Prisma.postWhereInput,
): Promise<PostWithoutContent[]> {
  const rows = await prisma.post_translation.findMany({
    where: { ...published, locale, post: where },
    select: {
      locale: true,
      description: true,
      word_count: true,
      post: { select: baseSelect },
    },
    orderBy: { post: { created_at: "desc" } },
  });

  return rows.map(({ post, ...translation }) => ({
    ...toBase(post),
    translation,
  }));
}

/**
 * Every read returns only posts published in the requested locale.
 */
namespace post {
  export namespace select {
    /**
     * Get all posts without contents for a specific locale.
     */
    export async function all(
      locale: Locale = DEFAULT_LOCALE,
    ): Promise<PostWithoutContent[]> {
      return list(locale);
    }

    /**
     * Get all posts having every one of the `tags`, without contents.
     */
    export async function byTags(
      tags: string[],
      locale: Locale = DEFAULT_LOCALE,
    ): Promise<PostWithoutContent[]> {
      return list(locale, {
        AND: tags.map((name) => ({ post_tags: { some: { tag: { name } } } })),
      });
    }

    /**
     * Get all posts classified with `category` without contents.
     *
     * @see {@link PostCategory}
     */
    export async function byCategory(
      category: PostCategory,
      locale: Locale = DEFAULT_LOCALE,
    ): Promise<PostWithoutContent[]> {
      return list(locale, { category });
    }

    /**
     * Get a single post by id with content for a specific locale.
     *
     * @returns The post, or `null` when it is not published in `locale`.
     */
    export async function byId(
      id: number,
      locale: Locale = DEFAULT_LOCALE,
    ): Promise<Post | null> {
      const row = await prisma.post_translation.findUnique({
        where: { post_id_locale: { post_id: id, locale }, ...published },
        select: {
          locale: true,
          description: true,
          content: true,
          word_count: true,
          post: { select: baseSelect },
        },
      });

      if (!row) return null;

      const { post, ...translation } = row;
      return { ...toBase(post), translation };
    }

    /**
     * Get the locales a post is published in.
     *
     * @returns The locales, or an empty array when the post does not exist or is
     * a draft in every locale.
     */
    export async function locales(id: number): Promise<Locale[]> {
      const rows = await prisma.post_translation.findMany({
        where: { ...published, post_id: id },
        select: { locale: true },
        orderBy: { locale: "asc" },
      });

      return rows.map((row) => row.locale);
    }
  }
}

export default post;
