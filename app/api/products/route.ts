import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAdminRequest } from "@/lib/admin-session";

const SUBCATEGORIES: Record<string, string[]> = {
  "Дамски": ["Рокли", "Дънки", "Панталони", "Поли", "Блузи и ризи", "Топове и бодита", "Пуловери и жилетки", "Сака", "Якета и палта", "Комплекти", "Гащеризони", "Къси панталони"],
  "Мъжки": ["Тениски", "Ризи", "Дънки", "Панталони", "Суичъри и пуловери", "Якета", "Комплекти"],
  "Аксесоари": ["Чанти", "Шапки", "Колани", "Бижута", "Очила", "Други"],
};


type ProductInput = {
  name: string;
  price: number;
  oldPrice: number | null;
  stock: number;
  category: string;
  subcategory: string;
  sizes: string;
  colors: string;
  image: string;
  images: string[];
  description: string;
};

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

function parseProductInput(value: unknown): ProductInput | null {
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

export async function POST(request: Request) {
  if (!(await isAdminRequest(request))) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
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
    const product = await prisma.product.create({
      data: {
        name: data.name,
        price: data.price,
        oldPrice: data.oldPrice,
        stock: data.stock,
        category: data.category,
        subcategory: data.subcategory,
        sizes: data.sizes,
        colors: data.colors,
        description: data.description,
        image: data.image,
        images: { create: data.images.map((url, sortOrder) => ({ url, sortOrder })) },
      },
      include: { images: { orderBy: { sortOrder: "asc" } } },
    });
    return NextResponse.json({ success: true, product }, { status: 201 });
  } catch (error) {
    console.error("PRODUCT_CREATE_ERROR", error);
    return NextResponse.json({ success: false, error: "Неуспешно запазване на продукта" }, { status: 500 });
  }
}

export async function GET() {
  const products = await prisma.product.findMany({
    orderBy: { createdAt: "desc" },
    include: { images: { orderBy: { sortOrder: "asc" } } },
  });
  return NextResponse.json(products);
}
