import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { toStaticParams } from "./static-params";

describe("toStaticParams", () => {
  // Any other order puts the content of a post into the shell of the route.
  it("should start with the placeholder", () => {
    expect(toStaticParams([{ id: 17 }, { id: 3 }])).toEqual([
      { id: "0" },
      { id: "17" },
      { id: "3" },
    ]);
  });

  it("should not be empty without content", () => {
    expect(toStaticParams([])).toEqual([{ id: "0" }]);
  });
});
