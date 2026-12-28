import "server-only";

import { createHash } from "node:crypto";

import post, {
  type AdminPost,
  AdminPostError,
  type AdminPostListItem,
  type TranslationInputs,
} from "@juun/db/admin/post";
import type { Locale } from "next-intl";

import type {
  PostInput,
  PublishInput,
  RemoveInput,
  RemoveTranslationInput,
  SaveInput,
  UnpublishInput,
} from "@/app/[locale]/admin/posts/_data/schema";
import { getActionSession, requireAdminSession } from "@/lib/server/auth";
import { changeDates, fromDay } from "@/utils/post-dates";

/** A post together with the version that a later save has to match. */
export type EditablePost = AdminPost & { version: string };

/**
 * Thrown by writes when nobody is signed in. They don't redirect like pages do,
 * because leaving the editor would lose the text that was about to be saved.
 */
export class SignedOutError extends Error {
  constructor() {
    super("Signed out");
    this.name = "SignedOutError";
  }
}

async function verifySession() {
  if (!(await getActionSession())) throw new SignedOutError();
}

/**
 * Identify the state of a post by its contents rather than by a timestamp, so
 * changes made directly in the database are noticed too.
 */
function getVersion(current: AdminPost): string {
  return createHash("sha256").update(JSON.stringify(current)).digest("hex");
}

function withVersion(current: AdminPost): EditablePost {
  return { ...current, version: getVersion(current) };
}

/** Abort a write when the post is no longer what the editor was showing. */
function verifyVersion(version: string) {
  return (current: AdminPost) => {
    if (getVersion(current) !== version) throw new AdminPostError("CONFLICT");
  };
}

function toRow({ title, category, tags, image, translations }: PostInput) {
  const entries = Object.entries(translations) as [
    Locale,
    { description: string; content: string },
  ][];

  return {
    title,
    category,
    tags,
    image: image || null,
    translations: Object.fromEntries(
      entries.map(([locale, { description, content }]) => [
        locale,
        { description: description || null, content },
      ]),
    ) as TranslationInputs,
  };
}

/**
 * Everything the CMS does with posts, drafts included.
 *
 * Drafts are visible to the admin only, so each function verifies the session
 * itself instead of trusting its caller. Never cache the results.
 */
namespace adminPost {
  /** Every post with the state of its translations, newest first. */
  export async function all(): Promise<AdminPostListItem[]> {
    await requireAdminSession();
    return post.select.all();
  }

  /** A post with every translation it has, or `null` when it does not exist. */
  export async function byId(id: number): Promise<EditablePost | null> {
    await requireAdminSession();
    const current = await post.select.byId(id);
    return current && withVersion(current);
  }

  /** The name of every tag, to suggest while typing. */
  export async function tags(): Promise<string[]> {
    await requireAdminSession();
    return post.select.tags();
  }

  /** Create a post. Its translations start as drafts. */
  export async function create(input: PostInput): Promise<EditablePost> {
    await verifySession();
    return withVersion(
      await post.create.one({
        ...toRow(input),
        created_at: fromDay(input.date),
      }),
    );
  }

  /** Save the shared fields and the given translations. */
  export async function save(input: SaveInput): Promise<EditablePost> {
    await verifySession();
    const row = toRow(input.post);

    return withVersion(
      await post.update.one(input.id, (current) => {
        verifyVersion(input.version)(current);

        // Emptying a published translation would leave a blank page online.
        const emptied = current.translations.some(
          ({ locale, status }) =>
            status === "PUBLISHED" &&
            row.translations[locale]?.content.trim() === "",
        );
        if (emptied) throw new AdminPostError("EMPTY");

        return {
          ...row,
          ...changeDates(current, {
            date: input.post.date,
            markUpdated: input.markUpdated,
          }),
        };
      }),
    );
  }

  /** Make one translation public. */
  export async function publish(input: PublishInput): Promise<EditablePost> {
    await verifySession();
    return withVersion(
      await post.update.status(input.id, input.locale, "PUBLISHED", {
        check: verifyVersion(input.version),
        dates: (current) =>
          changeDates(current, { date: input.date, markUpdated: false }),
      }),
    );
  }

  /**
   * Turn one translation back into a draft.
   *
   * Works on any version, since taking something offline should not depend on
   * having the latest text. An outdated version stays outdated, so that a later
   * save still notices what changed elsewhere.
   */
  export async function unpublish(
    input: UnpublishInput,
  ): Promise<EditablePost> {
    await verifySession();
    let outdated = false;
    const next = await post.update.status(input.id, input.locale, "DRAFT", {
      check: (current) => {
        outdated = getVersion(current) !== input.version;
      },
    });
    return outdated ? { ...next, version: input.version } : withVersion(next);
  }

  /** Delete a post that has nothing published. */
  export async function remove(input: RemoveInput): Promise<void> {
    await verifySession();
    await post.remove.one(input.id, verifyVersion(input.version));
  }

  /** Delete the draft of one translation. */
  export async function removeTranslation(
    input: RemoveTranslationInput,
  ): Promise<EditablePost> {
    await verifySession();
    return withVersion(
      await post.remove.translation(
        input.id,
        input.locale,
        verifyVersion(input.version),
      ),
    );
  }
}

export default adminPost;
