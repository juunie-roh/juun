"use client";

import { ImageUp } from "lucide-react";
import React from "react";

import { Button } from "@/components/ui/button";

import { IMAGE_TYPES } from "../_hooks/use-image-upload";

interface ImageButtonProps extends Omit<
  React.ComponentProps<typeof Button>,
  "onClick" | "onSelect"
> {
  isUploading: boolean;
  multiple?: boolean;
  onSelect: (files: File[]) => void;
}

/** A button that opens the file picker for images. */
export default function ImageButton({
  isUploading,
  multiple,
  onSelect,
  children,
  ...props
}: ImageButtonProps) {
  const inputRef = React.useRef<HTMLInputElement>(null);

  return (
    <>
      <Button
        type="button"
        variant="outline"
        disabled={isUploading}
        onClick={() => inputRef.current?.click()}
        {...props}
      >
        <ImageUp />
        {isUploading ? "Uploading…" : children}
      </Button>
      <input
        ref={inputRef}
        type="file"
        hidden
        accept={IMAGE_TYPES}
        multiple={multiple}
        onChange={(event) => {
          onSelect([...(event.target.files ?? [])]);
          // Lets the same file be picked again.
          event.target.value = "";
        }}
      />
    </>
  );
}
