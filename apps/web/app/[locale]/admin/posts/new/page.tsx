import type { Metadata } from "next";

import { routing } from "@/i18n/routing";
import adminPost from "@/lib/server/admin/post";

import EditorPage from "../_components/editor-page";
import PostEditor from "../_components/post-editor";

export const metadata = { title: "New post" } satisfies Metadata;

async function NewPost() {
  // Verifies the session.
  const tags = await adminPost.tags();

  return <PostEditor tags={tags} initialLocale={routing.defaultLocale} />;
}

export default function NewPostPage() {
  return (
    <EditorPage title="New post">
      <NewPost />
    </EditorPage>
  );
}
