"use client";

import { useLocale } from "next-intl";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { getPathname } from "@/i18n/navigation";
import { authClient } from "@/lib/auth-client";

export default function SignOut() {
  const locale = useLocale();
  const [pending, setPending] = useState(false);

  const handleSignOut = async () => {
    setPending(true);
    await authClient.signOut();
    // Load the page instead of navigating. Next.js keeps recent pages in
    // memory, and drafts must not stay there after signing out.
    window.location.replace(getPathname({ href: "/auth", locale }));
  };

  return (
    <Button variant="outline" onClick={handleSignOut} disabled={pending}>
      {pending ? "Signing out..." : "Sign out"}
    </Button>
  );
}
