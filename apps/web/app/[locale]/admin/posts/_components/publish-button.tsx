"use client";

import { TriangleAlert } from "lucide-react";
import type { Locale } from "next-intl";
import React from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { toDay } from "@/utils/post-dates";

import { LOCALE_NAMES } from "../_data/locales";
import ConfirmButton from "./confirm-button";

interface PublishButtonProps {
  locale: Locale;
  /** Current day of the post, as `YYYY-MM-DD`. */
  date: string;
  /** Whether another language is published, which fixes the date. */
  isPublished: boolean;
  isWrongLanguage: boolean;
  disabled: boolean;
  onPublish: (date: string) => void;
}

export default function PublishButton({
  locale,
  date: current,
  isPublished,
  isWrongLanguage,
  disabled,
  onPublish,
}: PublishButtonProps) {
  const id = React.useId();
  const [picked, setPicked] = React.useState(() => toDay(new Date()));
  const date = isPublished ? current : picked;
  const language = LOCALE_NAMES[locale];

  return (
    <ConfirmButton
      size="sm"
      variant="default"
      disabled={disabled}
      title={`Publish in ${language}?`}
      description={`Everyone will be able to read the ${language} text.`}
      action="Publish"
      onConfirm={() => onPublish(date || current)}
      details={
        <div className="space-y-4">
          {isWrongLanguage && (
            <Alert variant="destructive">
              <TriangleAlert />
              <AlertDescription>
                This text does not look like {language}.
              </AlertDescription>
            </Alert>
          )}
          <Field>
            <FieldLabel htmlFor={id}>Date of the post</FieldLabel>
            <Input
              id={id}
              type="date"
              value={date}
              disabled={isPublished}
              onChange={(event) => setPicked(event.target.value)}
            />
            <FieldDescription>
              {isPublished
                ? "Another language is already published with this date."
                : `Pick ${current} to keep the date it has now.`}
            </FieldDescription>
          </Field>
        </div>
      }
    >
      Publish…
    </ConfirmButton>
  );
}
