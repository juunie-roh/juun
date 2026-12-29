import type { AdminPost } from "@juun/db/admin/post";
import { describe, expect, it } from "vitest";

import { isLiveChange, toInput, toValues } from "./form";
import { postSchema } from "./schema";

const post: AdminPost = {
  id: 7,
  title: "Title",
  category: "OPINION",
  image: null,
  created_at: new Date("2026-01-07T15:00:00Z"),
  updated_at: new Date("2026-01-07T15:00:00Z"),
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

function edit(
  change: (values: ReturnType<typeof toValues>) => void,
  from: AdminPost | undefined = post,
) {
  const values = structuredClone(toValues(from));
  change(values);
  return values;
}

describe("toValues", () => {
  it("should leave a missing language blank", () => {
    expect(toValues(post).translations).toEqual({
      ko: { description: "", content: "본문" },
      en: { description: "", content: "" },
    });
  });

  it("should not have a category until one is picked", () => {
    const values = edit((v) => {
      v.title = "New";
    }, undefined);
    values.category = "" as never;

    expect(postSchema.safeParse(values).error?.issues[0]?.path).toEqual([
      "category",
    ]);
  });
});

describe("postSchema", () => {
  it.each([
    "",
    "/images/blog/cover.png",
    "https://example.com/logo%20file.svg",
  ])("should accept the cover %j", (image) => {
    expect(postSchema.safeParse({ ...toValues(post), image }).success).toBe(
      true,
    );
  });
});

describe("toInput", () => {
  it("should not send languages that did not change", () => {
    const values = edit((v) => {
      v.title = "New title";
    });

    expect(toInput(values, post).translations).toEqual({});
  });

  it("should send only the language that was edited", () => {
    const values = edit((v) => {
      v.translations.en.content = "Text";
    });

    expect(toInput(values, post).translations).toEqual({
      en: { description: "", content: "Text" },
    });
  });

  it("should not create a blank translation", () => {
    const values = edit((v) => {
      v.translations.en.content = " \n";
    });

    expect(toInput(values, post).translations).toEqual({});
  });

  it("should send a saved translation that was emptied", () => {
    const values = edit((v) => {
      v.translations.ko.content = "";
    });

    expect(toInput(values, post).translations).toEqual({
      ko: { description: "", content: "" },
    });
  });
});

describe("isLiveChange", () => {
  const draft: AdminPost = {
    ...post,
    translations: [{ ...post.translations[0]!, status: "DRAFT" }],
  };

  it("should be true for a published language and the shared fields", () => {
    const text = edit((v) => {
      v.translations.ko.content = "새 본문";
    });
    const title = edit((v) => {
      v.title = "New title";
    });

    expect(isLiveChange(text, post)).toBe(true);
    expect(isLiveChange(title, post)).toBe(true);
    expect(isLiveChange(title, draft)).toBe(false);
  });

  it("should be false for a new language of a published post", () => {
    const values = edit((v) => {
      v.translations.en.content = "Text";
    });

    expect(isLiveChange(values, post)).toBe(false);
  });
});
