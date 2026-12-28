"use client";

import React from "react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

/**
 * Keeps an error in the rendered markdown inside the preview. Half-typed text
 * can be anything, and without this it would take the editor down with it.
 */
class PreviewBoundary extends React.Component<
  React.PropsWithChildren,
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidUpdate(previous: React.PropsWithChildren) {
    // Try again with the next preview.
    if (this.state.failed && previous.children !== this.props.children)
      this.setState({ failed: false });
  }

  render() {
    return this.state.failed ? (
      <PreviewError>This text could not be displayed.</PreviewError>
    ) : (
      this.props.children
    );
  }
}

function PreviewError({ children }: { children: React.ReactNode }) {
  return (
    <Alert variant="destructive">
      <AlertTitle>Preview failed</AlertTitle>
      <AlertDescription>{children}</AlertDescription>
    </Alert>
  );
}

interface MarkdownPreviewProps {
  content: React.ReactElement | null;
  error: string | null;
  /** Whether a server re-render is in flight (dims the stale preview). */
  isPending?: boolean;
}

export default function MarkdownPreview({
  content,
  error,
  isPending,
}: MarkdownPreviewProps) {
  return (
    <ScrollArea
      className={cn("h-full p-4 transition-opacity", isPending && "opacity-60")}
    >
      {error ? (
        <PreviewError>{error}</PreviewError>
      ) : content ? (
        <PreviewBoundary>{content}</PreviewBoundary>
      ) : (
        <p className="text-muted-foreground">Start typing to see preview...</p>
      )}
    </ScrollArea>
  );
}
