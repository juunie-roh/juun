"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import type { Locale } from "next-intl";
import React from "react";
import {
  get,
  type Resolver,
  useForm,
  useFormState,
  useWatch,
} from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useRouter } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import type { ActionResult } from "@/lib/server/admin/action";
import type { EditablePost } from "@/lib/server/admin/post";
import { isWrongLanguage } from "@/utils/language";

import {
  createPost,
  deletePost,
  deleteTranslation,
  publishPost,
  savePost,
  unpublishPost,
} from "../_actions/posts";
import {
  isLiveChange,
  type PostValues,
  toInput,
  toValues,
} from "../_data/form";
import { LOCALE_NAMES } from "../_data/locales";
import { postSchema } from "../_data/schema";
import { useUnsavedChanges } from "../_hooks/use-unsaved-changes";
import ConfirmButton from "./confirm-button";
import PostFields from "./post-fields";
import TranslationActions from "./translation-actions";
import TranslationFields from "./translation-fields";

const FIELDS = [
  "title",
  "category",
  "tags",
  "image",
  "date",
  ...routing.locales.flatMap(
    (locale) =>
      [
        `translations.${locale}.description`,
        `translations.${locale}.content`,
      ] as const,
  ),
] as const;

/** Call an action, treating a failed request like any other failure. */
async function call<T>(
  request: () => Promise<ActionResult<T>>,
): Promise<ActionResult<T>> {
  try {
    return await request();
  } catch {
    return {
      ok: false,
      error: "The server could not be reached. Your text is still here.",
    };
  }
}

interface PostEditorProps {
  /** The post to edit. Left out for a new one. */
  post?: EditablePost;
  /** Every tag in use. */
  tags: string[];
  /** Language to start with. */
  initialLocale: Locale;
}

export default function PostEditor({
  post: initialPost,
  tags,
  initialLocale,
}: PostEditorProps) {
  const router = useRouter();
  const [isPending, startTransition] = React.useTransition();
  const [error, setError] = React.useState<string | null>(null);
  /** What the last action did. */
  const [notice, setNotice] = React.useState<string | null>(null);
  const [markUpdated, setMarkUpdated] = React.useState(false);

  // The post as this editor last saw it. A newer one from the server must not
  // replace it silently: its version is what reveals a conflicting change.
  const [post, setPost] = React.useState(initialPost);

  const [locale, setLocale] = React.useState(initialLocale);
  // Languages stay mounted once opened, to keep their undo history.
  const [opened, setOpened] = React.useState([initialLocale]);
  const openLocale = (next: Locale) => {
    setLocale(next);
    setOpened((current) => [...new Set([...current, next])]);
  };

  const form = useForm<PostValues>({
    resolver: zodResolver(postSchema) as unknown as Resolver<PostValues>,
    defaultValues: toValues(initialPost),
  });
  const { control } = form;
  const { isDirty } = useFormState({ control });
  const values = useWatch({ control }) as PostValues;
  useUnsavedChanges(isDirty);

  const isPublished = !!post?.translations.some(
    (t) => t.status === "PUBLISHED",
  );
  const isLive = isLiveChange(values, post);

  /**
   * Continue with the post that the server returned.
   *
   * @param base - Values that the server knows about. Anything that differs was
   * typed since, and is kept as an unsaved change.
   */
  const adopt = (next: EditablePost, base: PostValues) => {
    const typed = structuredClone(form.getValues());
    setPost(next);
    form.reset(toValues(next));
    for (const name of FIELDS) {
      const value: string | string[] = get(typed, name);
      if (JSON.stringify(value) !== JSON.stringify(get(base, name)))
        form.setValue(name, value, { shouldDirty: true });
    }
  };

  const run = (
    request: () => Promise<ActionResult<EditablePost>>,
    base: PostValues,
    done: string,
  ) => {
    setError(null);
    startTransition(async () => {
      const result = await call(request);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      adopt(result.data, base);
      setMarkUpdated(false);
      setNotice(done);
    });
  };

  const handleCreate = () => {
    setError(null);
    startTransition(async () => {
      const result = await call(() => createPost(toInput(form.getValues())));
      if (!result.ok) {
        setError(result.error);
        return;
      }
      // Next.js keeps this page in memory, so clear it for the next new post.
      form.reset(toValues());
      router.replace(`/admin/posts/${result.data.id}?lang=${locale}`);
    });
  };

  const handleSave = form.handleSubmit(
    () => {
      if (!post) return handleCreate();

      const sent = structuredClone(form.getValues());
      const { id, version } = post;
      run(
        () => savePost({ id, version, markUpdated, post: toInput(sent, post) }),
        sent,
        isLive ? "Saved, and the live page is updated" : "Saved",
      );
    },
    (errors) => {
      setError("Some fields need your attention.");
      const invalid = routing.locales.find((l) => errors.translations?.[l]);
      if (invalid) openLocale(invalid);
    },
  );

  const handleDelete = (target: EditablePost) => {
    setError(null);
    startTransition(async () => {
      const { id, version } = target;
      const result = await call(() => deletePost({ id, version }));
      if (!result.ok) {
        setError(result.error);
        return;
      }
      toast.success("Post deleted");
      router.replace("/admin/posts");
    });
  };

  return (
    <form className="space-y-8" onSubmit={(event) => event.preventDefault()}>
      <PostFields control={control} tags={tags} isPublished={isPublished} />

      <Tabs
        value={locale}
        onValueChange={(value) => openLocale(value as Locale)}
      >
        <TabsList>
          {routing.locales.map((l) => (
            <TabsTrigger key={l} value={l}>
              {LOCALE_NAMES[l]}
            </TabsTrigger>
          ))}
        </TabsList>
        {routing.locales.map((l) => {
          const wrongLanguage = isWrongLanguage(
            l,
            values.translations[l].content,
          );

          return (
            <TabsContent
              key={l}
              value={l}
              forceMount={opened.includes(l) || undefined}
              className="space-y-6 pt-4 data-[state=inactive]:hidden"
            >
              <TranslationActions
                post={post}
                locale={l}
                isDirty={isDirty}
                isPending={isPending}
                isWrongLanguage={wrongLanguage}
                onPublish={(date) => {
                  const { id, version } = post!;
                  run(
                    () => publishPost({ id, version, locale: l, date }),
                    toValues(post),
                    `Published in ${LOCALE_NAMES[l]}`,
                  );
                }}
                onUnpublish={() => {
                  const { id, version } = post!;
                  run(
                    () => unpublishPost({ id, version, locale: l }),
                    toValues(post),
                    `Unpublished in ${LOCALE_NAMES[l]}`,
                  );
                }}
                onDelete={() => {
                  const { id, version } = post!;
                  const saved = toValues(post);
                  // Edits of the deleted text go with it.
                  saved.translations[l] = { ...values.translations[l] };
                  run(
                    () => deleteTranslation({ id, version, locale: l }),
                    saved,
                    `${LOCALE_NAMES[l]} draft deleted`,
                  );
                }}
              />
              <TranslationFields
                control={control}
                locale={l}
                isWrongLanguage={wrongLanguage}
              />
            </TabsContent>
          );
        })}
      </Tabs>

      {/* Not a submit button, so that Enter in a field cannot update a live
          page by accident. */}
      <div className="sticky bottom-0 z-10 -mx-4 flex flex-wrap items-center gap-x-6 gap-y-3 border-t bg-background px-4 py-3">
        <div className="mr-auto text-sm">
          {error ? (
            <p role="alert" className="text-destructive">
              {error}
            </p>
          ) : (
            <p role="status" className="text-muted-foreground">
              {isDirty
                ? "Unsaved changes"
                : (notice ??
                  (post ? "All changes saved" : "Nothing written yet"))}
            </p>
          )}
        </div>
        {isPublished && (
          <Label className="font-normal">
            <Checkbox
              checked={markUpdated}
              onCheckedChange={(checked) => setMarkUpdated(checked === true)}
            />
            Show as updated today
          </Label>
        )}
        <Button
          type="button"
          disabled={isPending || !(isDirty || markUpdated)}
          onClick={handleSave}
        >
          {isPending
            ? "Working…"
            : !post
              ? "Create draft"
              : isLive || markUpdated
                ? "Save and update the live page"
                : "Save"}
        </Button>
      </div>

      {post && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t pt-6">
          <ConfirmButton
            isDestructive
            disabled={isPending || isPublished}
            title="Delete this post?"
            description="Every language is gone for good. Export them first if you might need them."
            action="Delete post"
            onConfirm={() => handleDelete(post)}
          >
            Delete post…
          </ConfirmButton>
          {isPublished && (
            <p className="text-sm text-muted-foreground">
              Unpublish every language to delete the post.
            </p>
          )}
        </div>
      )}
    </form>
  );
}
