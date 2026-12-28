import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import React from "react";
import { expect, fn, userEvent, waitFor } from "storybook/test";

import MarkdownEditor from "./markdown-editor";

const previewAction = fn();

function Broken(): React.ReactElement {
  throw new Error("Broken markdown");
}

const meta: Meta<typeof MarkdownEditor> = {
  title: "Components/Markdown Editor",
  component: MarkdownEditor,
  parameters: { layout: "padded" },
  args: { value: "", previewAction, "aria-label": "Text" },
  beforeEach: () => {
    previewAction.mockReset().mockImplementation(async (_previous, text) => ({
      content: <p>Preview of {text}</p>,
      error: null,
    }));
  },
  render: function Render(args) {
    const [value, setValue] = React.useState(args.value);
    return (
      <div className="h-96 rounded-lg border">
        <MarkdownEditor {...args} value={value} onChange={setValue} />
      </div>
    );
  },
};

export default meta;

type Story = StoryObj<typeof MarkdownEditor>;

export const Default: Story = {
  args: { value: "first" },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("Preview of first")).toBeVisible();
  },
};

export const RenderedByServer: Story = {
  args: { value: "first", initialPreview: <p>From the server</p> },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("From the server")).toBeVisible();
    await expect(previewAction).not.toHaveBeenCalled();

    await userEvent.type(canvas.getByLabelText("Text"), " edit");
    await expect(
      await canvas.findByText("Preview of first edit"),
    ).toBeVisible();
  },
};

/** Neither a failed request nor broken markdown may take the text away. */
export const KeepsTextOnFailure: Story = {
  play: async ({ canvas }) => {
    const input = canvas.getByLabelText("Text");

    previewAction.mockRejectedValueOnce(new Error("Offline"));
    await userEvent.type(input, "one");
    await canvas.findByText("The server could not be reached.");
    await expect(input).toHaveValue("one");

    previewAction.mockResolvedValueOnce({ content: <Broken />, error: null });
    await userEvent.type(input, " two");
    await canvas.findByText("This text could not be displayed.");
    await expect(input).toHaveValue("one two");

    await userEvent.type(input, " three");
    await waitFor(() =>
      expect(canvas.getByText("Preview of one two three")).toBeVisible(),
    );
  },
};
