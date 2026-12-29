import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import PostTable from "./post-table";

const date = new Date("2026-01-08T00:00:00Z");

const meta: Meta<typeof PostTable> = {
  title: "Admin/Post Table",
  component: PostTable,
  parameters: { layout: "padded" },
  args: {
    posts: [
      {
        id: 16,
        title: "Value of Effort",
        category: "CASE_STUDY",
        image: null,
        created_at: date,
        updated_at: date,
        tags: [],
        translations: [
          { locale: "ko", status: "PUBLISHED", word_count: 1200 },
          { locale: "en", status: "DRAFT", word_count: 300 },
        ],
      },
      {
        id: 15,
        title: "Korean only",
        category: "OPINION",
        image: null,
        created_at: date,
        updated_at: date,
        tags: [],
        translations: [{ locale: "ko", status: "PUBLISHED", word_count: 900 }],
      },
    ],
  },
};

export default meta;

type Story = StoryObj<typeof PostTable>;

export const Default: Story = {
  play: async ({ canvas }) => {
    const edit = (title: string) =>
      canvas.getByRole("link", { name: `Edit ${title} in English` });

    await expect(edit("Value of Effort")).toHaveTextContent("Draft");
    await expect(edit("Korean only")).toHaveTextContent("Missing");
    await expect(edit("Korean only")).toHaveAttribute(
      "href",
      "/en/admin/posts/15?lang=en",
    );
  },
};

export const Empty: Story = {
  args: { posts: [] },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("No posts yet.")).toBeVisible();
  },
};
