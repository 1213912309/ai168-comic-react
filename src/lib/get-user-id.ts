const DEFAULT_USER_ID = "local-dev-user";

export function getUserIdFromRequest(request: Request): string {
  return request.headers.get("x-user-id") || DEFAULT_USER_ID;
}
