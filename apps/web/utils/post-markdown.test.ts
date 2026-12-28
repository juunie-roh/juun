import type { AdminPost, AdminTranslation } from "@juun/db/admin/post";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";

import { toPostMarkdown } from "./post-markdown";

const translation: AdminTranslation = {
  locale: "en",
  status: "PUBLISHED",
  description: "Plain description",
  content: "## Heading\n\nText",
  word_count: 2,
};

const post: AdminPost = {
  id: 15,
  title: "Value of Effort",
  category: "ANALYSIS",
  image: "/images/blog/effort.png",
  created_at: new Date("2026-01-07T15:00:00Z"),
  updated_at: new Date("2026-01-08T00:00:00Z"),
  tags: ["Next.js", "CI/CD", "a, b"],
  translations: [translation],
};

function readFrontmatter(markdown: string) {
  return parse(markdown.split("---\n")[1]!) as Record<string, unknown>;
}

describe("toPostMarkdown", () => {
  it("should match the backup format", () => {
    expect(toPostMarkdown(post, translation)).toBe(`---
id: 15
title: Value of Effort
description: Plain description
created_at: 2026-01-08 00:00:00.000 +0900
updated_at: 2026-01-08 09:00:00.000 +0900
category: ANALYSIS
image: /images/blog/effort.png
word_count: 2
tags: [Next.js, CI/CD, "a, b"]
---

## Heading

Text
`);
  });

  it.each([
    "소프트웨어 아키텍쳐: 누가 발견할까?",
    'He said "no" \\ yes',
    "Trailing colon:",
    "Comment # here",
    "2026",
    "true",
    "- dash",
    "@mention",
    "line\nbreak",
    "",
  ])("should survive a round trip through YAML: %j", (text) => {
    const data = readFrontmatter(
      toPostMarkdown(
        { ...post, title: text, tags: [text] },
        { ...translation, description: text },
      ),
    );
    expect(data.title).toBe(text);
    expect(data.description).toBe(text);
    expect(data.tags).toEqual([text]);
  });

  it("should mark drafts", () => {
    const draft = { ...translation, status: "DRAFT" as const };
    expect(readFrontmatter(toPostMarkdown(post, draft)).status).toBe("DRAFT");
    expect(
      readFrontmatter(toPostMarkdown(post, translation)).status,
    ).toBeUndefined();
  });

  it("should keep a post without a cover", () => {
    const data = readFrontmatter(
      toPostMarkdown({ ...post, image: null }, translation),
    );
    expect(data.image).toBeNull();
  });
});
