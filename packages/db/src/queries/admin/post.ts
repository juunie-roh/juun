import { prisma } from "@/client";
import type { Prisma } from "@/generated/prisma/client";
import type {
  ContentStatus,
  Locale,
  PostCategory,
} from "@/generated/prisma/enums";
import type {
  post_translationModel,
  postModel,
} from "@/generated/prisma/models";

type AdminBase = Pick<
  postModel,
  "id" | "title" | "category" | "image" | "created_at" | "updated_at"
> & {
  tags: string[];
};

export type AdminTranslation = Pick<
  post_translationModel,
  "locale" | "status" | "description" | "content" | "word_count"
>;

/** A post with every translation, drafts included. */
export type AdminPost = AdminBase & {
  translations: AdminTranslation[];
};

/** A post for the admin list: every translation, without contents. */
export type AdminPostListItem = AdminBase & {
  translations: Pick<AdminTranslation, "locale" | "status" | "word_count">[];
};

/** Fields shared by every translation. */
export type PostFields = {
  title: string;
  category: PostCategory;
  image: string | null;
  tags: string[];
};

export type TranslationInput = {
  description: string | null;
  content: string;
};

/** Translations to write. Locales left out are not touched. */
export type TranslationInputs = Partial<Record<Locale, TranslationInput>>;

export type CreateInput = PostFields & {
  created_at?: Date;
  translations: TranslationInputs;
};

export type UpdateInput = PostFields & {
  created_at: Date;
  updated_at: Date;
  translations: TranslationInputs;
};

export type AdminPostErrorCode =
  | "NOT_FOUND"
  /** The post changed since the caller read it. */
  | "CONFLICT"
  /** Published content has to be unpublished before it can be removed. */
  | "PUBLISHED"
  /** A translation without content cannot be published. */
  | "EMPTY";

export class AdminPostError extends Error {
  readonly code: AdminPostErrorCode;

  constructor(code: AdminPostErrorCode) {
    super(`Post: ${code}`);
    this.name = "AdminPostError";
    this.code = code;
  }
}

const baseSelect = {
  id: true,
  title: true,
  category: true,
  image: true,
  created_at: true,
  updated_at: true,
  post_tags: {
    select: { tag: { select: { name: true } } },
    orderBy: { tag: { name: "asc" } },
  },
} satisfies Prisma.postSelect;

const fullSelect = {
  ...baseSelect,
  translations: {
    select: {
      locale: true,
      status: true,
      description: true,
      content: true,
      word_count: true,
    },
    orderBy: { locale: "asc" },
  },
} satisfies Prisma.postSelect;

type Transaction = Prisma.TransactionClient;

/**
 * Receives the current state inside the transaction, before anything is
 * written. It can throw to abort, such as on a conflicting change.
 */
export type Check = (current: AdminPost) => void;

async function find(
  client: Transaction,
  id: number,
): Promise<AdminPost | null> {
  const row = await client.post.findUnique({
    where: { id },
    select: fullSelect,
  });
  if (!row) return null;

  const { post_tags, ...post } = row;
  return { ...post, tags: post_tags.map((pt) => pt.tag.name) };
}

/**
 * Lock a post for the rest of the transaction and read it.
 *
 * @throws When it does not exist.
 */
async function lock(tx: Transaction, id: number): Promise<AdminPost> {
  await tx.$queryRaw`SELECT id FROM post WHERE id = ${id} FOR UPDATE`;
  const post = await find(tx, id);
  if (!post) throw new AdminPostError("NOT_FOUND");
  return post;
}

function connectTags(tags: string[]) {
  return [...new Set(tags)].map((name) => ({
    tag: { connectOrCreate: { where: { name }, create: { name } } },
  }));
}

function toRow({ description, content }: TranslationInput) {
  return { description, content, word_count: countWords(content) };
}

function entries(translations: TranslationInputs) {
  return Object.entries(translations) as [Locale, TranslationInput][];
}

/**
 * Count words separated by whitespace, for both English and Korean text.
 */
function countWords(content: string): number {
  return content
    .replace(/[^\p{L}\p{N}\s]/gu, "") // Remove non-letter, non-number characters
    .split(/\s+/)
    .filter((word) => word.length > 0).length;
}

/**
 * Reads that include drafts, and every write.
 *
 * Nothing here checks who is asking. Callers must verify the admin session
 * first, and must not cache the results.
 */
namespace post {
  export namespace select {
    /**
     * Get every post with the state of its translations, newest first.
     */
    export async function all(): Promise<AdminPostListItem[]> {
      const rows = await prisma.post.findMany({
        select: {
          ...baseSelect,
          translations: {
            select: { locale: true, status: true, word_count: true },
            orderBy: { locale: "asc" },
          },
        },
        orderBy: [{ created_at: "desc" }, { id: "desc" }],
      });

      return rows.map(({ post_tags, ...row }) => ({
        ...row,
        tags: post_tags.map((pt) => pt.tag.name),
      }));
    }

    /**
     * Get a post with every translation it has, without any locale fallback.
     */
    export async function byId(id: number): Promise<AdminPost | null> {
      return find(prisma, id);
    }

    /**
     * Get the name of every tag, including those only the timeline uses.
     */
    export async function tags(): Promise<string[]> {
      const rows = await prisma.tag.findMany({
        select: { name: true },
        orderBy: { name: "asc" },
      });
      return rows.map(({ name }) => name);
    }
  }

  export namespace create {
    /**
     * Create a post. Its translations start as drafts.
     */
    export async function one(input: CreateInput): Promise<AdminPost> {
      const { tags, translations, created_at = new Date(), ...fields } = input;

      const { id } = await prisma.post.create({
        data: {
          ...fields,
          // Same instant for both, so an unedited post has equal dates.
          created_at,
          updated_at: created_at,
          translations: {
            create: entries(translations).map(([locale, translation]) => ({
              ...toRow(translation),
              locale,
              status: "DRAFT",
            })),
          },
          post_tags: { create: connectTags(tags) },
        },
        select: { id: true },
      });

      return (await find(prisma, id))!;
    }
  }

  export namespace update {
    /**
     * Update the shared fields and the given translations of a post.
     *
     * The status of an existing translation is kept, a new one starts as a
     * draft, and locales missing from the input are left alone.
     *
     * @param change - Receives the current state inside the transaction and returns
     * what to write. It can throw to abort, such as on a conflicting change.
     */
    export async function one(
      id: number,
      change: (current: AdminPost) => UpdateInput,
    ): Promise<AdminPost> {
      return prisma.$transaction(async (tx) => {
        const { tags, translations, ...fields } = change(await lock(tx, id));

        await tx.post_tag.deleteMany({ where: { post_id: id } });
        await tx.post.update({
          where: { id },
          data: {
            ...fields,
            post_tags: { create: connectTags(tags) },
            translations: {
              upsert: entries(translations).map(([locale, translation]) => ({
                where: { post_id_locale: { post_id: id, locale } },
                create: { ...toRow(translation), locale, status: "DRAFT" },
                update: toRow(translation),
              })),
            },
          },
        });

        return (await find(tx, id))!;
      });
    }

    /**
     * Publish or unpublish one translation of a post.
     *
     * @param options.dates - Dates for the post, asked for when nothing is
     * published yet.
     */
    export async function status(
      id: number,
      locale: Locale,
      status: ContentStatus,
      {
        check,
        dates,
      }: {
        check?: Check;
        dates?: (
          current: AdminPost,
        ) => Pick<AdminPost, "created_at" | "updated_at">;
      } = {},
    ): Promise<AdminPost> {
      return prisma.$transaction(async (tx) => {
        const current = await lock(tx, id);
        check?.(current);
        const target = current.translations.find((t) => t.locale === locale);
        if (!target) throw new AdminPostError("NOT_FOUND");
        if (status === "PUBLISHED" && !target.content.trim())
          throw new AdminPostError("EMPTY");

        await tx.post_translation.update({
          where: { post_id_locale: { post_id: id, locale } },
          data: { status },
        });

        const first = current.translations.every((t) => t.status === "DRAFT");
        if (status === "PUBLISHED" && first && dates)
          await tx.post.update({ where: { id }, data: dates(current) });

        return (await find(tx, id))!;
      });
    }
  }

  export namespace remove {
    /**
     * Delete a post with its translations. Only when none is published.
     */
    export async function one(id: number, check?: Check): Promise<void> {
      await prisma.$transaction(async (tx) => {
        const current = await lock(tx, id);
        check?.(current);
        if (current.translations.some((t) => t.status === "PUBLISHED"))
          throw new AdminPostError("PUBLISHED");

        await tx.post.delete({ where: { id } });
      });
    }

    /**
     * Delete one translation of a post. Only when it is a draft.
     */
    export async function translation(
      id: number,
      locale: Locale,
      check?: Check,
    ): Promise<AdminPost> {
      return prisma.$transaction(async (tx) => {
        const current = await lock(tx, id);
        check?.(current);
        const target = current.translations.find((t) => t.locale === locale);
        if (!target) throw new AdminPostError("NOT_FOUND");
        if (target.status === "PUBLISHED")
          throw new AdminPostError("PUBLISHED");

        await tx.post_translation.delete({
          where: { post_id_locale: { post_id: id, locale } },
        });

        return (await find(tx, id))!;
      });
    }
  }
}

export default post;
