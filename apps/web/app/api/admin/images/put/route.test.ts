// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const { session, put } = vi.hoisted(() => {
  process.env.ADMIN_ALLOWED_EMAILS = "admin@example.test";
  return {
    session: { current: null as { user: { email: string } } | null },
    put: vi.fn(),
  };
});

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("@juun/db", () => ({ prisma: {} }));
vi.mock("better-auth/adapters/prisma", () => ({ prismaAdapter: vi.fn() }));
vi.mock("better-auth/next-js", () => ({ nextCookies: vi.fn() }));
vi.mock("better-auth", () => ({
  betterAuth: () => ({ api: { getSession: async () => session.current } }),
}));
vi.mock("@vercel/blob", () => ({ put }));

import { POST } from "./route";

const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);

function upload(body: BodyInit, filename = "cover.png") {
  const url = new URL("http://localhost/api/admin/images/put");
  url.searchParams.set("filename", filename);
  return POST(new Request(url, { method: "POST", body }));
}

beforeEach(() => {
  session.current = { user: { email: "admin@example.test" } };
  put.mockReset().mockImplementation(async (pathname: string) => ({
    pathname: pathname.replace(/(\.\w+)$/, "-r4nd0m$1"),
  }));
});

describe("POST /api/admin/images/put", () => {
  it.each([null, { user: { email: "other@example.test" } }])(
    "should reject %j",
    async (current) => {
      session.current = current;

      expect((await upload(PNG)).status).toBe(401);
      expect(put).not.toHaveBeenCalled();
    },
  );

  it("should store an image without ever overwriting one", async () => {
    const response = await upload(PNG, "My Cover (최종).PNG");

    expect(await response.json()).toEqual({
      src: "/images/blog/my-cover-r4nd0m.png",
    });
    expect(put).toHaveBeenCalledWith("images/blog/my-cover.png", PNG, {
      access: "private",
      contentType: "image/png",
      addRandomSuffix: true,
      allowOverwrite: false,
    });
  });

  it.each(["../../secrets.png", "/etc/passwd", "a/b\\c.png", "한글.png", ""])(
    "should stay in images/blog for the name %j",
    async (filename) => {
      await upload(PNG, filename);

      expect(put.mock.calls[0]?.[0]).toMatch(/^images\/blog\/[a-z0-9-]+\.png$/);
    },
  );

  it("should go by the contents and not by the name", async () => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"><script>alert(1)</script></svg>`;

    for (const body of [svg, "<html></html>", ""]) {
      expect((await upload(body, "cover.png")).status).toBe(415);
    }
    await upload(PNG, "page.html");

    expect(put).toHaveBeenCalledTimes(1);
    expect(put.mock.calls[0]?.[0]).toBe("images/blog/page.png");
  });

  it("should reject images over 4 MB", async () => {
    const response = await upload(
      Buffer.concat([PNG, Buffer.alloc(4 * 1024 * 1024)]),
    );

    expect(response.status).toBe(413);
    expect(put).not.toHaveBeenCalled();
  });

  it("should not reveal why the store failed", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    put.mockRejectedValue(new Error("token vercel_blob_rw_secret"));

    const response = await upload(PNG);

    expect(response.status).toBe(502);
    expect(await response.text()).not.toContain("secret");
    log.mockRestore();
  });
});
