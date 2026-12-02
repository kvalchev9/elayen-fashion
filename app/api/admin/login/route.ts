import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { ADMIN_SESSION_TTL_SECONDS, createAdminSession } from "@/lib/admin-session";
import {
  clearAdminLoginFailures,
  getAdminIpHash,
  getLoginBlock,
  logAdminAuthEvent,
  recordFailedAdminLogin,
} from "@/lib/admin-security";

function tooManyRequests(blockedUntil: Date) {
  const retryAfter = Math.max(1, Math.ceil((blockedUntil.getTime() - Date.now()) / 1000));
  return NextResponse.json(
    { success: false, error: "Твърде много неуспешни опити. Опитай отново след 15 минути." },
    { status: 429, headers: { "Retry-After": String(retryAfter), "Cache-Control": "no-store" } },
  );
}

export async function POST(request: Request) {
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminPassword || !process.env.ADMIN_SESSION_SECRET) {
    return NextResponse.json(
      { success: false, error: "Администраторският достъп не е конфигуриран" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  let ipHash: string;
  try {
    ipHash = getAdminIpHash(request);
  } catch {
    return NextResponse.json(
      { success: false, error: "Администраторският достъп не е конфигуриран" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  const existingBlock = await getLoginBlock(ipHash);
  if (existingBlock) {
    await logAdminAuthEvent(ipHash, "rate_limited");
    return tooManyRequests(existingBlock);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    const blockedUntil = await recordFailedAdminLogin(ipHash);
    await logAdminAuthEvent(ipHash, "failure");
    return blockedUntil
      ? tooManyRequests(blockedUntil)
      : NextResponse.json({ success: false, error: "Невалидна заявка" }, { status: 400, headers: { "Cache-Control": "no-store" } });
  }

  const submittedPassword =
    typeof body === "object" && body !== null && "password" in body
      ? (body as { password?: unknown }).password
      : undefined;

  if (typeof submittedPassword !== "string" || submittedPassword.length > 1024) {
    const blockedUntil = await recordFailedAdminLogin(ipHash);
    await logAdminAuthEvent(ipHash, "failure");
    return blockedUntil
      ? tooManyRequests(blockedUntil)
      : NextResponse.json({ success: false }, { status: 401, headers: { "Cache-Control": "no-store" } });
  }

  const expected = Buffer.from(adminPassword, "utf8");
  const submitted = Buffer.from(submittedPassword, "utf8");
  const passwordMatches =
    expected.length === submitted.length && timingSafeEqual(expected, submitted);

  if (!passwordMatches) {
    const blockedUntil = await recordFailedAdminLogin(ipHash);
    await logAdminAuthEvent(ipHash, "failure");
    return blockedUntil
      ? tooManyRequests(blockedUntil)
      : NextResponse.json({ success: false, error: "Грешна парола." }, { status: 401, headers: { "Cache-Control": "no-store" } });
  }

  await clearAdminLoginFailures(ipHash);
  await logAdminAuthEvent(ipHash, "success");

  const response = NextResponse.json({ success: true }, { headers: { "Cache-Control": "no-store" } });
  response.cookies.set("admin_auth", await createAdminSession(), {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    maxAge: ADMIN_SESSION_TTL_SECONDS,
    path: "/",
  });

  return response;
}
