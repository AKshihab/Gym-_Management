import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

/** First, optimistic check. Layouts call requireRole for the real one. */
export async function proxy(request: NextRequest) {
  const { response, userId } = await updateSession(request);
  if (userId) return response;

  const { pathname, search } = request.nextUrl;
  const next = encodeURIComponent(pathname + search);
  const under = (prefix: string) => pathname === prefix || pathname.startsWith(prefix + "/");

  if (under("/admin")) return redirectKeepingCookies(new URL(`/login?next=${next}`, request.url), response);
  if (under("/portal") && !under("/portal/login")) {
    return redirectKeepingCookies(new URL(`/portal/login?next=${next}`, request.url), response);
  }
  return response;
}

function redirectKeepingCookies(url: URL, from: NextResponse) {
  const redirect = NextResponse.redirect(url);
  for (const cookie of from.cookies.getAll()) redirect.cookies.set(cookie);
  return redirect;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|images/|favicon.ico|robots.txt|sitemap.xml).*)"],
};
