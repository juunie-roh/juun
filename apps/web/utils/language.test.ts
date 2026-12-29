import { describe, expect, it } from "vitest";

import { isWrongLanguage } from "./language";

const korean =
  "이 글은 한국어로 작성된 문서입니다. React Server Components 를 사용하면서 겪은 문제와 해결 과정을 정리했습니다.";
const english =
  "This article is written in English, and mentions 한글 only once in passing.";

describe("isWrongLanguage", () => {
  it("should accept text in its own language", () => {
    expect(isWrongLanguage("ko", korean)).toBe(false);
    expect(isWrongLanguage("en", english)).toBe(false);
  });

  it("should notice text in the other language", () => {
    expect(isWrongLanguage("en", korean)).toBe(true);
    expect(isWrongLanguage("ko", english)).toBe(true);
  });

  it("should ignore code and links", () => {
    const code = "```ts\nconst something = await fetchEverything();\n```";
    expect(isWrongLanguage("ko", `${korean}\n${code.repeat(20)}`)).toBe(false);
  });

  it("should not judge short text", () => {
    expect(isWrongLanguage("en", "제목")).toBe(false);
    expect(isWrongLanguage("ko", "")).toBe(false);
  });
});
