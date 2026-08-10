"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useActivityStore } from "@/lib/state/activityStore";

/**
 * No visual output — mounted once in the shell so activity accrues across
 * the whole visit, not just while the visitor is on the homepage.
 */
export function ActivityLogger() {
  const pathname = usePathname();
  const log = useActivityStore((s) => s.log);
  const loggedConnect = useRef(false);
  const lastPath = useRef<string | null>(null);

  useEffect(() => {
    if (loggedConnect.current) return;
    loggedConnect.current = true;
    const isReturning =
      typeof window !== "undefined" && window.localStorage.getItem("ta_visited") === "1";
    log("SYSTEM", isReturning ? "visitor reconnected" : "visitor connected");
  }, [log]);

  useEffect(() => {
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    log("SESSION", `exploring ${pathname}`);
  }, [pathname, log]);

  return null;
}
