import React from "react";

/**
 * Ask before leaving the page while there are unsaved changes.
 *
 * Covers closing or reloading the tab, and every link on the page. Next.js has
 * no event for navigation as a whole, so clicks on links are caught before
 * they reach it, wherever the link is.
 */
export function useUnsavedChanges(unsaved: boolean) {
  React.useEffect(() => {
    if (!unsaved) return;

    const handleUnload = (event: BeforeUnloadEvent) => event.preventDefault();

    const handleClick = (event: MouseEvent) => {
      const link = (event.target as Element).closest?.("a[href]");
      const opensHere =
        link instanceof HTMLAnchorElement &&
        link.target !== "_blank" &&
        !link.hasAttribute("download") &&
        event.button === 0 &&
        !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);
      if (!opensHere) return;

      if (!window.confirm("Leave without saving your changes?")) {
        event.preventDefault();
        event.stopPropagation();
      }
    };

    window.addEventListener("beforeunload", handleUnload);
    document.addEventListener("click", handleClick, { capture: true });
    return () => {
      window.removeEventListener("beforeunload", handleUnload);
      document.removeEventListener("click", handleClick, { capture: true });
    };
  }, [unsaved]);
}
