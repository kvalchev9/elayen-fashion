import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCustomerId } from "@/lib/customer-auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const customerId = await getCustomerId();
  if (!customerId) return NextResponse.json({ success: false, error: "Моля, влез в профила си." }, { status: 401 });
  const orders = await prisma.order.findMany({
    where: { customerId },
    orderBy: { createdAt: "desc" },
    select: { id: true, total: true, status: true, createdAt: true, products: true, courier: true, deliveryType: true, city: true },
  });
  return NextResponse.json({ success: true, orders }, { headers: { "Cache-Control": "no-store" } });
}
