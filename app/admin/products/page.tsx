import Link from "next/link";
import { prisma } from "@/lib/prisma";
import AdminNavigation from "@/components/AdminNavigation";
import AdminProductCatalog from "@/components/AdminProductCatalog";

export const dynamic = "force-dynamic";

export default async function ProductsPage() {
  const products = await prisma.product.findMany({ orderBy: { createdAt: "desc" } });

  return (
    <main className="admin-shell">
      <div className="admin-heading">
        <div>
          <p className="admin-eyebrow">ELAYEN · Каталог</p>
          <h1 className="admin-title">Продукти</h1>
          <p className="mt-2 text-sm text-[#777168]">Управлявай наличностите и представянето на колекцията.</p>
        </div>
        <Link href="/admin/products/new" className="button-primary">+ Добави продукт</Link>
      </div>

      <AdminNavigation />

      <div className="mb-5 text-xs font-semibold uppercase tracking-[.14em] text-[#8b8378]">{products.length} продукта в каталога</div>
      {products.length === 0 ? (
        <div className="admin-order-card text-center">
          <h2 className="font-semibold">Каталогът е празен</h2>
          <p className="mt-1 text-sm text-[#827c72]">Добави първия продукт, за да започнеш.</p>
        </div>
      ) : (
        <AdminProductCatalog products={products.map((product) => ({
          id: product.id,
          name: product.name,
          price: product.price,
          oldPrice: product.oldPrice,
          stock: product.stock,
          image: product.image,
          category: product.category,
          subcategory: product.subcategory,
          sizes: product.sizes,
          colors: product.colors,
          description: product.description,
        }))} />
      )}
    </main>
  );
}
