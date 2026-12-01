import { prisma } from "@/lib/prisma";
import EditProductForm from "@/components/EditProductForm";
import AdminNavigation from "@/components/AdminNavigation";
import { notFound } from "next/navigation";

type Props = { params: Promise<{ id: string }> };

export default async function EditProductPage({ params }: Props) {
  const { id } = await params;
  const product = await prisma.product.findUnique({ where: { id: Number(id) } });
  if (!product) notFound();
  let images: string[] = [product.image];
  try {
    const parsed: unknown = JSON.parse(product.images || "[]");
    if (Array.isArray(parsed)) images = parsed.filter((item): item is string => typeof item === "string" && item.length > 0);
  } catch { images = [product.image]; }
  if (!images.length && product.image) images = [product.image];

  return (
    <main className="admin-shell">
      <div className="admin-heading">
        <div>
          <p className="admin-eyebrow">ELAYEN · Каталог</p>
          <h1 className="admin-title">Редактирай артикул</h1>
          <p className="mt-2 text-sm text-[#777168]">Промени данните, цената, наличността или снимката.</p>
        </div>
      </div>
      <AdminNavigation />
      <div className="admin-form-card">
        <EditProductForm product={{
          id: product.id,
          name: product.name,
          price: product.price,
          oldPrice: product.oldPrice ?? null,
          stock: product.stock,
          category: product.category,
          image: product.image,
          images,
          sizes: product.sizes,
          colors: product.colors,
          description: product.description,
        }} />
      </div>
    </main>
  );
}