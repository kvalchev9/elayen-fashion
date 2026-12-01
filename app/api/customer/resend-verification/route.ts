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
    const customer = await prisma.customer.findUnique({ where: { email } });
    if (customer && !customer.emailVerifiedAt) {
      const now = new Date();
      if (customer.verificationEmailSentAt && now.getTime() - customer.verificationEmailSentAt.getTime() < 60_000)
        return NextResponse.json({ success: true, message: "Изчакай една минута преди да поискаш нов имейл." }, { headers: { "Cache-Control": "no-store" } });
      const token = randomBytes(32).toString("base64url");
      const tokenHash = createHash("sha256").update(token).digest("hex");
      await prisma.customer.update({ where: { id: customer.id }, data: { emailVerificationHash: tokenHash, emailVerificationExpiresAt: new Date(Date.now() + 24*60*60*1000), verificationEmailSentAt: now } });
      const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://elayen.eu").replace(/\/$/, "");
      const verifyUrl = `${baseUrl}/account/verify-email?token=${encodeURIComponent(token)}`;
      const safeName = customer.name.replace(/[&<>"']/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c] || c));
      await transporter.sendMail({
        from: process.env.ORDER_FROM_EMAIL || "orders@elayen.eu", to: customer.email,
        replyTo: process.env.SUPPORT_EMAIL || "office@elayen.eu", subject: "Потвърди регистрацията си · ELAYEN",
        text: `Здравей, ${customer.name}! Потвърди имейла си до 24 часа: ${verifyUrl}`,
        html: `<div style="font-family:Arial,sans-serif;color:#24221f;max-width:560px;margin:auto;padding:36px 28px"><p style="letter-spacing:4px;font-size:13px">ELAYEN</p><h1 style="font-weight:500">Потвърди имейла си</h1><p>Здравей, ${safeName}!</p><p>Използвай бутона, за да активираш профила си. Линкът е валиден 24 часа.</p><p style="margin:32px 0"><a href="${verifyUrl}" style="display:inline-block;background:#24221f;color:#fff;padding:15px 24px;text-decoration:none">Потвърди имейла</a></p></div>`,
      });
    }
    return NextResponse.json({ success: true, message: "Ако има непотвърден профил с този имейл, ще изпратим нов линк." }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("CUSTOMER_RESEND_VERIFICATION_ERROR", error);
    return NextResponse.json({ success: false, error: "Не успяхме да изпратим имейл. Опитай по-късно." }, { status: 503 });
  }
}
