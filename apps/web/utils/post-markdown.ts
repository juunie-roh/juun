import type { AdminPost, AdminTranslation } from "@juun/db/admin/post";

/**
 * Format a date like the backups do: `2026-01-08 00:00:00.000 +0900`.
 */
function formatDate(date: Date): string {
  const KST = 9 * 60 * 60 * 1000;
  const iso = new Date(date.getTime() + KST).toISOString();
  return `${iso.slice(0, 10)} ${iso.slice(11, 23)} +0900`;
}

/**
 * Write a string as a YAML scalar, quoted only when it has to be.
 * @param inList - Whether it goes inside `[...]`, where commas and brackets
 * have a meaning.
 */
function toScalar(value: string, inList = false): string {
  const plain =
    /^[\p{L}][^\n"\\]*$/u.test(value) &&
    !/: |:$| #|\s$/.test(value) &&
    !(inList && /[,[\]{}]/.test(value)) &&
    !/^(true|false|null|yes|no|on|off|y|n)$/i.test(value);
  return plain ? value : JSON.stringify(value);
}

/**
 * Turn one translation of a post into the backup format of
 * `app/[locale]/blog/_data/{locale}/{id}.md`.
 */
export function toPostMarkdown(
  post: AdminPost,
  translation: AdminTranslation,
): string {
  const frontmatter = [
    `id: ${post.id}`,
    `title: ${toScalar(post.title)}`,
    `description: ${toScalar(translation.description ?? "")}`,
    `created_at: ${formatDate(post.created_at)}`,
    `updated_at: ${formatDate(post.updated_at)}`,
    `category: ${post.category}`,
    `image: ${post.image ?? "null"}`,
    `word_count: ${translation.word_count}`,
    `tags: [${post.tags.map((tag) => toScalar(tag, true)).join(", ")}]`,
    // Published is the default, so only a draft needs to say so.
    ...(translation.status === "DRAFT" ? ["status: DRAFT"] : []),
  ];

  return `---\n${frontmatter.join("\n")}\n---\n\n${translation.content.trim()}\n`;
}
