"use client";

import { TriangleAlert } from "lucide-react";
import type { Locale } from "next-intl";
import React from "react";
import { type Control, Controller } from "react-hook-form";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";

import type { PostValues } from "../_data/form";
import { LOCALE_NAMES } from "../_data/locales";
import TextInput from "./text-input";

interface TranslationFieldsProps {
  control: Control<PostValues>;
  locale: Locale;
  isWrongLanguage: boolean;
}

/** The text of a post in one language. */
export default function TranslationFields({
  control,
  locale,
  isWrongLanguage,
}: TranslationFieldsProps) {
  // Next.js keeps recent pages mounted, so fixed ids would not be unique.
  const id = React.useId();

  return (
    <div className="space-y-6">
      {isWrongLanguage && (
        <Alert variant="destructive">
          <TriangleAlert />
          <AlertDescription>
            This text does not look like {LOCALE_NAMES[locale]}. Check that you
            are on the right tab.
          </AlertDescription>
        </Alert>
      )}
      <Controller
        control={control}
        name={`translations.${locale}.description`}
        render={({ field, fieldState: { invalid, error } }) => (
          <Field data-invalid={invalid}>
            <FieldLabel htmlFor={`${id}-description`}>Description</FieldLabel>
            <Textarea
              {...field}
              id={`${id}-description`}
              lang={locale}
              aria-invalid={invalid}
            />
            <FieldError errors={[error]} />
          </Field>
        )}
      />
      <Controller
        control={control}
        name={`translations.${locale}.content`}
        render={({ field, fieldState: { invalid, error } }) => (
          <Field data-invalid={invalid}>
            <FieldLabel htmlFor={`${id}-content`}>Text</FieldLabel>
            <TextInput
              {...field}
              id={`${id}-content`}
              lang={locale}
              aria-invalid={invalid}
            />
            <FieldError errors={[error]} />
          </Field>
        )}
      />
    </div>
  );
}
