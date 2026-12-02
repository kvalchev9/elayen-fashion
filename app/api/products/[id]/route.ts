import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAdminRequest } from "@/lib/admin-session";

const SUBCATEGORIES: Record<string, string[]> = {
  "Дамски": ["Рокли", "Дънки", "Панталони", "Поли", "Блузи и ризи", "Топове и бодита", "Пуловери и жилетки", "Сака", "Якета и палта", "Комплекти", "Гащеризони", "Къси панталони"],
  "Мъжки": ["Тениски", "Ризи", "Дънки", "Панталони", "Суичъри и пуловери", "Якета", "Комплекти"],
  "Аксесоари": ["Чанти", "Шапки", "Колани", "Бижута", "Очила", "Други"],
};


type Context = { params: Promise<{ id: string }> };

function validImageUrl(value: unknown): value is string {
  if (typeof value !== "string" || !value.trim() || value.length > 2_000) return false;
  const image = value.trim();
  if (image.startsWith("/")) return true;
  try {
    return new URL(image).protocol === "https:";
  } catch {
    return false;
  }
}

function parseProductInput(value: unknown) {
  if (typeof value !== "object" || value === null) return null;
  const body = value as Record<string, unknown>;
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const category = typeof body.category === "string" ? body.category.trim() : "";
  const subcategory = typeof body.subcategory === "string" ? body.subcategory.trim() : "";
  const sizes = typeof body.sizes === "string" ? body.sizes.trim() : "";
  const colors = typeof body.colors === "string" ? body.colors.trim() : "";
  const description = typeof body.description === "string" ? body.description.trim() : "";
  const price = Number(body.price);
  const oldPrice = body.oldPrice === null || body.oldPrice === undefined || body.oldPrice === "" ? null : Number(body.oldPrice);
  const stock = Number(body.stock);
  const rawImages = Array.isArray(body.images) ? body.images : [body.image];
  const images = rawImages.filter((item): item is string => typeof item === "string").map((item) => item.trim());

  if (
    !name || name.length > 160 || !category || category.length > 100 || !SUBCATEGORIES[category]?.includes(subcategory) ||
    images.length < 1 || images.length > 20 || images.some((item) => !validImageUrl(item)) ||
    !Number.isFinite(price) || price < 0 || price > 1_000_000 ||
    (oldPrice !== null && (!Number.isFinite(oldPrice) || oldPrice < 0 || oldPrice > 1_000_000)) ||
    !Number.isSafeInteger(stock) || stock < 0 || stock > 1_000_000 ||
    sizes.length > 500 || colors.length > 500 || description.length > 5_000
  ) return null;

  return { name, price, oldPrice, stock, category, subcategory, sizes, colors, image: images[0], images, description };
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
    return NextResponse.json({ success: false, error: "Провери полетата на продукта и добави поне една валидна снимка" }, { status: 400 });
  }

  try {
    const product = await prisma.$transaction(async (tx) => {
      await tx.product.update({
        where: { id },
        data: {
          name: data.name, price: data.price, oldPrice: data.oldPrice, stock: data.stock,
          category: data.category, subcategory: data.subcategory, sizes: data.sizes, colors: data.colors,
          description: data.description, image: data.image,
        },
      });
      await tx.productImage.deleteMany({ where: { productId: id } });
      await tx.productImage.createMany({
        data: data.images.map((url, sortOrder) => ({ productId: id, url, sortOrder })),
      });
      return tx.product.findUnique({
        where: { id },
        include: { images: { orderBy: { sortOrder: "asc" } } },
      });
    });
    return NextResponse.json({ success: true, product });
  } catch (error) {
    console.error("PRODUCT_UPDATE_ERROR", error);
    return NextResponse.json({ success: false, error: "Продуктът не може да бъде обновен" }, { status: 404 });
  }
}
