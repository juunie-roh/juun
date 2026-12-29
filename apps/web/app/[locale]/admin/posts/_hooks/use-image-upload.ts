import React from "react";

/** Formats that the server accepts. */
export const IMAGE_TYPES =
  "image/png,image/jpeg,image/gif,image/webp,image/avif";

const MAX_BYTES = 4 * 1024 * 1024;

async function uploadImage(file: File): Promise<string> {
  // The server checks this too, but Vercel's own limit would answer first.
  if (file.size > MAX_BYTES) throw new Error("The image is larger than 4 MB.");

  const query = new URLSearchParams({ filename: file.name });
  let response: Response;
  try {
    response = await fetch(`/api/admin/images/put?${query}`, {
      method: "POST",
      body: file,
    });
  } catch {
    throw new Error("The server could not be reached.");
  }

  if (response.status === 401)
    throw new Error("You are signed out. Sign in from another tab first.");

  const result: { src?: string; error?: string } = await response
    .json()
    .catch(() => ({}));
  if (!result.src) throw new Error(result.error ?? "The upload failed.");
  return result.src;
}

/**
 * Upload images one after another.
 *
 * @param onUpload - Called with the path of every image that was stored.
 */
export function useImageUpload(onUpload: (src: string, file: File) => void) {
  const [isUploading, startTransition] = React.useTransition();
  const [error, setError] = React.useState<string | null>(null);

  const upload = (files: Iterable<File>) => {
    const images = [...files];
    if (images.length === 0) return;

    setError(null);
    startTransition(async () => {
      for (const image of images) {
        try {
          onUpload(await uploadImage(image), image);
        } catch (e) {
          setError(e instanceof Error ? e.message : "The upload failed.");
          return;
        }
      }
    });
  };

  return { upload, isUploading, error };
}
