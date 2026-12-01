import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAdminRequest } from "@/lib/admin-session";

const VALID_STATUSES = new Set(["Нова", "Обработва се", "Изпратена", "Завършена", "Отказана"]);

export async function POST(request: Request) {
  if (!(await isAdminRequest(request))) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json() as Record<string, unknown>;
    const id = Number(body.id);
    const newStatus = typeof body.status === "string" ? body.status : "";

    if (!Number.isSafeInteger(id) || id <= 0 || !VALID_STATUSES.has(newStatus)) {
      return NextResponse.json({ success: false, error: "Невалидна поръчка или статус" }, { status: 400 });
    }

    const updatedOrder = await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({ where: { id } });
      if (!order) throw new Error("ORDER_NOT_FOUND");
      if (order.status === newStatus) return order;

      const changed = await tx.order.updateMany({
        where: { id, status: order.status },
        data: { status: newStatus },
      });
      if (changed.count !== 1) throw new Error("ORDER_CONFLICT");

      const lines = JSON.parse(order.products) as Array<{ id: number; quantity: number }>;
      const quantities = new Map<number, number>();
      for (const line of lines) {
        quantities.set(line.id, (quantities.get(line.id) ?? 0) + line.quantity);
      }

      for (const [productId, quantity] of quantities) {
        if (order.status === "Отказана" && newStatus !== "Отказана") {
          const reserved = await tx.product.updateMany({
            where: { id: productId, stock: { gte: quantity } },
            data: { stock: { decrement: quantity } },
          });
          if (reserved.count !== 1) throw new Error("INSUFFICIENT_STOCK");
        } else if (order.status !== "Отказана" && newStatus === "Отказана") {
          await tx.product.update({
            where: { id: productId },
            data: { stock: { increment: quantity } },
          });
        }
      }

      return tx.order.findUniqueOrThrow({ where: { id } });
    });

    return NextResponse.json({ success: true, order: updatedOrder });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message === "ORDER_NOT_FOUND") {
      return NextResponse.json({ success: false, error: "Поръчката не е намерена" }, { status: 404 });
    }
    if (message === "ORDER_CONFLICT") {
      return NextResponse.json({ success: false, error: "Поръчката е променена паралелно. Обнови страницата." }, { status: 409 });
    }
    if (message === "INSUFFICIENT_STOCK") {
      return NextResponse.json({ success: false, error: "Няма достатъчна наличност за възстановяване на поръчката" }, { status: 409 });
    }

    console.error("ORDER_STATUS_ERROR", error);
    return NextResponse.json({ success: false, error: "Грешка при промяна на статуса" }, { status: 500 });
  }
}
