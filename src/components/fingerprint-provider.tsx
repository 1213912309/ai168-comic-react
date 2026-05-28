"use client";

import { useEffect } from "react";

const STORAGE_KEY = "ai_comic_uid";
const COOKIE_NAME = "ai_comic_uid";
const DEFAULT_USER_ID = "local-dev-user";

/**
 * Syncs the ai_comic_uid cookie (set by middleware on first request)
 * into localStorage so that apiFetch can read it via getUserId().
 */
export function FingerprintProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  useEffect(() => {
    const existing = localStorage.getItem(STORAGE_KEY);
    if (existing) return; // already set

    const cookieUid = document.cookie
      .split("; ")
      .find((c) => c.startsWith(`${COOKIE_NAME}=`))
      ?.split("=")[1];

    localStorage.setItem(STORAGE_KEY, cookieUid || DEFAULT_USER_ID);
  }, []);

  return <>{children}</>;
}
