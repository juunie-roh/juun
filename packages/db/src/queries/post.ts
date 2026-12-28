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
  /** Locales this post is actually translated into. */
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

// Input for creating posts
export type Input = {
  title: string;
  category: PostCategory;
  image?: string | null;
  tags: string[];
  translations: {
    locale: Locale;
    description?: string | null;
    content: string;
  }[];
};

const baseSelect = {
  id: true,
  title: true,
  category: true,
  image: true,
  created_at: true,
  updated_at: true,
  translations: {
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
 * List posts translated into `locale`, newest first, without contents.
 *
 * Reads from the translation side, so a post without a `locale` translation
 * has no row to return. There is deliberately no fallback to another locale.
 */
async function list(
  locale: Locale,
  where?: Prisma.postWhereInput,
): Promise<PostWithoutContent[]> {
  const rows = await prisma.post_translation.findMany({
    where: { locale, post: where },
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
 * Every read returns only posts translated into the requested locale.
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
     * @returns The post, or `null` when it has no `locale` translation.
     */
    export async function byId(
      id: number,
      locale: Locale = DEFAULT_LOCALE,
    ): Promise<Post | null> {
      const row = await prisma.post_translation.findUnique({
        where: { post_id_locale: { post_id: id, locale } },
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
     * Get the locales a post is translated into.
     *
     * @returns The locales, or an empty array when the post does not exist.
     */
    export async function locales(id: number): Promise<Locale[]> {
      const rows = await prisma.post_translation.findMany({
        where: { post_id: id },
        select: { locale: true },
        orderBy: { locale: "asc" },
      });

      return rows.map((row) => row.locale);
    }
  }

  export namespace create {
    /**
     * Create a new post with translations and tags.
     *
     * Tags are created if they don't exist (connectOrCreate pattern)
     * Word count is automatically calculated from content for each translation.
     */
    export async function one(input: Input): Promise<PostBase> {
      const { title, category, image, tags, translations } = input;

      const post = await prisma.post.create({
        data: {
          title,
          category,
          image,
          translations: {
            create: translations.map((t) => ({
              locale: t.locale,
              description: t.description,
              content: t.content,
              word_count: calculateWordCount(t.content),
            })),
          },
          post_tags: {
            create: tags.map((tagName) => ({
              tag: {
                connectOrCreate: {
                  where: { name: tagName },
                  create: { name: tagName },
                },
              },
            })),
          },
        },
        select: baseSelect,
      });

      return toBase(post);
    }

    /**
     * Calculate word count from content
     * Counts words separated by whitespace, handling both English and Korean text.
     */
    function calculateWordCount(content: string): number {
      return content
        .replace(/[^\p{L}\p{N}\s]/gu, "") // Remove non-letter, non-number characters
        .split(/\s+/)
        .filter((word) => word.length > 0).length;
    }
  }
}

export default post;
