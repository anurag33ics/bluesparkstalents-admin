import { NextResponse, type NextRequest } from "next/server";

/*
 * Optimistic gate: requests without a session cookie go to sign-in before any
 * page renders. It only checks that the cookie exists; the console layout,
 * every server action and the API verify the session and permissions for real.
 */

const sessionCookie = process.env.AUTH_COOKIE_NAME ?? "bs_session";

export function proxy(request: NextRequest) {
  if (request.cookies.has(sessionCookie)) return NextResponse.next();

  const url = request.nextUrl.clone();
  const next = `${request.nextUrl.pathname}${request.nextUrl.search}`;
  url.pathname = "/login";
  url.search = next === "/" ? "" : `?next=${encodeURIComponent(next)}`;
  return NextResponse.redirect(url);
}

export const config = {
  // Everything except sign-in, Next.js internals and static files.
  matcher: ["/((?!login|_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|webp|ico)$).*)"],
};
