import type { AdminPost } from "@juun/db/admin/post";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { db, session, updateTag, AdminPostError } = vi.hoisted(() => ({
  db: {
    select: { all: vi.fn(), byId: vi.fn(), tags: vi.fn() },
    create: { one: vi.fn() },
    update: { one: vi.fn(), status: vi.fn() },
    remove: { one: vi.fn(), translation: vi.fn() },
  },
  session: { current: null as object | null },
  updateTag: vi.fn(),
  AdminPostError: class extends Error {
    constructor(readonly code: string) {
      super(code);
    }
  },
}));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ updateTag }));
vi.mock("@juun/db/admin/post", () => ({ default: db, AdminPostError }));
vi.mock("@/lib/server/auth", () => ({
  getActionSession: async () => session.current,
  requireAdminSession: async () => {
    if (!session.current) throw new Error("REDIRECT");
  },
}));
vi.mock("@/lib/server/md", () => ({
  default: {
    parse: vi.fn(async (text) => text),
    render: (text: string) => text,
  },
}));

import {
  createPost,
  deletePost,
  deleteTranslation,
  publishPost,
  savePost,
  unpublishPost,
} from "@/app/[locale]/admin/posts/_actions/posts";
import { previewPost } from "@/app/[locale]/admin/posts/_actions/preview";
import type { PostInput } from "@/app/[locale]/admin/posts/_data/schema";
import md from "@/lib/server/md";

import adminPost from "./post";

const stored: AdminPost = {
  id: 7,
  title: "Title",
  category: "OPINION",
  image: null,
  created_at: new Date("2026-01-08T00:00:00Z"),
  updated_at: new Date("2026-01-08T00:00:00Z"),
  tags: ["a"],
  translations: [
    {
      locale: "ko",
      status: "PUBLISHED",
      description: null,
      content: "본문",
      word_count: 1,
    },
  ],
};

const post: PostInput = {
  title: " New title ",
  category: "ANALYSIS",
  tags: ["b"],
  image: "",
  date: "2026-01-08",
  translations: { en: { description: "", content: "Text" } },
};

/** What the database was asked to write. */
let written: unknown;

async function getVersion() {
  return (await adminPost.byId(7))!.version;
}

beforeEach(() => {
  vi.clearAllMocks();
  written = undefined;
  session.current = {};
  db.select.byId.mockResolvedValue(stored);
  db.create.one.mockResolvedValue(stored);
  db.update.one.mockImplementation(async (_id, change) => {
    written = change(stored);
    return stored;
  });
  db.update.status.mockImplementation(
    async (_id, _locale, _status, options) => {
      options?.check?.(stored);
      return stored;
    },
  );
  db.remove.one.mockImplementation(async (_id, check) => check(stored));
  db.remove.translation.mockImplementation(async (_id, _locale, check) => {
    check(stored);
    return stored;
  });
});

describe("access", () => {
  it("should reject every action when signed out", async () => {
    const version = await getVersion();
    session.current = null;
    vi.clearAllMocks();

    const results = await Promise.all([
      createPost(post),
      savePost({ id: 7, version, markUpdated: false, post }),
      publishPost({ id: 7, version, locale: "ko", date: "2026-01-08" }),
      unpublishPost({ id: 7, version, locale: "ko" }),
      deletePost({ id: 7, version }),
      deleteTranslation({ id: 7, version, locale: "ko" }),
    ]);

    for (const result of results) {
      expect(result).toEqual({
        ok: false,
        error: expect.stringContaining("signed out"),
      });
    }
    for (const query of Object.values(db).flatMap((group) =>
      Object.values(group),
    )) {
      expect(query).not.toHaveBeenCalled();
    }
    expect(updateTag).not.toHaveBeenCalled();
  });

  it("should not read drafts when signed out", async () => {
    session.current = null;

    await expect(adminPost.all()).rejects.toThrow("REDIRECT");
    await expect(adminPost.byId(7)).rejects.toThrow("REDIRECT");
    await expect(adminPost.tags()).rejects.toThrow("REDIRECT");
    expect(db.select.all).not.toHaveBeenCalled();
    expect(db.select.byId).not.toHaveBeenCalled();
  });

  it("should not render a preview when signed out", async () => {
    session.current = null;

    const state = await previewPost({ content: null, error: null }, "Text");

    expect(state.content).toBeNull();
    expect(state.error).toContain("signed out");
    expect(md.parse).not.toHaveBeenCalled();
  });
});

describe("validation", () => {
  it.each([
    ["title", { ...post, title: "  " }],
    ["category", { ...post, category: "NEWS" }],
    ["date", { ...post, date: "2026-13-40" }],
    ["cover on another site", { ...post, image: "https://evil.example/a.png" }],
    [
      "cover that hides its type",
      { ...post, image: "https://a.example/?.svg" },
    ],
    ["cover without a protocol", { ...post, image: "//evil.example/a.png" }],
    [
      "locale",
      { ...post, translations: { fr: { description: "", content: "x" } } },
    ],
  ])("should reject an invalid %s", async (_name, input) => {
    const result = await createPost(input as PostInput);

    expect(result.ok).toBe(false);
    expect(db.create.one).not.toHaveBeenCalled();
  });
});

describe("savePost", () => {
  it("should write only the given languages", async () => {
    const result = await savePost({
      id: 7,
      version: await getVersion(),
      markUpdated: false,
      post,
    });

    expect(result.ok).toBe(true);
    expect(written).toEqual({
      title: "New title",
      category: "ANALYSIS",
      tags: ["b"],
      image: null,
      created_at: stored.created_at,
      updated_at: stored.updated_at,
      translations: { en: { description: null, content: "Text" } },
    });
    expect(updateTag).toHaveBeenCalledWith("posts");
  });

  it("should reject a post that changed elsewhere", async () => {
    const version = await getVersion();
    db.update.one.mockImplementation(async (_id, change) =>
      change({ ...stored, title: "Changed elsewhere" }),
    );

    const result = await savePost({
      id: 7,
      version,
      markUpdated: false,
      post,
    });

    expect(result).toEqual({
      ok: false,
      error: expect.stringContaining("changed elsewhere"),
    });
    expect(updateTag).not.toHaveBeenCalled();
  });

  it("should not empty a published translation", async () => {
    const result = await savePost({
      id: 7,
      version: await getVersion(),
      markUpdated: false,
      post: {
        ...post,
        translations: { ko: { description: "", content: " \n" } },
      },
    });

    expect(result).toEqual({
      ok: false,
      error: expect.stringContaining("needs text"),
    });
  });
});

describe("other writes", () => {
  it("should reject an outdated version, except to unpublish", async () => {
    const version = "outdated";

    const [published, removed, translation, unpublished] = await Promise.all([
      publishPost({ id: 7, version, locale: "ko", date: "2026-01-08" }),
      deletePost({ id: 7, version }),
      deleteTranslation({ id: 7, version, locale: "ko" }),
      unpublishPost({ id: 7, version, locale: "ko" }),
    ]);

    expect(published.ok).toBe(false);
    expect(removed.ok).toBe(false);
    expect(translation.ok).toBe(false);
    // It works, but does not make the outdated text savable.
    expect(unpublished).toMatchObject({ ok: true, data: { version } });
  });

  it("should hide the details of unexpected errors", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    db.create.one.mockRejectedValue(new Error("connect to db.example:5432"));

    const result = await createPost(post);

    expect(result).toEqual({
      ok: false,
      error: expect.not.stringContaining("db.example"),
    });
    log.mockRestore();
  });
});
