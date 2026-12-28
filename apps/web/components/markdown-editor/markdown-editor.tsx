"use client";

import React from "react";

import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";

import MarkdownPreview from "./markdown-preview";

export interface PreviewState {
  /** Rendered preview, or null when there is none. */
  content: React.ReactElement | null;
  /** Error message, or null on success. */
  error: string | null;
}

/**
 * Server Action that renders markdown. The markdown pipeline is server-only.
 */
export type PreviewAction = (
  previous: PreviewState,
  markdown: string,
) => Promise<PreviewState>;

interface MarkdownEditorProps extends Omit<
  React.ComponentProps<typeof Textarea>,
  "value" | "defaultValue" | "onChange"
> {
  value: string;
  onChange: (value: string) => void;
  previewAction: PreviewAction;
  /** Preview of the first value, when the server already rendered it. */
  initialPreview?: React.ReactElement;
}

/**
 * Markdown text next to its preview, or in tabs on phones.
 *
 * Fills its parent, which has to have a height. Other props go to the textarea.
 */
export default function MarkdownEditor({
  value,
  onChange,
  previewAction,
  initialPreview,
  className,
  ...props
}: MarkdownEditorProps) {
  const isMobile = useIsMobile();

  const [state, runPreview, isPending] = React.useActionState(
    async (previous: PreviewState, markdown: string) => {
      try {
        return await previewAction(previous, markdown);
      } catch {
        // Thrown errors would replace the editor, and the text in it, with
        // the error page.
        return { ...previous, error: "The server could not be reached." };
      }
    },
    { content: initialPreview ?? null, error: null },
  );

  // Debounced preview: re-render on the server 500ms after typing stops.
  // The action posts the content in the request body (no URL length limit),
  // and useActionState serializes calls so responses can't land out of order.
  const requested = React.useRef(initialPreview ? value : "");
  React.useEffect(() => {
    if (value === requested.current) return;

    const timer = setTimeout(() => {
      requested.current = value;
      // The useActionState dispatch must run inside a transition when called
      // programmatically — this keeps the previous preview mounted while the
      // server re-renders (no reload/flash) and lets isPending update.
      React.startTransition(() => runPreview(value));
    }, 500);
    return () => clearTimeout(timer);
  }, [value, runPreview]);

  const input = (
    <Textarea
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={cn(
        "field-sizing-fixed h-full min-h-0 resize-none font-mono",
        className,
      )}
      placeholder="# Start writing markdown..."
      {...props}
    />
  );
  const preview = (
    <MarkdownPreview
      content={state.content}
      error={state.error}
      isPending={isPending}
    />
  );

  if (isMobile) {
    return (
      <Tabs defaultValue="write" className="h-full p-2">
        <TabsList className="w-full">
          <TabsTrigger value="write">Write</TabsTrigger>
          <TabsTrigger value="preview">Preview</TabsTrigger>
        </TabsList>
        {/* Stays mounted, so the cursor and undo history survive a look at the
            preview. */}
        <TabsContent
          value="write"
          forceMount
          className="min-h-0 data-[state=inactive]:hidden"
        >
          {input}
        </TabsContent>
        <TabsContent value="preview" className="min-h-0">
          {preview}
        </TabsContent>
      </Tabs>
    );
  }

  return (
    <ResizablePanelGroup orientation="horizontal" className="h-full">
      <ResizablePanel className="flex flex-col p-4">{input}</ResizablePanel>
      <ResizableHandle withHandle />
      <ResizablePanel className="flex flex-col">{preview}</ResizablePanel>
    </ResizablePanelGroup>
  );
}
