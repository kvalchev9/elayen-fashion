import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/customer-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await request.json() as Record<string, unknown>;
    const token = typeof body.token === "string" ? body.token : "";
    const password = typeof body.password === "string" ? body.password : "";
    if (token.length < 32 || token.length > 128 || password.length < 10 || password.length > 128) {
      return NextResponse.json({ success: false, error: "Линкът е невалиден или е изтекъл. Заяви нов." }, { status: 400 });
    }

    const tokenHash = createHash("sha256").update(token).digest("hex");
    const customer = await prisma.customer.findFirst({
      where: { passwordResetHash: tokenHash, passwordResetExpiresAt: { gt: new Date() } },
      select: { id: true },
    });
    if (!customer) {
      return NextResponse.json({ success: false, error: "Линкът е невалиден или е изтекъл. Заяви нов." }, { status: 400 });
    }

    const result = await prisma.customer.updateMany({
      where: { id: customer.id, passwordResetHash: tokenHash, passwordResetExpiresAt: { gt: new Date() } },
      data: { passwordHash: await hashPassword(password), passwordResetHash: null, passwordResetExpiresAt: null },
    });
    if (result.count !== 1) {
      return NextResponse.json({ success: false, error: "Линкът вече е използван или е изтекъл. Заяви нов." }, { status: 400 });
    }

    return NextResponse.json({ success: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("CUSTOMER_PASSWORD_RESET_ERROR", error);
    return NextResponse.json({ success: false, error: "Не успяхме да сменим паролата. Опитай отново." }, { status: 500 });
  }
}
