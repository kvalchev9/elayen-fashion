import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { ADMIN_SESSION_TTL_SECONDS, createAdminSession } from "@/lib/admin-session";

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ success: false, error: "Невалидна заявка" }, { status: 400 });
  }

  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminPassword || !process.env.ADMIN_SESSION_SECRET) {
    return NextResponse.json(
      { success: false, error: "Администраторският достъп не е конфигуриран" },
      { status: 503 },
    );
  }

  const submittedPassword =
    typeof body === "object" && body !== null && "password" in body
      ? (body as { password?: unknown }).password
      : undefined;

  if (typeof submittedPassword !== "string" || submittedPassword.length > 1024) {
    return NextResponse.json({ success: false }, { status: 401 });
  }

  const expected = Buffer.from(adminPassword, "utf8");
  const submitted = Buffer.from(submittedPassword, "utf8");
  const passwordMatches =
    expected.length === submitted.length && timingSafeEqual(expected, submitted);

  if (!passwordMatches) {
    return NextResponse.json({ success: false }, { status: 401 });
  }

  const response = NextResponse.json({ success: true });
  response.cookies.set("admin_auth", await createAdminSession(), {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    maxAge: ADMIN_SESSION_TTL_SECONDS,
    path: "/",
  });
  response.headers.set("Cache-Control", "no-store");

  return response;
}
