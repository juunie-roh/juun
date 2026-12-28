import type { Metadata } from "next";
import { hasLocale } from "next-intl";

import { routing } from "@/i18n/routing";
import adminPost from "@/lib/server/admin/post";
import { requireAdminSession } from "@/lib/server/auth";
import { validateParams } from "@/utils/server/validate";

import EditorPage from "../_components/editor-page";
import PostEditor from "../_components/post-editor";
import PostNotFound from "../_components/post-not-found";

export const metadata = { title: "Edit post" } satisfies Metadata;

type EditPostProps = PageProps<"/[locale]/admin/posts/[id]">;

async function EditPost({ params, searchParams }: EditPostProps) {
  await requireAdminSession();

  const validated = await validateParams(params);
  if (!validated) return <PostNotFound />;

  const [post, tags, { lang }] = await Promise.all([
    adminPost.byId(validated.id),
    adminPost.tags(),
    searchParams,
  ]);
  if (!post) return <PostNotFound />;

  const locale = hasLocale(routing.locales, lang)
    ? lang
    : (post.translations[0]?.locale ?? routing.defaultLocale);

  // The key keeps the text of one post out of the editor of another.
  return (
    <PostEditor key={post.id} post={post} tags={tags} initialLocale={locale} />
  );
}

export default function EditPostPage(props: EditPostProps) {
  return (
    <EditorPage title="Edit post">
      <EditPost {...props} />
    </EditorPage>
  );
}
