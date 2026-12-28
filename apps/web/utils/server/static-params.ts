import "server-only";

/**
 * List the ids to prerender for a `[id]` route, after a placeholder.
 *
 * The placeholder is not a valid id, so it renders the not found page. It is
 * there for two reasons:
 *
 * - With Cache Components, Next.js stores the cached queries of the first page
 *   in the shell that it uses for the whole route. That copy ignores
 *   `updateTag`, so the first visitor after a change would still get the
 *   content from the last build, even if it was unpublished since.
 * - The build fails when there is nothing to prerender, as long as a language
 *   has no published content.
 */
export function toStaticParams(items: { id: number }[]): { id: string }[] {
  return [{ id: "0" }, ...items.map(({ id }) => ({ id: id.toString() }))];
}
