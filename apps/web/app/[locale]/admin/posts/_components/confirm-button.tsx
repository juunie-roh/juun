"use client";

import React from "react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ConfirmButtonProps extends Omit<
  React.ComponentProps<typeof Button>,
  "onClick" | "title" | "variant"
> {
  /** Question to answer, such as "Delete this draft?". */
  title: string;
  description: React.ReactNode;
  /** Label of the button that goes ahead. */
  action: string;
  /** Whether it deletes something for good. */
  isDestructive?: boolean;
  variant?: "default" | "outline";
  onConfirm: () => void;
  /** More content for the dialog, such as a field. */
  details?: React.ReactNode;
}

/** A button that asks before it does anything. */
export default function ConfirmButton({
  title,
  description,
  action,
  onConfirm,
  details,
  isDestructive,
  variant = "outline",
  className,
  ...props
}: ConfirmButtonProps) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button
          type="button"
          variant={variant}
          className={cn(
            isDestructive && "text-destructive hover:text-destructive",
            className,
          )}
          {...props}
        />
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        {details}
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant={isDestructive ? "destructive" : "default"}
            onClick={onConfirm}
          >
            {action}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
