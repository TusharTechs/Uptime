"use client";

import { useEffect } from "react";
import { useThemeStore } from "@/lib/state/themeStore";

/** Syncs the zustand theme store with what the pre-hydration inline script
 *  already applied to the DOM, and wires up the "system" media-query
 *  listener. Renders nothing — purely a hydration side effect. */
export function ThemeHydrator() {
  const hydrate = useThemeStore((s) => s.hydrate);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  return null;
}
