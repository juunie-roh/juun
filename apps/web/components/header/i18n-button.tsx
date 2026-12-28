"use client";

import { Globe } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { getPathname, usePathname, useRouter } from "@/i18n/navigation";

export default function I18nButton() {
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const t = useTranslations("/.header.i18n");

  // The admin pages are in English only. There, switching the language would
  // only discard what is in the editor, which has its own language tabs.
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return null;

  const handleLocaleChange = () => {
    const newLocale = locale === "ko" ? "en" : "ko";

    // Timeline entries are intercepted as a dialog on client-side navigation,
    // and Next.js resolves an intercepted route's `[locale]` from the page
    // navigated from. The entry would keep its old language under the new URL,
    // so load the page instead.
    if (pathname.startsWith("/timeline/")) {
      window.location.replace(
        getPathname({ href: pathname, locale: newLocale }),
      );
      return;
    }

    router.replace(pathname, { locale: newLocale });
  };

  return (
    <Button
      variant="ghost"
      size="icon"
      className="relative"
      aria-label={t("aria-label")}
      onClick={handleLocaleChange}
    >
      <Globe />
      <span className="absolute right-0.5 bottom-0.5 font-black tracking-tighter [-webkit-text-stroke:1px_var(--color-background)] [text-stroke:1px_var(--color-background)]">
        {locale.toUpperCase()}
      </span>
      <span className="sr-only">{t("label")}</span>
    </Button>
  );
}
