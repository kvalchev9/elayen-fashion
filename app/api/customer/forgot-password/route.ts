import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { transporter } from "@/lib/mail";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function POST(request: Request) {
  try {
    const body = await request.json() as Record<string, unknown>;
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      return NextResponse.json({ success: false, error: "Въведи валиден имейл адрес." }, { status: 400 });
    const customer = await prisma.customer.findUnique({ where: { email }, select: { id: true, email: true, name: true, emailVerifiedAt: true } });
    if (customer?.emailVerifiedAt) {
      const token = randomBytes(32).toString("base64url");
      const tokenHash = createHash("sha256").update(token).digest("hex");
      await prisma.customer.update({ where: { id: customer.id }, data: { passwordResetHash: tokenHash, passwordResetExpiresAt: new Date(Date.now() + 30*60*1000) } });
      const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://elayen.eu").replace(/\/$/, "");
      const resetUrl = `${baseUrl}/account/reset-password?token=${encodeURIComponent(token)}`;
      const safeName = customer.name.replace(/[&<>"']/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c] || c));
      await transporter.sendMail({
        from: process.env.ORDER_FROM_EMAIL || "orders@elayen.eu", to: customer.email,
        replyTo: process.env.SUPPORT_EMAIL || "office@elayen.eu", subject: "Възстановяване на паролата · ELAYEN",
        text: `Здравей, ${customer.name}! Получихме заявка за смяна на паролата. Еднократният линк е валиден 30 минути: ${resetUrl}\nАко не си поискал смяна, игнорирай писмото.`,
        html: `<div style="font-family:Arial,sans-serif;color:#24221f;max-width:560px;margin:auto;padding:36px 28px"><p style="letter-spacing:4px;font-size:13px">ELAYEN</p><h1 style="font-weight:500">Смяна на парола</h1><p>Здравей, ${safeName}!</p><p>Получихме заявка за смяна на паролата ти. Линкът е еднократен и е валиден 30 минути.</p><p style="margin:32px 0"><a href="${resetUrl}" style="display:inline-block;background:#24221f;color:#fff;padding:15px 24px;text-decoration:none">Задай нова парола</a></p><p style="font-size:13px;color:#777168">Ако не си поискал смяна, игнорирай това писмо.</p></div>`,
      });
    }
    return NextResponse.json({ success: true, message: "Ако има потвърден профил с този имейл, ще получиш инструкции за смяна на паролата." }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("CUSTOMER_PASSWORD_RESET_REQUEST_ERROR", error);
    return NextResponse.json({ success: false, error: "В момента не успяхме да изпратим имейл. Опитай отново по-късно." }, { status: 503 });
  }
}
