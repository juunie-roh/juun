import { ArrowRight, List } from "lucide-react";
import { type Locale, useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { getPathname, Link } from "@/i18n/navigation";

interface TranslationMissingProps {
  /**
   * Path of the content without the locale, e.g. `/blog/15`.
   */
  href: string;
  /**
   * Locale the content can be read in instead (its `x-default`).
   */
  locale: Locale;
  /**
   * Path of the list the content belongs to.
   */
  listHref: string;
}

/**
 * Shown when database content exists, but not in the requested locale.
 */
export default function TranslationMissing({
  href,
  locale,
  listHref,
}: TranslationMissingProps) {
  const t = useTranslations("/.translation-missing");

  return (
    <article className="flex size-full items-center justify-center">
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="mb-4 text-3xl font-bold tracking-tighter">
          {t("title")}
        </h1>
        <p className="mb-8 text-secondary-foreground">
          {t("description", { locale })}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Button asChild>
            {/* Full page load: an intercepted route (the timeline dialog) would
                keep rendering the locale navigated from. */}
            <a href={getPathname({ href, locale })} hrefLang={locale}>
              {t("link", { locale })}
              <ArrowRight />
            </a>
          </Button>
          <Button asChild variant="link">
            <Link href={listHref}>
              <List />
              {t("list")}
            </Link>
          </Button>
        </div>
      </div>
    </article>
  );
}
