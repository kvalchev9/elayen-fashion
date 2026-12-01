import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { transporter, SUPPORT_EMAIL } from "@/lib/mail";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await request.json() as Record<string, unknown>;
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ success: false, error: "Въведи валиден имейл адрес." }, { status: 400 });
    }

    const customer = await prisma.customer.findUnique({ where: { email }, select: { id: true, email: true, name: true } });
    if (customer) {
      const token = randomBytes(32).toString("base64url");
      const tokenHash = createHash("sha256").update(token).digest("hex");
      const expiresAt = new Date(Date.now() + 30 * 60 * 1000);
      await prisma.customer.update({
        where: { id: customer.id },
        data: { passwordResetHash: tokenHash, passwordResetExpiresAt: expiresAt },
      });

      const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://elayen.eu").replace(/\/$/, "");
      const resetUrl = `${baseUrl}/account/reset-password?token=${encodeURIComponent(token)}`;
      await transporter.sendMail({
        from: process.env.ORDER_FROM_EMAIL || "orders@elayen.eu",
        to: customer.email,
        replyTo: SUPPORT_EMAIL,
        subject: "Възстановяване на паролата · ELAYEN",
        text: `Здравей, ${customer.name}! Получихме заявка за смяна на паролата ти. Отвори този еднократен линк в следващите 30 минути: ${resetUrl}\n\nАко не си поискал смяна, игнорирай това писмо.`,
        html: `<div style="font-family:Arial,sans-serif;color:#24221f;max-width:560px;margin:auto;padding:32px"><p style="letter-spacing:3px;font-size:12px">ELAYEN</p><h1 style="font-weight:500">Смяна на парола</h1><p>Здравей, ${customer.name.replace(/[&<>"]/g, "")}!</p><p>Получихме заявка за смяна на паролата ти. Линкът е еднократен и е валиден 30 минути.</p><p style="margin:28px 0"><a href="${resetUrl}" style="background:#24221f;color:#fff;padding:14px 22px;text-decoration:none">Задай нова парола</a></p><p>Ако не си поискал смяна, игнорирай това писмо.</p></div>`,
      });
    }

    return NextResponse.json(
      { success: true, message: "Ако има профил с този имейл, ще получиш инструкции за смяна на паролата." },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("CUSTOMER_PASSWORD_RESET_REQUEST_ERROR", error);
    return NextResponse.json({ success: false, error: "В момента не успяхме да изпратим имейл. Опитай отново по-късно." }, { status: 503 });
  }
}
