import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAdminRequest } from "@/lib/admin-session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function DELETE(request: Request, { params }: Context) {
  if (!await isAdminRequest(request)) {
    return NextResponse.json({ success: false, error: "Нямате права за тази операция." }, { status: 403 });
  }

  const id = Number((await params).id);
  if (!Number.isSafeInteger(id) || id <= 0) {
    return NextResponse.json({ success: false, error: "Невалиден клиентски профил." }, { status: 400 });
  }

  try {
    await prisma.customer.delete({ where: { id } });
    return NextResponse.json({ success: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2025") {
      return NextResponse.json({ success: false, error: "Този клиентски профил вече не съществува." }, { status: 404 });
    }
    console.error("ADMIN_CUSTOMER_DELETE_ERROR", error);
    return NextResponse.json({ success: false, error: "Не успяхме да изтрием клиентския профил." }, { status: 500 });
  }
}
