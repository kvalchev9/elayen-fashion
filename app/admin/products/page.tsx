import Image from "next/image";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import DeleteProductButton from "@/components/DeleteProductButton";
import AdminNavigation from "@/components/AdminNavigation";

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
        <div className="space-y-4">
          {products.map((product) => (
            <article key={product.id} className="admin-products-card">
              <div className="relative h-36 w-32 shrink-0 overflow-hidden bg-[#eeeae3]">
                {product.image && <Image src={product.image} alt={product.name} fill sizes="128px" className="object-cover" />}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-semibold">{product.name}</h2>
                    <p className="mt-1 text-sm">{product.category}</p>
                  </div>
                  <div className="text-right"><p className="text-lg font-semibold text-[#282620]">{product.price.toFixed(2)} €</p>{product.oldPrice !== null && <p className="text-sm text-[#999187] line-through">{product.oldPrice.toFixed(2)} €</p>}</div>
                </div>
                <div className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
                  <p>Наличност: <strong>{product.stock} бр.</strong> {product.stock === 0 ? <span className="ml-2 text-xs font-bold uppercase text-red-700">Изчерпан</span> : product.stock <= 5 ? <span className="ml-2 text-xs font-bold uppercase text-amber-700">Ниска наличност</span> : <span className="ml-2 text-xs font-bold uppercase text-emerald-700">В наличност</span>}</p>
                  <p>Размери: {product.sizes}</p>
                  <p>Цветове: {product.colors}</p>
                </div>
                {product.description && <p className="mt-3 line-clamp-2 text-sm leading-6">{product.description}</p>}
                <div className="mt-5 flex flex-wrap gap-3">
                  <Link href={`/admin/products/${product.id}/edit`} className="inline-flex min-h-10 items-center border border-[#d8d0c4] px-4 text-xs font-bold uppercase tracking-[.1em] hover:bg-[#f1ece4]">Редактирай</Link>
                  <DeleteProductButton id={product.id} />
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}