import "server-only";

import { AdminPostError, type AdminPostErrorCode } from "@juun/db/admin/post";
import { updateTag } from "next/cache";
import type { z } from "zod";

import { SignedOutError } from "./post";

export type ActionResult<T> =
  { ok: true; data: T } | { ok: false; error: string };

const messages: Record<AdminPostErrorCode, string> = {
  NOT_FOUND: "It no longer exists. It may have been deleted elsewhere.",
  CONFLICT:
    "This post was changed elsewhere since you opened it. Copy your text, then reload the page.",
  PUBLISHED: "It is published. Unpublish it first.",
  EMPTY: "A published post needs text.",
};

function getMessage(error: unknown): string {
  if (error instanceof SignedOutError)
    return "You are signed out. Sign in from another tab, then try again.";
  if (error instanceof AdminPostError) return messages[error.code];

  console.error("[Admin] Action failed", error);
  return "Something went wrong, so nothing was changed. Try again.";
}

/**
 * Run a write of the CMS and refresh the public pages.
 *
 * Input comes straight from the network, so it is validated here whatever its
 * type says. Failures are returned instead of thrown, which keeps the editor
 * and its unsaved text on screen. The write itself verifies the session.
 */
export async function runAction<S extends z.ZodType, T>(
  schema: S,
  input: unknown,
  write: (input: z.output<S>) => Promise<T>,
): Promise<ActionResult<T>> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid input",
    };
  }

  try {
    const data = await write(parsed.data);
    updateTag("posts");
    return { ok: true, data };
  } catch (error) {
    return { ok: false, error: getMessage(error) };
  }
}
