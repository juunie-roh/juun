import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/i18n/navigation", () => ({ Link: "a" }));
vi.mock("@/utils/server/image", () => ({ getImageDimensions: vi.fn() }));

import md from "@/lib/server/md";

describe("md.parse", () => {
  it("should read frontmatter and leave it out of the content", async () => {
    const { data, content } = await md.parse(
      "---\nid: 1\ntitle: Title\ntags: [a, b]\n---\n\nText",
    );

    expect(data).toEqual({ id: 1, title: "Title", tags: ["a", "b"] });
    expect(JSON.stringify(content)).not.toContain("title:");
  });

  it("should parse content without frontmatter", async () => {
    const { data } = await md.parse("## Heading\n\nText");

    expect(data).toEqual({});
  });
});
