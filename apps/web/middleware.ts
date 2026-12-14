import { NextResponse, type NextRequest } from "next/server";

/** Protect packing-slip pages; API routes enforce session+CSRF themselves. */
export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname.startsWith("/admin/packing")) {
    const token = req.cookies.get("olenevod_session")?.value;
    if (!token) {
      const url = req.nextUrl.clone();
      url.pathname = "/admin";
      return NextResponse.redirect(url);
    }
  }
  if (pathname.startsWith("/api/admin")) {
    const res = NextResponse.next();
    return res;
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/packing/:path*", "/api/admin/:path*"]
};
