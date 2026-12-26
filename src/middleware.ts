import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { corsHeaders, pagesOrigin } from "@/lib/http";

export function middleware(request: NextRequest) {
  const origin = request.headers.get("origin");
  const allowed = Boolean(origin && origin === pagesOrigin());
  if (request.method === "OPTIONS") {
    if (!allowed || !origin) return new NextResponse(null, { status: 403 });
    return new NextResponse(null, { status: 204, headers: corsHeaders(origin) });
  }
  const response = NextResponse.next();
  if (allowed && origin) {
    for (const [key, value] of Object.entries(corsHeaders(origin))) response.headers.set(key, value);
  }
  return response;
}

export const config = { matcher: "/api/:path*" };
