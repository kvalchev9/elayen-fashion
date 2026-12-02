import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAdminRequest } from "@/lib/admin-session";

export async function GET(request: Request) {
  if (!(await isAdminRequest(request))) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const count = await prisma.order.count({ where: { viewedAt: null } });
  return NextResponse.json({ success: true, count });
}

export async function POST(request: Request) {
  if (!(await isAdminRequest(request))) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  await prisma.order.updateMany({
    where: { viewedAt: null },
    data: { viewedAt: new Date() },
  });

  return NextResponse.json({ success: true });
}
