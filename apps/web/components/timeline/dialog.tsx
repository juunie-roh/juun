"use client";

import type { Timeline } from "@juun/db/timeline";
import { ArrowRight } from "lucide-react";
import { type Locale, useTranslations } from "next-intl";
import React, { useLayoutEffect, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { getPathname, useRouter } from "@/i18n/navigation";

import TimelineTags from "./tag";

/**
 * Dialog bound to the intercepted timeline route: closing it navigates back.
 */
function RouteDialog({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [open, setOpen] = useState(true);

  // With `cacheComponents`, Next keeps this segment alive in a hidden
  // <Activity> after router.back() instead of unmounting it. Effects re-run
  // when it's revealed again, so reopen here; `defaultOpen` is only read once.
  useLayoutEffect(() => setOpen(true), []);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) router.back();
      }}
    >
      {children}
    </Dialog>
  );
}

export default function TimelineDialog({
  item,
  children,
}: {
  item: Timeline;
  children: React.ReactNode;
}) {
  return (
    <RouteDialog>
      <DialogContent className="flex h-full max-h-[75vh] max-w-4xl flex-col rounded-none">
        <div className="relative flex shrink-0 gap-2">
          <aside className="-mt-6.5 h-[calc(100%+(--spacing(6.5)))] w-30 shrink-0 bg-primary p-2 pt-6.5 text-background">
            <div className="flex w-full flex-col items-end gap-2">
              <span className="block font-stabil-grotesk text-5xl font-bold tracking-tight underline underline-offset-8">
                {item.id.toString().padStart(3, "0")}
              </span>
              <time
                dateTime={new Date(item.created_at).toISOString()}
                className="font-victor-serif"
              >
                {/* Fix date time format with "en" locale */}
                {new Intl.DateTimeFormat("en", {
                  month: "short",
                  year: "numeric",
                }).format(new Date(item.created_at))}
              </time>
            </div>
          </aside>
          <DialogHeader className="text-left">
            <DialogTitle className="me-4 font-stabil-grotesk text-2xl font-bold tracking-tight">
              {item.title}
            </DialogTitle>
            <DialogDescription>
              {item.translation.description}
            </DialogDescription>
            <TimelineTags tags={item.tags}>
              {item.article && <Badge>Article</Badge>}
              {item.playground && <Badge>Playground</Badge>}
            </TimelineTags>
          </DialogHeader>
        </div>
        <ScrollArea className="h-full min-h-0 flex-wrap">{children}</ScrollArea>
      </DialogContent>
    </RouteDialog>
  );
}

/**
 * Dialog version of the `TranslationMissing` notice.
 */
export function TimelineMissingDialog({
  href,
  locale,
}: {
  /** Path of the item without the locale, e.g. `/timeline/5`. */
  href: string;
  /** Locale the item can be read in instead (its `x-default`). */
  locale: Locale;
}) {
  const t = useTranslations("/.translation-missing");

  return (
    <RouteDialog>
      <DialogContent className="rounded-none">
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("description", { locale })}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button asChild>
            {/* Full page load, for the same reason as in `TranslationMissing`. */}
            <a href={getPathname({ href, locale })} hrefLang={locale}>
              {t("link", { locale })}
              <ArrowRight />
            </a>
          </Button>
        </DialogFooter>
      </DialogContent>
    </RouteDialog>
  );
}
