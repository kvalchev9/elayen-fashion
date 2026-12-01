import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function POST(request: Request) {
  try {
    const body = await request.json() as Record<string, unknown>;
    const token = typeof body.token === "string" ? body.token : "";
    if (token.length < 32 || token.length > 128)
      return NextResponse.json({ success: false, error: "Линкът е невалиден или е изтекъл. Поискай нов." }, { status: 400 });
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const result = await prisma.customer.updateMany({
      where: { emailVerificationHash: tokenHash, emailVerificationExpiresAt: { gt: new Date() }, emailVerifiedAt: null },
      data: { emailVerifiedAt: new Date(), emailVerificationHash: null, emailVerificationExpiresAt: null },
    });
    if (result.count !== 1)
      return NextResponse.json({ success: false, error: "Линкът е невалиден, изтекъл или вече е използван." }, { status: 400 });
    return NextResponse.json({ success: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("CUSTOMER_VERIFY_EMAIL_ERROR", error);
    return NextResponse.json({ success: false, error: "Не успяхме да потвърдим имейла. Опитай отново." }, { status: 500 });
  }
}
