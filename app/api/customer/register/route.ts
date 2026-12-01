import { randomBytes, createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/customer-auth";
import { transporter } from "@/lib/mail";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await request.json() as Record<string, unknown>;
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    if (name.length < 2 || name.length > 120 || email.length > 254 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
        password.length < 10 || password.length > 128) {
      return NextResponse.json({ success: false, error: "Въведи име, валиден имейл и парола с поне 10 символа." }, { status: 400 });
    }
    const token = randomBytes(32).toString("base64url");
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const customer = await prisma.customer.create({
      data: { name, email, passwordHash: await hashPassword(password), emailVerificationHash: tokenHash, emailVerificationExpiresAt: expiresAt, verificationEmailSentAt: new Date() },
      select: { id: true, name: true, email: true },
    });
    const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://elayen.eu").replace(/\/$/, "");
    const verifyUrl = `${baseUrl}/account/verify-email?token=${encodeURIComponent(token)}`;
    const safeName = name.replace(/[&<>"']/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c] || c));
    await transporter.sendMail({
      from: process.env.ORDER_FROM_EMAIL || "orders@elayen.eu",
      to: customer.email,
      replyTo: process.env.SUPPORT_EMAIL || "office@elayen.eu",
      subject: "Потвърди регистрацията си · ELAYEN",
      text: `Здравей, ${name}! Благодарим ти за регистрацията в ELAYEN. Потвърди имейла си до 24 часа: ${verifyUrl}`,
      html: `<div style="font-family:Arial,sans-serif;color:#24221f;max-width:560px;margin:auto;padding:36px 28px"><p style="letter-spacing:4px;font-size:13px">ELAYEN</p><h1 style="font-weight:500;margin-top:32px">Добре дошъл в ELAYEN</h1><p>Здравей, ${safeName}!</p><p>Благодарим ти, че създаде профил. Потвърди имейл адреса си, за да активираш профила и да можеш да влизаш в него.</p><p style="margin:32px 0"><a href="${verifyUrl}" style="display:inline-block;background:#24221f;color:#fff;padding:15px 24px;text-decoration:none">Потвърди имейла</a></p><p style="font-size:13px;color:#777168">Линкът е еднократен и е валиден 24 часа. Ако не си създавал профил, просто игнорирай това писмо.</p></div>`,
    });
    return NextResponse.json({ success: true, message: "Провери имейла си и потвърди регистрацията, за да активираш профила." }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      return NextResponse.json({ success: false, error: "Вече има регистрация с този имейл. Ако не е потвърдена, поискай нов линк." }, { status: 409 });
    }
    console.error("CUSTOMER_REGISTER_ERROR", error);
    return NextResponse.json({ success: false, error: "Регистрацията е създадена или не е завършена, но имейлът не беше изпратен. Опитай отново или използвай повторно изпращане." }, { status: 503 });
  }
}
