import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { Locale } from "next-intl";

import TimelineDialog, {
  TimelineMissingDialog,
} from "@/components/timeline/dialog";
import cache from "@/lib/cache";
import md from "@/lib/server/md";
import {
  getDefaultLocale,
  getTranslationMissingMetadata,
} from "@/utils/server/metadata";
import { toStaticParams } from "@/utils/server/static-params";
import { validateParams } from "@/utils/server/validate";

export async function generateStaticParams({
  params,
}: {
  params: { locale: string };
}) {
  const items = await cache.timeline.select.all(
    "desc",
    params.locale as Locale,
  );

  return toStaticParams(items);
}

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/timeline/[id]">): Promise<Metadata> {
  const validated = await validateParams(params);
  if (!validated) return {};

  const { id, locale } = validated;
  const item = await cache.timeline.select.byId(id, locale as Locale);

  if (!item) {
    const locales = await cache.timeline.select.locales(id);
    if (locales.length === 0) return {} satisfies Metadata;

    return getTranslationMissingMetadata(locale, `/timeline/${id}`, locales);
  }

  const { title } = item;
  const { description } = item.translation;

  return {
    title,
    description,
    keywords: item.tags,
    openGraph: {
      type: "article",
      title,
      description,
      siteName: `Juun - Timeline Detail`,
      images: ["/juun.png"],
      url: `https://juun.vercel.app/timeline/${item.id}`,
    },
  } satisfies Metadata;
}

export default async function HomeTimelineDialog({
  params,
}: PageProps<"/[locale]/timeline/[id]">) {
  const validated = await validateParams(params);
  if (!validated) return notFound();

  const { id, locale } = validated;
  const item = await cache.timeline.select.byId(id, locale as Locale);

  if (!item) {
    const locales = await cache.timeline.select.locales(id);
    if (locales.length === 0) notFound();

    return (
      <TimelineMissingDialog
        href={`/timeline/${id}`}
        locale={getDefaultLocale(locales)}
      />
    );
  }

  if (!item.translation.content) notFound();

  const parsed = await md.parse(item.translation.content);

  return <TimelineDialog item={item}>{md.render(parsed)}</TimelineDialog>;
}
