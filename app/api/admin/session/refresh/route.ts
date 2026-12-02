import { NextResponse } from "next/server";
import { ADMIN_SESSION_TTL_SECONDS, createAdminSession, isAdminRequest } from "@/lib/admin-session";

export async function POST(request: Request) {
  if (!(await isAdminRequest(request))) {
    return NextResponse.json(
      { success: false, error: "Unauthorized" },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  const response = NextResponse.json(
    { success: true },
    { headers: { "Cache-Control": "no-store" } },
  );
  response.cookies.set("admin_auth", await createAdminSession(), {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    maxAge: ADMIN_SESSION_TTL_SECONDS,
    path: "/",
  });
  return response;
}
