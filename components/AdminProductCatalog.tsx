"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import DeleteProductButton from "@/components/DeleteProductButton";
import { PRODUCT_SUBCATEGORIES } from "@/lib/product-categories";

type Product = {
  id: number;
  name: string;
  price: number;
  oldPrice: number | null;
  stock: number;
  image: string;
  category: string;
  subcategory: string;
  sizes: string;
  colors: string;
  description: string | null;
};

type Props = { products: Product[] };

export default function AdminProductCatalog({ products }: Props) {
  const [category, setCategory] = useState("Всички");
  const [subcategory, setSubcategory] = useState("Всички");
  const [search, setSearch] = useState("");

  const categories = useMemo(() => {
    const known = Object.keys(PRODUCT_SUBCATEGORIES);
    const extra = [...new Set(products.map((p) => p.category).filter((value) => value && !known.includes(value)))];
    return ["Всички", ...known, ...extra];
  }, [products]);

  const subcategories = useMemo(() => {
    if (category === "Всички") {
      return [...new Set(products.map((p) => p.subcategory).filter(Boolean))].sort((a, b) => a.localeCompare(b, "bg"));
    }
    const known = PRODUCT_SUBCATEGORIES[category] ?? [];
    const extra = [...new Set(products.filter((p) => p.category === category).map((p) => p.subcategory).filter((value) => value && !known.includes(value)))];
    return [...known, ...extra];
  }, [category, products]);

  const counts = useMemo(() => {
    const result: Record<string, number> = {};
    for (const product of products) {
      result[product.subcategory || "Без подкатегория"] = (result[product.subcategory || "Без подкатегория"] ?? 0) + 1;
    }
    return result;
  }, [products]);

  const filtered = useMemo(() => {
    const term = search.trim().toLocaleLowerCase("bg");
    return products.filter((product) => {
      const matchesCategory = category === "Всички" || product.category === category;
      const matchesSubcategory = subcategory === "Всички" || product.subcategory === subcategory;
      const matchesSearch = !term || product.name.toLocaleLowerCase("bg").includes(term);
      return matchesCategory && matchesSubcategory && matchesSearch;
    });
  }, [products, category, subcategory, search]);

  function chooseCategory(value: string) {
    setCategory(value);
    setSubcategory("Всички");
  }

  return (
    <>
      <section className="mb-6 space-y-4">
        <div className="flex flex-wrap gap-2" aria-label="Основна категория">
          {categories.map((item) => {
            const count = item === "Всички" ? products.length : products.filter((p) => p.category === item).length;
            return (
              <button key={item} type="button" onClick={() => chooseCategory(item)}
                className={`min-h-10 border px-4 py-2 text-xs font-bold uppercase tracking-[.08em] transition ${category === item ? "border-[#282620] bg-[#282620] text-white" : "border-[#ddd7cd] bg-white text-[#615b52] hover:bg-[#f1ece4]"}`}>
                {item} <span className={category === item ? "ml-1 text-white/70" : "ml-1 text-[#9a9185]"}>{count}</span>
              </button>
            );
          })}
        </div>

        {subcategories.length > 0 && (
          <div className="flex flex-wrap gap-2" aria-label="Подкатегория">
            <button type="button" onClick={() => setSubcategory("Всички")}
              className={`rounded-full border px-3 py-1.5 text-xs transition ${subcategory === "Всички" ? "border-[#b69b70] bg-[#eee7da] font-semibold text-[#4c4030]" : "border-[#e5e0d7] bg-transparent text-[#777168] hover:bg-white"}`}>
              Всички подкатегории
            </button>
            {subcategories.map((item) => {
              const count = products.filter((p) => (category === "Всички" || p.category === category) && p.subcategory === item).length;
              return (
                <button key={item} type="button" onClick={() => setSubcategory(item)}
                  className={`rounded-full border px-3 py-1.5 text-xs transition ${subcategory === item ? "border-[#b69b70] bg-[#eee7da] font-semibold text-[#4c4030]" : "border-[#e5e0d7] bg-transparent text-[#777168] hover:bg-white"}`}>
                  {item} <span className="ml-1 opacity-60">{count}</span>
                </button>
              );
            })}
          </div>
        )}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <label className="block w-full sm:max-w-md">
            <span className="sr-only">Търси продукт</span>
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Търси продукт по име..."
              className="min-h-11 w-full border border-[#ddd7cd] bg-white px-4 text-sm outline-none transition placeholder:text-[#aaa297] focus:border-[#9b8665]" />
          </label>
          <p className="text-xs font-semibold uppercase tracking-[.12em] text-[#8b8378]">Показани {filtered.length} от {products.length} продукта</p>
        </div>
      </section>

      {filtered.length === 0 ? (
        <div className="admin-order-card py-12 text-center">
          <h2 className="font-semibold">Няма намерени продукти</h2>
          <p className="mt-1 text-sm text-[#827c72]">Промени категорията или търсенето.</p>
          <button type="button" onClick={() => { chooseCategory("Всички"); setSearch(""); }} className="mt-4 text-xs font-bold uppercase tracking-wider underline">Изчисти филтрите</button>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((product) => (
            <article key={product.id} className="admin-products-card">
              <div className="relative h-36 w-32 shrink-0 overflow-hidden bg-[#eeeae3]">
                {product.image && <Image src={product.image} alt={product.name} fill sizes="128px" className="object-cover" />}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-semibold">{product.name}</h2>
                    <p className="mt-1 text-sm">{product.category}{product.subcategory ? ` · ${product.subcategory}` : ""}</p>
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
    </>
  );
}
