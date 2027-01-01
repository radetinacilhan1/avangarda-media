"use client";

import type { MouseEvent, ReactNode } from "react";

// Return to the actual history entry so that query, filters, page and scroll
// survive. Standalone links and new tabs always have a working catalogue URL.
export function OpenLeafBack({ href, children }: { href: string; children: ReactNode }) {
  function back(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    const target = event.currentTarget.pathname;
    const navigation = (window as Window & {
      navigation?: { entries(): { url?: string | null }[]; currentEntry?: { index: number } };
    }).navigation;
    if (navigation?.currentEntry) {
      const entries = navigation.entries();
      const current = navigation.currentEntry.index;
      for (let i = current - 1; i >= 0; i--) {
        const url = entries[i]?.url;
        if (!url) return;
        const prior = new URL(url);
        if (prior.origin !== location.origin) return;
        if (prior.pathname === location.pathname && prior.search === location.search) continue;
        if (prior.pathname === target) {
          event.preventDefault();
          history.go(i - current);
        }
        return;
      }
    } else if (document.referrer && history.length > 1 && !location.hash) {
      const prior = new URL(document.referrer);
      if (prior.origin === location.origin && prior.pathname === target) {
        event.preventDefault();
        history.back();
      }
    }
  }

  return <a href={href} onClick={back} data-leaf-back="">{children}</a>;
}
