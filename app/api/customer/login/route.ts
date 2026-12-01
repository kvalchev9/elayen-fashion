import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { setCustomerCookie, verifyPassword } from "@/lib/customer-auth";
export const runtime = "nodejs";
export async function POST(request: Request) {
  try {
    const body = await request.json() as Record<string, unknown>;
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    if (!email || email.length > 254 || !password || password.length > 128)
      return NextResponse.json({ success: false, error: "Невалиден имейл или парола." }, { status: 400 });
    const customer = await prisma.customer.findUnique({ where: { email } });
    if (!customer || !(await verifyPassword(password, customer.passwordHash)))
      return NextResponse.json({ success: false, error: "Грешен имейл или парола." }, { status: 401 });
    if (!customer.emailVerifiedAt)
      return NextResponse.json({ success: false, error: "Потвърди имейла си преди вход. Ако не си получил писмо, можеш да поискаш ново." , needsVerification: true }, { status: 403 });
    const response = NextResponse.json({ success: true, customer: { id: customer.id, name: customer.name, email: customer.email } });
    setCustomerCookie(response, customer.id);
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    console.error("CUSTOMER_LOGIN_ERROR", error);
    return NextResponse.json({ success: false, error: "Входът не беше успешен." }, { status: 500 });
  }
}
