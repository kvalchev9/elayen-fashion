import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAdminRequest } from "@/lib/admin-session";

type ProductInput = {
  name: string;
  price: number;
  oldPrice: number | null;
  stock: number;
  category: string;
  sizes: string;
  colors: string;
  image: string;
  images: string[];
  description: string;
};

function parseProductInput(value: unknown): ProductInput | null {
  if (typeof value !== "object" || value === null) return null;
  const body = value as Record<string, unknown>;

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const category = typeof body.category === "string" ? body.category.trim() : "";
  const image = typeof body.image === "string" ? body.image.trim() : "";
  const images = Array.isArray(body.images) ? body.images.filter((item): item is string => typeof item === "string").map((item) => item.trim()) : [image];
  const sizes = typeof body.sizes === "string" ? body.sizes.trim() : "";
  const colors = typeof body.colors === "string" ? body.colors.trim() : "";
  const description =
    typeof body.description === "string" ? body.description.trim() : "";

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
      const parsed = new URL(images.find((item) => !item.startsWith("/") && !item.startsWith("data:image/"))!);
      if (parsed.protocol !== "https:") return null;
    } catch {
      return null;
    }
  }

  return { name, price, oldPrice, stock, category, sizes, colors, image: images[0], images: JSON.stringify(images), description };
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
    return NextResponse.json({ success: false, error: "Провери полетата на продукта" }, { status: 400 });
  }

  try {
    const product = await prisma.product.create({ data });
    return NextResponse.json({ success: true, product }, { status: 201 });
  } catch (error) {
    console.error("PRODUCT_CREATE_ERROR", error);
    return NextResponse.json({ success: false, error: "Неуспешно запазване на продукта" }, { status: 500 });
  }
}

export async function GET() {
  const products = await prisma.product.findMany({
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(products);
}
