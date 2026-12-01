import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAdminRequest } from "@/lib/admin-session";

export async function POST(request: Request) {
  if (!(await isAdminRequest(request))) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json() as Record<string, unknown>;
    const id = Number(body.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
      return NextResponse.json({ success: false, error: "Невалидна поръчка" }, { status: 400 });
    }

    await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({ where: { id } });
      if (!order) throw new Error("ORDER_NOT_FOUND");
      if (order.status === "Отказана") throw new Error("ALREADY_CANCELLED");

      const changed = await tx.order.updateMany({
        where: { id, status: order.status },
        data: { status: "Отказана" },
      });
      if (changed.count !== 1) throw new Error("ORDER_CONFLICT");

      const lines = JSON.parse(order.products) as Array<{ id: number; quantity: number }>;
      const quantities = new Map<number, number>();
      for (const line of lines) {
        quantities.set(line.id, (quantities.get(line.id) ?? 0) + line.quantity);
      }

      for (const [productId, quantity] of quantities) {
        await tx.product.update({
          where: { id: productId },
          data: { stock: { increment: quantity } },
        });
      }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message === "ORDER_NOT_FOUND") {
      return NextResponse.json({ success: false, error: "Поръчката не е намерена" }, { status: 404 });
    }
    if (message === "ALREADY_CANCELLED") {
      return NextResponse.json({ success: false, error: "Поръчката вече е отказана" }, { status: 409 });
    }
    if (message === "ORDER_CONFLICT") {
      return NextResponse.json({ success: false, error: "Поръчката е променена паралелно. Обнови страницата." }, { status: 409 });
    }

    console.error("ORDER_CANCEL_ERROR", error);
    return NextResponse.json({ success: false, error: "Грешка при отказване на поръчката" }, { status: 500 });
  }
}
