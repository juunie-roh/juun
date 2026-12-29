import { beforeEach, describe, expect, it, vi } from "vitest";

const { findMany, findUnique } = vi.hoisted(() => ({
  findMany: vi.fn(),
  findUnique: vi.fn(),
}));

vi.mock("@/client", () => ({
  prisma: { post_translation: { findMany, findUnique } },
}));

import post from "./post";

const row = {
  locale: "en",
  description: null,
  word_count: 1,
  post: {
    id: 1,
    title: "Title",
    category: "ANALYSIS",
    image: null,
    created_at: new Date(0),
    updated_at: new Date(0),
    translations: [{ locale: "en" }],
    post_tags: [{ tag: { name: "tag" } }],
  },
};

// Drafts are visible to the admin only. These queries feed public pages, the
// sitemap and hreflang, so each of them has to filter drafts out itself.
describe("public post queries", () => {
  beforeEach(() => {
    findMany.mockReset().mockResolvedValue([row]);
    findUnique.mockReset().mockResolvedValue({ ...row, content: "text" });
  });

  it.each([
    ["all", () => post.select.all("en")],
    ["byTags", () => post.select.byTags(["tag"], "en")],
    ["byCategory", () => post.select.byCategory("ANALYSIS", "en")],
  ])("%s should only list published translations", async (_name, query) => {
    await query();

    const args = findMany.mock.calls[0]![0];
    expect(args.where).toMatchObject({ locale: "en", status: "PUBLISHED" });
    expect(args.select.post.select.translations.where).toEqual({
      status: "PUBLISHED",
    });
  });

  it("byId should only return a published translation", async () => {
    await post.select.byId(1, "en");

    const args = findUnique.mock.calls[0]![0];
    expect(args.where).toMatchObject({
      post_id_locale: { post_id: 1, locale: "en" },
      status: "PUBLISHED",
    });
    expect(args.select.post.select.translations.where).toEqual({
      status: "PUBLISHED",
    });
  });

  it("byId should return null for a missing or draft translation", async () => {
    findUnique.mockResolvedValue(null);

    await expect(post.select.byId(1, "en")).resolves.toBeNull();
  });

  it("locales should not reveal drafts", async () => {
    await post.select.locales(1);

    expect(findMany.mock.calls[0]![0].where).toEqual({
      post_id: 1,
      status: "PUBLISHED",
    });
  });

  it("should not expose writes or drafts", () => {
    expect(Object.keys(post)).toEqual(["select"]);
    expect(Object.keys(post.select).sort()).toEqual([
      "all",
      "byCategory",
      "byId",
      "byTags",
      "locales",
    ]);
  });
});
