"use client";

import type { AdminPost } from "@juun/db/admin/post";
import type { Locale } from "next-intl";

import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { toDay } from "@/utils/post-dates";

import { LOCALE_NAMES } from "../_data/locales";
import ConfirmButton from "./confirm-button";
import PublishButton from "./publish-button";
import StatusBadge from "./status-badge";

interface TranslationActionsProps {
  /** The post as it was last saved. */
  post?: AdminPost;
  locale: Locale;
  isDirty: boolean;
  isPending: boolean;
  isWrongLanguage: boolean;
  onPublish: (date: string) => void;
  onUnpublish: () => void;
  onDelete: () => void;
}

/** What can be done with one language of a post, besides editing it. */
export default function TranslationActions({
  post,
  locale,
  isDirty,
  isPending,
  isWrongLanguage,
  onPublish,
  onUnpublish,
  onDelete,
}: TranslationActionsProps) {
  const language = LOCALE_NAMES[locale];
  const translation = post?.translations.find((t) => t.locale === locale);

  if (!post || !translation) {
    return (
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <StatusBadge status="MISSING" />
        Write the {language} text below. Saving it creates a draft that only you
        can see.
      </p>
    );
  }

  const isPublished = translation.status === "PUBLISHED";

  return (
    <div className="flex flex-wrap items-center gap-2">
      <StatusBadge status={translation.status} />
      <span className="mr-auto text-sm text-muted-foreground">
        {translation.word_count.toLocaleString("en")} words
      </span>

      <Button asChild variant="outline" size="sm">
        <a
          href={`/api/admin/posts/${post.id}/export?locale=${locale}`}
          download
        >
          Export
        </a>
      </Button>
      <Button asChild variant="outline" size="sm">
        {isPublished ? (
          <Link href={`/blog/${post.id}`} locale={locale} target="_blank">
            View page
          </Link>
        ) : (
          <Link
            href={`/admin/posts/${post.id}/preview?lang=${locale}`}
            target="_blank"
          >
            View draft
          </Link>
        )}
      </Button>

      {isPublished ? (
        <ConfirmButton
          size="sm"
          disabled={isPending}
          title={`Unpublish the ${language} text?`}
          description="Visitors will no longer find it. It becomes a draft that only you can see, and you can publish it again."
          action="Unpublish"
          onConfirm={onUnpublish}
        >
          Unpublish…
        </ConfirmButton>
      ) : (
        <>
          <ConfirmButton
            size="sm"
            isDestructive
            disabled={isPending}
            title={`Delete the ${language} draft?`}
            description="The text is gone for good. Export it first if you might need it."
            action="Delete draft"
            onConfirm={onDelete}
          >
            Delete draft…
          </ConfirmButton>
          <PublishButton
            locale={locale}
            date={toDay(post.created_at)}
            isPublished={post.translations.some(
              (t) => t.status === "PUBLISHED",
            )}
            isWrongLanguage={isWrongLanguage}
            disabled={isPending || isDirty}
            onPublish={onPublish}
          />
          {isDirty && (
            <span className="w-full text-end text-sm text-muted-foreground">
              Save your changes to publish.
            </span>
          )}
        </>
      )}
    </div>
  );
}
