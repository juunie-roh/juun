import { put } from "@vercel/blob";
import { NextResponse } from "next/server";
import probe from "probe-image-size";

import { AdminRoute } from "@/lib/server/auth";

/** Vercel rejects request bodies over 4.5 MB before they get here. */
const MAX_BYTES = 4 * 1024 * 1024;

/**
 * Formats to accept, by the type that is detected from the bytes. The file name
 * and the type sent by the browser can claim anything. No SVG, because it can
 * contain scripts and is served from this site.
 */
const FORMATS: Record<string, { extension: string; contentType: string }> = {
  png: { extension: "png", contentType: "image/png" },
  jpg: { extension: "jpg", contentType: "image/jpeg" },
  gif: { extension: "gif", contentType: "image/gif" },
  webp: { extension: "webp", contentType: "image/webp" },
  avif: { extension: "avif", contentType: "image/avif" },
};

function fail(error: string, status: number) {
  return NextResponse.json({ error }, { status });
}

/** Turn a file name into the readable part of the blob key. */
function toSlug(filename: string): string {
  const slug = filename
    .replace(/\.[^.]*$/, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return slug || "image";
}

/**
 * Store an image for the blog, sent as the body of the request.
 *
 * `/images/*` serves whatever is in the store to anyone, so an image is public
 * from the moment it is uploaded, even while its post is a draft.
 */
export const POST = AdminRoute(async (request) => {
  const tooLarge = "The image is larger than 4 MB.";
  if (Number(request.headers.get("content-length")) > MAX_BYTES)
    return fail(tooLarge, 413);

  const bytes = Buffer.from(await request.arrayBuffer());
  if (bytes.length > MAX_BYTES) return fail(tooLarge, 413);

  const format = FORMATS[probe.sync(bytes)?.type ?? ""];
  if (!format) return fail("Use a PNG, JPEG, GIF, WebP or AVIF image.", 415);

  const slug = toSlug(new URL(request.url).searchParams.get("filename") ?? "");

  try {
    const { pathname } = await put(
      `images/blog/${slug}.${format.extension}`,
      bytes,
      {
        access: "private",
        contentType: format.contentType,
        // Images are cached for good, so an existing one must never change.
        addRandomSuffix: true,
        allowOverwrite: false,
      },
    );
    return NextResponse.json({ src: `/${pathname}` });
  } catch (error) {
    console.error("[Admin] Image upload failed", error);
    return fail("The image could not be stored. Try again.", 502);
  }
});
