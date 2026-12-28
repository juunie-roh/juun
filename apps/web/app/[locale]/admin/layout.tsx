import type { Metadata } from "next";

import HeaderOffsetLayout from "@/layouts/header-offset";

/**
 * Titles are static on purpose. Metadata is rendered for anyone who asks, so
 * nothing from a post, such as the title of a draft, may end up in here.
 */
export const metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
} satisfies Metadata;

/**
 * Layouts don't verify the session: they are not rendered again on navigation.
 * Every page does it itself, with `requireAdminSession`.
 */
export default function AdminLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return <HeaderOffsetLayout>{children}</HeaderOffsetLayout>;
}
