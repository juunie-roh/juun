import { EyeOff } from "lucide-react";
import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { Suspense } from "react";

import {
  BlogContent,
  BlogFooter,
  BlogHeader,
} from "@/app/[locale]/blog/[id]/_components";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import BaseInnerLayout from "@/layouts/base-inner";
import adminPost from "@/lib/server/admin/post";
import { requireAdminSession } from "@/lib/server/auth";
import md from "@/lib/server/md";
import { validateParams } from "@/utils/server/validate";

import PostNotFound from "../../_components/post-not-found";

// Static, because metadata is sent before the session is verified.
export const metadata = { title: "Draft" } satisfies Metadata;

type DraftProps = PageProps<"/[locale]/admin/posts/[id]/preview">;

/**
 * The article as visitors would see it. Drafts are visible to the admin only,
 * so this is the one page that shows them, and nothing here is cached.
 */
async function Draft({ params, searchParams }: DraftProps) {
  await requireAdminSession();

  const validated = await validateParams(params);
  const { lang } = await searchParams;
  if (!validated || !hasLocale(routing.locales, lang)) return <PostNotFound />;

  const post = await adminPost.byId(validated.id);
  const translation = post?.translations.find((t) => t.locale === lang);
  if (!post || !translation) return <PostNotFound />;

  const metadata = { ...post, description: translation.description };

  return (
    <>
      <p className="mt-4 flex flex-wrap items-center justify-center gap-2 rounded-lg border border-dashed p-3 text-sm">
        <EyeOff className="size-4" />
        {translation.status === "DRAFT"
          ? "Draft. Only you can see this page."
          : "Published. Only you can see this preview of it."}
        <Link
          href={`/admin/posts/${post.id}?lang=${lang}`}
          className="underline underline-offset-4"
        >
          Edit
        </Link>
      </p>
      <article className="relative" lang={lang}>
        <BlogHeader metadata={metadata} />
        <BlogContent>
          {md.render(await md.parse(translation.content))}
        </BlogContent>
        <BlogFooter metadata={metadata} />
      </article>
    </>
  );
}

export default function DraftPage(props: DraftProps) {
  return (
    <BaseInnerLayout>
      <main>
        <Suspense fallback={<Skeleton className="h-[75vh] w-full" />}>
          <Draft {...props} />
        </Suspense>
      </main>
    </BaseInnerLayout>
  );
}
