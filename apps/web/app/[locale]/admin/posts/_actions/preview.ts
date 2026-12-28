"use server";

import { getAdminSession } from "@/lib/server/auth";
import md from "@/lib/server/md";

import type { PreviewState } from "../../../playground/input-renderer/_actions/preview-markdown";

/**
 * Render the text of a post for the editor, exactly like the article page.
 */
export async function previewPost(
  _previous: PreviewState,
  markdown: string,
): Promise<PreviewState> {
  if (!(await getAdminSession()))
    return { content: null, error: "You are signed out." };

  try {
    return { content: md.render(await md.parse(markdown)), error: null };
  } catch (error) {
    return {
      content: null,
      error:
        error instanceof Error ? error.message : "Failed to parse markdown",
    };
  }
}
