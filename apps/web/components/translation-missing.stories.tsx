import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import TranslationMissing from "./translation-missing";

const meta: Meta<typeof TranslationMissing> = {
  title: "Components/Translation Missing",
  component: TranslationMissing,
  parameters: {
    layout: "centered",
    docs: {
      subtitle:
        "Notice for database content that is not translated into this locale.",
    },
  },
  tags: ["autodocs"],
  args: { href: "/blog/15", locale: "ko", listHref: "/blog" },
};

export default meta;

type Story = StoryObj<typeof TranslationMissing>;

export const KoreanOnly: Story = {
  play: async ({ canvas }) => {
    const link = canvas.getByRole("link", { name: "Read in Korean" });
    await expect(link).toHaveAttribute("href", "/ko/blog/15");
    await expect(link).toHaveAttribute("hreflang", "ko");
    await expect(
      canvas.getByRole("link", { name: "Return to List" }),
    ).toHaveAttribute("href", "/en/blog");
  },
};

export const EnglishOnly: Story = {
  args: { href: "/timeline/5", locale: "en", listHref: "/#timeline" },
  globals: { locale: "ko" },
  play: async ({ canvas }) => {
    const link = canvas.getByRole("link", { name: "영어로 읽기" });
    await expect(link).toHaveAttribute("href", "/en/timeline/5");
  },
};
