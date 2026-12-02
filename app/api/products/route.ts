import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const SUBCATEGORIES: Record<string, string[]> = {
  "Дамски": ["Рокли", "Дънки", "Панталони", "Поли", "Блузи и ризи", "Топове и бодита", "Пуловери и жилетки", "Сака", "Якета и палта", "Комплекти", "Гащеризони", "Къси панталони"],
  "Мъжки": ["Тениски", "Ризи", "Дънки", "Панталони", "Суичъри и пуловери", "Якета", "Комплекти"],
  "Аксесоари": ["Чанти", "Шапки", "Колани", "Бижута", "Очила", "Други"],
};

export async function POST(request: Request) {
  const body = await request.json();
  if (!SUBCATEGORIES[body.category]?.includes(body.subcategory)) {
    return NextResponse.json({ success: false, error: "Невалидна категория или подкатегория." }, { status: 400 });
  }
  if (!body.name?.trim() || !Number.isFinite(Number(body.price)) || Number(body.price) < 0) {
    return NextResponse.json({ success: false, error: "Попълни име и валидна цена." }, { status: 400 });
  }

  const product = await prisma.product.create({
    data: {
      name: body.name.trim(),
      price: Number(body.price),
      oldPrice: body.oldPrice ? Number(body.oldPrice) : null,
      stock: Math.max(0, Number(body.stock) || 0),
      category: body.category,
      subcategory: body.subcategory,
      sizes: body.sizes || "",
      colors: body.colors || "",
      image: body.image || "",
      description: body.description || "",
    },
  });

  return NextResponse.json({ success: true, product });
}

export async function GET() {
  const products = await prisma.product.findMany({ orderBy: { createdAt: "desc" } });
  return NextResponse.json(products);
}
