"use client";

import type { Locale } from "next-intl";
import React from "react";

import MarkdownEditor from "@/components/markdown-editor/markdown-editor";
import { FieldDescription, FieldError } from "@/components/ui/field";

import { previewPost } from "../_actions/preview";
import { useImageUpload } from "../_hooks/use-image-upload";
import ImageButton from "./image-button";

/**
 * Insert text at the cursor as if it was typed, which keeps undo working.
 */
function insertText(textarea: HTMLTextAreaElement, text: string) {
  textarea.focus();
  const isFocused = document.activeElement === textarea;
  if (isFocused && document.execCommand("insertText", false, text)) return;

  // The textarea is hidden while a phone shows the preview.
  const { selectionStart, selectionEnd } = textarea;
  textarea.setRangeText(text, selectionStart, selectionEnd, "end");
  textarea.dispatchEvent(new Event("input", { bubbles: true }));
}

/** Pick the images out of pasted or dropped files. */
function getImages(data: DataTransfer): File[] {
  return [...data.files].filter((file) => file.type.startsWith("image/"));
}

interface TextInputProps extends Omit<
  React.ComponentProps<typeof MarkdownEditor>,
  "previewAction" | "initialPreview" | "ref"
> {
  lang: Locale;
}

/** Markdown text of a post. Images can be picked, pasted or dropped into it. */
export default function TextInput(props: TextInputProps) {
  const ref = React.useRef<HTMLTextAreaElement>(null);
  const { upload, isUploading, error } = useImageUpload((src, file) => {
    if (!ref.current) return;
    const alt = file.name.replace(/\.[^.]*$/, "").replace(/[[\]\\]/g, "");
    insertText(ref.current, `![${alt}](${src})`);
  });

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <ImageButton
          size="sm"
          isUploading={isUploading}
          multiple
          onSelect={upload}
        >
          Insert image
        </ImageButton>
        <FieldDescription>
          Or paste or drop one into the text. Images are public right away, even
          for a draft.
        </FieldDescription>
      </div>
      <FieldError>{error}</FieldError>
      <div className="h-[75vh] min-h-96 rounded-lg border">
        <MarkdownEditor
          {...props}
          ref={ref}
          previewAction={previewPost}
          onPaste={(event) => {
            // Text copied from an office document comes with a picture of it.
            if (event.clipboardData.types.includes("text/plain")) return;
            const images = getImages(event.clipboardData);
            if (images.length === 0) return;
            event.preventDefault();
            upload(images);
          }}
          onDrop={(event) => {
            if (event.dataTransfer.files.length === 0) return;
            // The browser would open the file in place of the editor.
            event.preventDefault();
            upload(getImages(event.dataTransfer));
          }}
        />
      </div>
    </div>
  );
}
