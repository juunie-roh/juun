import { prisma } from "@/client";
import { DEFAULT_LOCALE } from "@/constants";
import type { Prisma } from "@/generated/prisma/client";
import type { Locale } from "@/generated/prisma/enums";
import { SortOrder } from "@/generated/prisma/internal/prismaNamespace";
import type {
  timeline_translationModel,
  timelineModel,
} from "@/generated/prisma/models";

// Base timeline type without translatable fields
type TimelineBase = Pick<
  timelineModel,
  | "id"
  | "title"
  | "category"
  | "article"
  | "playground"
  | "created_at"
  | "updated_at"
> & {
  tags: string[];
  /** Locales this item is actually translated into. */
  locales: Locale[];
};

// Translation fields
type TimelineTranslation = Pick<
  timeline_translationModel,
  "locale" | "description" | "content"
>;

// Timeline with translation (full content)
export type Timeline = TimelineBase & {
  translation: TimelineTranslation;
};

// Timeline without content (for list views)
export type TimelineWithoutContent = TimelineBase & {
  translation: Omit<TimelineTranslation, "content">;
};

const baseSelect = {
  id: true,
  title: true,
  category: true,
  article: true,
  playground: true,
  created_at: true,
  updated_at: true,
  translations: {
    select: { locale: true },
    orderBy: { locale: "asc" },
  },
  timeline_tags: {
    select: { tag: { select: { name: true } } },
    orderBy: { tag: { name: "asc" } },
  },
} satisfies Prisma.timelineSelect;

function toBase({
  translations,
  timeline_tags,
  ...timeline
}: Prisma.timelineGetPayload<{ select: typeof baseSelect }>): TimelineBase {
  return {
    ...timeline,
    tags: timeline_tags.map((tt) => tt.tag.name),
    locales: translations.map((t) => t.locale),
  };
}

/**
 * Every read returns only items translated into the requested locale.
 */
namespace timeline {
  export namespace select {
    /**
     * Get all timeline items with tags without details for a specific locale.
     *
     * Ordered by `created_at`, descending (newest first) by default.
     */
    export async function all(
      order: SortOrder | undefined,
      locale: Locale = DEFAULT_LOCALE,
    ): Promise<TimelineWithoutContent[]> {
      const rows = await prisma.timeline_translation.findMany({
        where: { locale },
        select: {
          locale: true,
          description: true,
          timeline: { select: baseSelect },
        },
        orderBy: { timeline: { created_at: order ?? "desc" } },
      });

      return rows.map(({ timeline, ...translation }) => ({
        ...toBase(timeline),
        translation,
      }));
    }

    /**
     * Get a single timeline item by id with detail for a specific locale.
     *
     * @returns The item, or `null` when it has no `locale` translation.
     */
    export async function byId(
      id: number,
      locale: Locale = DEFAULT_LOCALE,
    ): Promise<Timeline | null> {
      const row = await prisma.timeline_translation.findUnique({
        where: { timeline_id_locale: { timeline_id: id, locale } },
        select: {
          locale: true,
          description: true,
          content: true,
          timeline: { select: baseSelect },
        },
      });

      if (!row) return null;

      const { timeline, ...translation } = row;
      return { ...toBase(timeline), translation };
    }

    /**
     * Get the locales a timeline item is translated into.
     *
     * @returns The locales, or an empty array when the item does not exist.
     */
    export async function locales(id: number): Promise<Locale[]> {
      const rows = await prisma.timeline_translation.findMany({
        where: { timeline_id: id },
        select: { locale: true },
        orderBy: { locale: "asc" },
      });

      return rows.map((row) => row.locale);
    }
  }
}

export default timeline;
