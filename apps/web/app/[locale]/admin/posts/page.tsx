import { Plus } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "@/i18n/navigation";
import BaseInnerLayout from "@/layouts/base-inner";
import MaxWidthLayout from "@/layouts/max-width";
import adminPost from "@/lib/server/admin/post";

import PostTable from "./_components/post-table";

export const metadata = { title: "Posts" } satisfies Metadata;

/** Reads the session and drafts, which are never cached or prerendered. */
async function Posts() {
  return <PostTable posts={await adminPost.all()} />;
}

export default function AdminPostsPage() {
  return (
    <MaxWidthLayout>
      <BaseInnerLayout>
        <main className="space-y-6 pt-4">
          <div className="flex items-center justify-between gap-4">
            <h1 className="text-2xl font-semibold tracking-tight">Posts</h1>
            <Button asChild>
              <Link href="/admin/posts/new">
                <Plus />
                New post
              </Link>
            </Button>
          </div>
          <Suspense fallback={<Skeleton className="h-96 w-full" />}>
            <Posts />
          </Suspense>
        </main>
      </BaseInnerLayout>
    </MaxWidthLayout>
  );
}
