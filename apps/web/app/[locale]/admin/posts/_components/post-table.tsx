"use client";

import type { AdminPostListItem } from "@juun/db/admin/post";
import { createColumnHelper } from "@tanstack/react-table";
import { useFormatter } from "next-intl";

import ViewTable from "@/components/ui/view-table";
import { type Features, useTable } from "@/hooks/use-table";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { capitalize } from "@/utils/string";

import { LOCALE_NAMES } from "../_data/locales";
import StatusBadge from "./status-badge";

function PostDate({ date }: { date: Date }) {
  const f = useFormatter();

  return <time dateTime={date.toISOString()}>{f.dateTime(date, "short")}</time>;
}

const post = createColumnHelper<Features, AdminPostListItem>();

const columns = [
  post.accessor("title", {
    header: "Title",
    cell: ({ row: { original } }) => (
      <Link
        href={`/admin/posts/${original.id}`}
        className="font-medium whitespace-normal underline-offset-4 hover:underline"
      >
        {original.title}
      </Link>
    ),
    size: 160,
  }),
  // One column per language, next to the title so that phones show them too.
  ...routing.locales.map((locale) =>
    post.display({
      id: locale,
      header: LOCALE_NAMES[locale],
      cell: ({ row: { original } }) => {
        const translation = original.translations.find(
          (t) => t.locale === locale,
        );

        return (
          <Link
            href={`/admin/posts/${original.id}?lang=${locale}`}
            aria-label={`Edit ${original.title} in ${LOCALE_NAMES[locale]}`}
          >
            <StatusBadge status={translation?.status ?? "MISSING"} />
          </Link>
        );
      },
      size: 90,
    }),
  ),
  post.accessor("category", {
    header: "Category",
    cell: ({ row: { original } }) => capitalize(original.category, /_+/g),
    size: 120,
  }),
  post.accessor("created_at", {
    header: "Date",
    cell: ({ row: { original } }) => <PostDate date={original.created_at} />,
    size: 120,
  }),
];

export default function PostTable({ posts }: { posts: AdminPostListItem[] }) {
  const { table } = useTable(columns, posts, { enableSorting: false });

  return <ViewTable table={table} empty="No posts yet." />;
}
