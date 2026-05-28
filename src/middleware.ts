import createMiddleware from "next-intl/middleware";
import { NextRequest, NextResponse } from "next/server";
import { routing } from "./i18n/routing";

const COOKIE_NAME = "ai_comic_uid";

const intlMiddleware = createMiddleware(routing);

const DEFAULT_USER_ID = "local-dev-user";

export default function middleware(request: NextRequest) {
  const response = intlMiddleware(request);

  // Ensure ai_comic_uid cookie exists. Use fixed default so clearing cache
  // doesn't orphan existing projects to a new random userId.
  if (!request.cookies.get(COOKIE_NAME)) {
    response.cookies.set(COOKIE_NAME, DEFAULT_USER_ID, {
      maxAge: 365 * 24 * 60 * 60,
      path: "/",
      sameSite: "lax",
    });
  }

  return response;
}

export const config = {
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
