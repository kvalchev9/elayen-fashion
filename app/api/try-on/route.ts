import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const ALLOWED_CATEGORIES = new Set(["Дамски", "Мъжки", "Унисекс"]);

function hasAllowedImageSignature(bytes: Uint8Array) {
  const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const isPng = bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  const isWebp = bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50;
  return isJpeg || isPng || isWebp;
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  const requestOrigin = new URL(request.url).origin;
  if (!origin || origin !== requestOrigin) {
    return NextResponse.json({ error: "Невалидна заявка." }, { status: 403 });
  }

  const serviceUrl = process.env.TRYON_SERVICE_URL;
  const serviceToken = process.env.TRYON_SERVICE_TOKEN;

  if (!serviceUrl || !serviceToken) {
    return NextResponse.json({ error: "Виртуалната пробна все още се настройва. Опитай отново по-късно." }, { status: 503 });
  }

  try {
    const form = await request.formData();
    const person = form.get("person");
    const productId = Number(form.get("productId"));
    const consent = form.get("consent");

    if (!(person instanceof File) || !Number.isInteger(productId) || productId <= 0 || consent !== "true") {
      return NextResponse.json({ error: "Липсва снимка, продукт или съгласие за обработка." }, { status: 400 });
    }
    if (person.size < 1 || person.size > MAX_IMAGE_BYTES) {
      return NextResponse.json({ error: "Снимката трябва да е до 8 MB." }, { status: 413 });
    }

    const bytes = new Uint8Array(await person.arrayBuffer());
    if (!hasAllowedImageSignature(bytes)) {
      return NextResponse.json({ error: "Файлът не е валидно JPG, PNG или WebP изображение." }, { status: 415 });
    }

    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!product || !product.image || !ALLOWED_CATEGORIES.has(product.category)) {
      return NextResponse.json({ error: "Този продукт все още не поддържа виртуална проба." }, { status: 400 });
    }

    const upstream = new FormData();
    upstream.append("person", new Blob([bytes], { type: person.type }), person.name || "person-image");
    upstream.append("garment_image", product.image);
    upstream.append("product_id", String(product.id));
    upstream.append("category", product.category);

    const response = await fetch(new URL("/v1/try-on", serviceUrl), {
      method: "POST",
      headers: { Authorization: `Bearer ${serviceToken}` },
      body: upstream,
      signal: AbortSignal.timeout(55_000),
      cache: "no-store",
    });

    if (!response.ok) {
      console.error("Try-on service returned", response.status);
      return NextResponse.json({ error: response.status === 503 ? "AI сървърът в момента не е достъпен." : "Не успяхме да обработим снимката. Опитай отново." }, { status: response.status === 503 ? 503 : 502 });
    }

    const data = await response.json();
    if (typeof data.resultImage !== "string" || !data.resultImage.startsWith("data:image/")) {
      return NextResponse.json({ error: "AI услугата върна невалиден резултат." }, { status: 502 });
    }

    return NextResponse.json({ resultImage: data.resultImage }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Virtual try-on request failed", error);
    return NextResponse.json({ error: error instanceof Error && error.name === "TimeoutError" ? "Обработката отне твърде дълго. Опитай отново." : "Възникна техническа грешка. Опитай отново." }, { status: 500 });
  }
}
