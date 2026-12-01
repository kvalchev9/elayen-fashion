import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAdminRequest } from "@/lib/admin-session";

type Context = { params: Promise<{ id: string }> };

function parseProductInput(value: unknown) {
  if (typeof value !== "object" || value === null) return null;
  const body = value as Record<string, unknown>;

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const category = typeof body.category === "string" ? body.category.trim() : "";
  const image = typeof body.image === "string" ? body.image.trim() : "";
  const images = Array.isArray(body.images) ? body.images.filter((item): item is string => typeof item === "string").map((item) => item.trim()) : [image];
  const sizes = typeof body.sizes === "string" ? body.sizes.trim() : "";
  const colors = typeof body.colors === "string" ? body.colors.trim() : "";
  const description = typeof body.description === "string" ? body.description.trim() : "";
  const price = Number(body.price);
  const oldPrice =
    body.oldPrice === null || body.oldPrice === undefined || body.oldPrice === ""
      ? null
      : Number(body.oldPrice);
  const stock = Number(body.stock);

  if (
    !name || name.length > 160 ||
    !category || category.length > 100 ||
    !image || image.length > 2_000 ||
    images.length < 1 || images.length > 12 || images.some((item) => !item || item.length > 2_000) ||
    !Number.isFinite(price) || price < 0 || price > 1_000_000 ||
    (oldPrice !== null && (!Number.isFinite(oldPrice) || oldPrice < 0 || oldPrice > 1_000_000)) ||
    !Number.isSafeInteger(stock) || stock < 0 || stock > 1_000_000 ||
    sizes.length > 500 || colors.length > 500 || description.length > 5_000
  ) {
    return null;
  }

  if (images.some((item) => !item.startsWith("/") && !item.startsWith("data:image/"))) {
    try {
      for (const item of images.filter((entry) => !entry.startsWith("/") && !entry.startsWith("data:image/"))) {
        if (new URL(item).protocol !== "https:") return null;
      }
    } catch {
      return null;
    }
  }

  return { name, price, oldPrice, stock, category, sizes, colors, image: images[0], images: JSON.stringify(images), description };
}

export async function DELETE(request: Request, context: Context) {
  if (!(await isAdminRequest(request))) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const { id: rawId } = await context.params;
  const id = Number(rawId);
  if (!Number.isSafeInteger(id) || id <= 0) {
    return NextResponse.json({ success: false, error: "Невалиден продукт" }, { status: 400 });
  }

  try {
    await prisma.product.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("PRODUCT_DELETE_ERROR", error);
    return NextResponse.json({ success: false, error: "Продуктът не може да бъде изтрит" }, { status: 404 });
  }
}

export async function PUT(request: Request, context: Context) {
  if (!(await isAdminRequest(request))) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const { id: rawId } = await context.params;
  const id = Number(rawId);
  if (!Number.isSafeInteger(id) || id <= 0) {
    return NextResponse.json({ success: false, error: "Невалиден продукт" }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ success: false, error: "Невалидни данни" }, { status: 400 });
  }

  const data = parseProductInput(body);
  if (!data) {
    return NextResponse.json({ success: false, error: "Провери полетата на продукта" }, { status: 400 });
  }

  try {
    const product = await prisma.product.update({ where: { id }, data });
    return NextResponse.json({ success: true, product });
  } catch (error) {
    console.error("PRODUCT_UPDATE_ERROR", error);
    return NextResponse.json({ success: false, error: "Продуктът не може да бъде обновен" }, { status: 404 });
  }
}
