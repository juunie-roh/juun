"use client";

import React from "react";
import { type Control, Controller } from "react-hook-form";

import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { capitalize } from "@/utils/string";

import type { PostValues } from "../_data/form";
import { POST_CATEGORIES } from "../_data/schema";
import TagInput from "./tag-input";

interface PostFieldsProps {
  control: Control<PostValues>;
  /** Every tag in use. */
  tags: string[];
  /** Whether any language is published. Until then, publishing sets the date. */
  isPublished: boolean;
}

/** Fields shared by every language. */
export default function PostFields({
  control,
  tags,
  isPublished,
}: PostFieldsProps) {
  // Next.js keeps recent pages mounted, so fixed ids would not be unique.
  const id = React.useId();

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Controller
        control={control}
        name="title"
        render={({ field, fieldState: { invalid, error } }) => (
          <Field data-invalid={invalid} className="md:col-span-2">
            <FieldLabel htmlFor={`${id}-title`}>Title</FieldLabel>
            <Input {...field} id={`${id}-title`} aria-invalid={invalid} />
            <FieldDescription>
              {/\p{sc=Hangul}/u.test(field.value)
                ? "The title font has no Korean letters, so this will not look like the other titles."
                : "The same in every language."}
            </FieldDescription>
            <FieldError errors={[error]} />
          </Field>
        )}
      />
      <Controller
        control={control}
        name="category"
        render={({ field, fieldState: { invalid, error } }) => (
          <Field data-invalid={invalid}>
            <FieldLabel htmlFor={`${id}-category`}>Category</FieldLabel>
            <Select value={field.value} onValueChange={field.onChange}>
              <SelectTrigger
                ref={field.ref}
                id={`${id}-category`}
                aria-invalid={invalid}
                onBlur={field.onBlur}
              >
                <SelectValue placeholder="Pick a category" />
              </SelectTrigger>
              <SelectContent>
                {POST_CATEGORIES.map((category) => (
                  <SelectItem key={category} value={category}>
                    {capitalize(category, /_+/g)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FieldError errors={[error]} />
          </Field>
        )}
      />
      <Controller
        control={control}
        name="tags"
        render={({ field, fieldState: { invalid, error } }) => (
          <Field data-invalid={invalid}>
            <FieldLabel htmlFor={`${id}-tags`}>Tags</FieldLabel>
            <TagInput
              {...field}
              id={`${id}-tags`}
              aria-invalid={invalid}
              suggestions={tags}
            />
            <FieldError errors={[error]} />
          </Field>
        )}
      />
      <Controller
        control={control}
        name="image"
        render={({ field, fieldState: { invalid, error } }) => (
          <Field data-invalid={invalid}>
            <FieldLabel htmlFor={`${id}-image`}>Cover image</FieldLabel>
            <Input
              {...field}
              id={`${id}-image`}
              aria-invalid={invalid}
              placeholder="/images/blog/cover.png"
            />
            <FieldError errors={[error]} />
          </Field>
        )}
      />
      {isPublished && (
        <Controller
          control={control}
          name="date"
          render={({ field, fieldState: { invalid, error } }) => (
            <Field data-invalid={invalid}>
              <FieldLabel htmlFor={`${id}-date`}>Date</FieldLabel>
              <Input
                {...field}
                id={`${id}-date`}
                type="date"
                aria-invalid={invalid}
              />
              <FieldError errors={[error]} />
            </Field>
          )}
        />
      )}
    </div>
  );
}
