import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { randomUUID } from "crypto";
import { recordPageView } from "@/lib/analytics";

const VISITOR_COOKIE = "elayen_visitor";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const path = typeof body.path === "string" ? body.path : "/";
    if (!path.startsWith("/") || path.startsWith("//") || path.length > 300 || path.startsWith("/admin") || path.startsWith("/api")) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    const cookieStore = await cookies();
    let visitorId = cookieStore.get(VISITOR_COOKIE)?.value;
    if (!visitorId || !/^[0-9a-f-]{36}$/i.test(visitorId)) visitorId = randomUUID();

    await recordPageView(visitorId, path);

    const response = NextResponse.json({ ok: true });
    if (!cookieStore.get(VISITOR_COOKIE)?.value) {
      response.cookies.set(VISITOR_COOKIE, visitorId, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 365,
      });
    }
    return response;
  } catch {
    return NextResponse.json({ ok: false }, { status: 503 });
  }
}
