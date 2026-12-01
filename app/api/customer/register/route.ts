import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, setCustomerCookie } from "@/lib/customer-auth";

export const runtime = "nodejs";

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
    const customer = await prisma.customer.create({
      data: { name, email, passwordHash: await hashPassword(password) },
      select: { id: true, name: true, email: true },
    });
    const response = NextResponse.json({ success: true, customer }, { status: 201 });
    setCustomerCookie(response, customer.id);
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      return NextResponse.json({ success: false, error: "Вече има регистрация с този имейл." }, { status: 409 });
    }
    console.error("CUSTOMER_REGISTER_ERROR", error);
    return NextResponse.json({ success: false, error: "Регистрацията не беше успешна." }, { status: 500 });
  }
}
