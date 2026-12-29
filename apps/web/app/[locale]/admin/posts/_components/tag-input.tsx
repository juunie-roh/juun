"use client";

import { X } from "lucide-react";
import React from "react";

import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";

interface TagInputProps extends Omit<
  React.ComponentProps<typeof Input>,
  "value" | "onChange" | "list"
> {
  value: string[];
  onChange: (tags: string[]) => void;
  /** Tags in use, to suggest while typing. */
  suggestions: string[];
}

export default function TagInput({
  value,
  onChange,
  suggestions,
  onBlur,
  ...props
}: TagInputProps) {
  const listId = React.useId();
  const [text, setText] = React.useState("");

  const add = (input: string) => {
    const names = input
      .split(",")
      .map((name) => name.trim())
      .filter(Boolean)
      // Reuse the existing spelling, so "react" does not become a second tag
      // next to "React".
      .map(
        (name) =>
          suggestions.find((s) => s.toLowerCase() === name.toLowerCase()) ??
          name,
      );
    if (names.length > 0) onChange([...new Set([...value, ...names])]);
    setText("");
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    // Enter also ends the composition of a Korean syllable.
    if (event.nativeEvent.isComposing) return;

    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      add(text);
    } else if (event.key === "Backspace" && text === "") {
      onChange(value.slice(0, -1));
    }
  };

  return (
    <div className="space-y-2">
      <Input
        value={text}
        list={listId}
        placeholder="Type a tag, then press Enter"
        autoComplete="off"
        onChange={(event) => setText(event.target.value)}
        onKeyDown={handleKeyDown}
        onBlur={(event) => {
          add(text);
          onBlur?.(event);
        }}
        {...props}
      />
      <datalist id={listId}>
        {suggestions
          .filter((name) => !value.includes(name))
          .map((name) => (
            <option key={name} value={name} />
          ))}
      </datalist>
      {value.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {value.map((name) => (
            <li key={name}>
              <Badge variant="secondary">
                {name}
                <button
                  type="button"
                  aria-label={`Remove ${name}`}
                  className="-mr-1 rounded-full p-0.5 hover:bg-muted-foreground/20"
                  onClick={() => onChange(value.filter((tag) => tag !== name))}
                >
                  <X className="size-3" />
                </button>
              </Badge>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
