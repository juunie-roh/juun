import type { ContentStatus } from "@juun/db";

import { Badge } from "@/components/ui/badge";

/** State of a translation. Missing means that it was never written. */
export type TranslationStatus = ContentStatus | "MISSING";

const badges = {
  PUBLISHED: { label: "Published", variant: "default" },
  DRAFT: { label: "Draft", variant: "secondary" },
  MISSING: { label: "Missing", variant: "outline" },
} as const satisfies Record<TranslationStatus, object>;

export default function StatusBadge({ status }: { status: TranslationStatus }) {
  const { label, variant } = badges[status];

  return <Badge variant={variant}>{label}</Badge>;
}
