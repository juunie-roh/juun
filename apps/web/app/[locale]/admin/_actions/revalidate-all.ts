"use server";

import { revalidatePath, updateTag } from "next/cache";

import { requireAdminSession } from "@/lib/server/auth";

/**
 * TEMPORARY: purge every cached query and prerendered page.
 *
 * Exists so content inserted directly into the database (raw SQL) shows up
 * without a redeploy. Posts edited in the admin pages don't need it, timeline
 * entries do until they can be edited there too.
 */
export async function revalidateAll() {
  await requireAdminSession();

  updateTag("posts");
  updateTag("timelines");
  revalidatePath("/", "layout");
}
