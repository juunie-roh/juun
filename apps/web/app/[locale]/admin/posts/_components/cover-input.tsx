"use client";

import Image from "next/image";
import React from "react";

import { FieldDescription, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

import { COVER_PATTERN } from "../_data/schema";
import { useImageUpload } from "../_hooks/use-image-upload";
import ImageButton from "./image-button";

interface CoverInputProps extends Omit<
  React.ComponentProps<typeof Input>,
  "value" | "onChange"
> {
  value: string;
  onChange: (path: string) => void;
}

/** Path of the cover image, typed or filled in by an upload. */
export default function CoverInput({
  value,
  onChange,
  ...props
}: CoverInputProps) {
  const { upload, isUploading, error } = useImageUpload(onChange);

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <Input
          {...props}
          value={value}
          placeholder="/images/blog/cover.png"
          onChange={(event) => onChange(event.target.value)}
        />
        <ImageButton isUploading={isUploading} onSelect={upload}>
          Upload
        </ImageButton>
      </div>
      {value && COVER_PATTERN.test(value) && (
        <div className="relative aspect-video w-48 overflow-hidden rounded-md bg-muted">
          <Image
            key={value}
            src={value}
            alt="Cover"
            fill
            unoptimized
            className="object-contain"
          />
        </div>
      )}
      <FieldDescription>
        Uploaded images are public right away, even for a draft.
      </FieldDescription>
      <FieldError>{error}</FieldError>
    </div>
  );
}
