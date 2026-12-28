import { NextResponse } from "next/server";
import { z } from "zod";

import { routing } from "@/i18n/routing";
import adminPost from "@/lib/server/admin/post";
import { AdminRoute } from "@/lib/server/auth";
import { toPostMarkdown } from "@/utils/post-markdown";

const paramsSchema = z.object({
  id: z.coerce.number().int().positive().max(2147483647),
  locale: z.enum(routing.locales),
});

/**
 * Download one translation of a post as markdown, in the format of the backups
 * under `app/[locale]/blog/_data`. Drafts are included.
 */
export const GET = AdminRoute(
  async (request, { params }: { params: Promise<{ id: string }> }) => {
    const { id } = await params;
    const locale = new URL(request.url).searchParams.get("locale");

    const parsed = paramsSchema.safeParse({ id, locale });
    if (!parsed.success)
      return new NextResponse("Bad Request", { status: 400 });

    const post = await adminPost.byId(parsed.data.id);
    const translation = post?.translations.find(
      (t) => t.locale === parsed.data.locale,
    );
    if (!post || !translation)
      return new NextResponse("Not Found", { status: 404 });

    return new NextResponse(toPostMarkdown(post, translation), {
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        "Content-Disposition": `attachment; filename="${post.id}.${translation.locale}.md"`,
        "Cache-Control": "private, no-store",
      },
    });
  },
);
