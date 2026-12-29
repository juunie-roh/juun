import config, { defineConfig } from "@config/eslint";

/** @type {import('eslint').Linter.Config[]} */
export default defineConfig([
  ...config,
  {
    // Ignore auto-generated next-intl type definitions
    ignores: ["messages/ko.d.json.ts"],
  },
  {
    // Drafts are visible to the admin only. Everything that can read or change
    // them goes through `lib/server/admin`, which checks the session.
    ignores: ["lib/server/admin/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@juun/db/admin/*"],
              allowTypeImports: true,
              message: "Use `@/lib/server/admin` instead.",
            },
          ],
        },
      ],
    },
  },
]);
