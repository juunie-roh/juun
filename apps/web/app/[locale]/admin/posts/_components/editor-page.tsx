import { Suspense } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import BaseInnerLayout from "@/layouts/base-inner";
import MaxWidthLayout from "@/layouts/max-width";

/** Frame of the pages with the editor, shown while the post is loading. */
export default function EditorPage({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <MaxWidthLayout>
      <BaseInnerLayout>
        <main className="space-y-6 pt-4">
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          <Suspense fallback={<Skeleton className="h-[75vh] w-full" />}>
            {children}
          </Suspense>
        </main>
      </BaseInnerLayout>
    </MaxWidthLayout>
  );
}
