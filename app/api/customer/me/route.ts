import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCustomerId } from "@/lib/customer-auth";
export const dynamic = "force-dynamic";
export async function GET() {
  const customerId = await getCustomerId();
  if (!customerId) return NextResponse.json({ customer: null }, { headers: { "Cache-Control": "no-store" } });
  const customer = await prisma.customer.findUnique({ where: { id: customerId }, select: { id: true, name: true, email: true, createdAt: true, emailVerifiedAt: true } });
  return NextResponse.json({ customer }, { headers: { "Cache-Control": "no-store" } });
}
