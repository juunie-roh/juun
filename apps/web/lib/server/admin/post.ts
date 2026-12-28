import "server-only";

import post, {
  type AdminPost,
  type AdminPostListItem,
} from "@juun/db/admin/post";

import { requireAdminSession } from "@/lib/server/auth";

/**
 * Reads that include drafts, for admin pages and Route Handlers.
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
  export async function byId(id: number): Promise<AdminPost | null> {
    await requireAdminSession();
    return post.select.byId(id);
  }
}

export default adminPost;
