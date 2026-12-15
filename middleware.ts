import { NextResponse, type NextRequest } from "next/server";
import { GEO_COOKIE, isCareerBlocked } from "@/lib/geo";

// Reads the visitor's country (Vercel sets x-vercel-ip-country), saves it in a
// cookie for the UI, and keeps visitors from Pakistan, Afghanistan and
// Bangladesh away from the Career Building pages.
export function middleware(req: NextRequest) {
  const country = (req.headers.get("x-vercel-ip-country") || req.geo?.country || "").toUpperCase();
  const blocked = isCareerBlocked(country);
  const { pathname, searchParams } = req.nextUrl;

  let res = NextResponse.next();

  if (blocked) {
    if (pathname === "/cv-writing" || pathname.startsWith("/cv-writing/")) {
      const url = req.nextUrl.clone();
      url.pathname = "/";
      url.search = "";
      url.hash = "";
      res = NextResponse.redirect(url);
    } else if (pathname === "/contact" && searchParams.get("service") === "career-building") {
      const url = req.nextUrl.clone();
      url.searchParams.delete("service");
      res = NextResponse.redirect(url);
    }
  }

  res.cookies.set(GEO_COOKIE, country || "XX", { path: "/", sameSite: "lax", maxAge: 60 * 60 * 24 });
  return res;
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|.*\\..*).*)"],
};
