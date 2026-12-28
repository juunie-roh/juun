"use client";

import React from "react";

import MarkdownEditor from "@/components/markdown-editor/markdown-editor";

import { previewMarkdown } from "../_actions/preview-markdown";

interface MarkdownInputProps {
  initialContent: string;
  initialRendered: React.ReactElement;
}

export default function MarkdownInput({
  initialContent,
  initialRendered,
}: MarkdownInputProps) {
  const [value, setValue] = React.useState(initialContent);

  return (
    <MarkdownEditor
      aria-label="Markdown"
      value={value}
      onChange={setValue}
      previewAction={previewMarkdown}
      initialPreview={initialRendered}
    />
  );
}
