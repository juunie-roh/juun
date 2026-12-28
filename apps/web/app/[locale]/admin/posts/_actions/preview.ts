"use server";

import type { PreviewState } from "@/components/markdown-editor/markdown-editor";
import { getActionSession } from "@/lib/server/auth";
import md from "@/lib/server/md";

/**
 * Render the text of a post for the editor, exactly like the article page.
 */
export async function previewPost(
  _previous: PreviewState,
  markdown: string,
): Promise<PreviewState> {
  if (!(await getActionSession()))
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
