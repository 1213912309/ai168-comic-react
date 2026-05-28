const STORAGE_KEY = "ai_comic_uid";
const DEFAULT_USER_ID = "local-dev-user";

/**
 * Read the user ID from localStorage.
 * The cookie is set by middleware; FingerprintProvider syncs it to localStorage.
 */
export function getUserId(): string {
  if (typeof window === "undefined") return DEFAULT_USER_ID;
  return localStorage.getItem(STORAGE_KEY) || DEFAULT_USER_ID;
}
