"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useWishlist } from "@/context/WishlistContext";
import { useCart } from "@/context/CartContext";

type CatalogProduct = {
  id: number;
  name: string;
  price: number;
  image: string;
  stock: number;
  sizes: string;
  colors: string;
};

type Selection = { size: string; color: string };

export default function WishlistPage() {
  const { wishlist, removeFromWishlist } = useWishlist();
  const { cart, addToCart } = useCart();
  const [catalog, setCatalog] = useState<CatalogProduct[]>([]);
  const [selected, setSelected] = useState<Record<number, Selection>>({});
  const [loading, setLoading] = useState(true);
  const [catalogError, setCatalogError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/products", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Не успяхме да заредим актуалните цени и наличности.");
        return response.json();
      })
      .then((products: CatalogProduct[]) => {
        if (active) setCatalog(Array.isArray(products) ? products : []);
      })
      .catch(() => {
        if (active) setCatalogError("Актуалните цени и наличности не могат да бъдат заредени. Обнови страницата и опитай отново.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const catalogById = useMemo(
    () => new Map(catalog.map((product) => [product.id, product])),
    [catalog],
  );

  const total = wishlist.reduce((sum, item) => {
    const current = catalogById.get(item.id);
    return sum + (current?.price ?? item.price);
  }, 0);

  const getOptions = (value: string) =>
    value.split(",").map((option) => option.trim()).filter(Boolean);

  function updateSelection(id: number, field: keyof Selection, value: string) {
    setSelected((current) => ({
      ...current,
      [id]: { size: current[id]?.size ?? "", color: current[id]?.color ?? "", [field]: value },
    }));
    setMessage("");
  }

  const unavailable = wishlist.filter((item) => {
    const product = catalogById.get(item.id);
    return !product || product.stock <= 0;
  });
  const missingVariants = wishlist.filter((item) => {
    const product = catalogById.get(item.id);
    if (!product || product.stock <= 0) return false;
    const sizes = getOptions(product.sizes ?? "");
    const colors = getOptions(product.colors ?? "");
    return (sizes.length > 0 && !selected[item.id]?.size) ||
      (colors.length > 0 && !selected[item.id]?.color);
  });

  function addAllToCart() {
    setMessage("");
    if (loading || catalogError) return;
    if (unavailable.length > 0) {
      setMessage("Премахни изчерпаните продукти от „Любими“, преди да добавиш всички в количката.");
      return;
    }
    if (missingVariants.length > 0) {
      setMessage("Избери размер и цвят за всеки продукт, за който се изискват.");
      return;
    }

    const additions = wishlist.map((item) => {
      const product = catalogById.get(item.id)!;
      const selection = selected[item.id] ?? { size: "", color: "" };
      const existing = cart.find((line) =>
        line.id === product.id &&
        line.size === selection.size &&
        line.color === selection.color
      );
      return { product, selection, existing };
    });

    const exceedsStock = additions.some(({ product }) => {
      const alreadyInCart = cart
        .filter((line) => line.id === product.id)
        .reduce((sum, line) => sum + line.quantity, 0);
      return alreadyInCart + 1 > product.stock;
    });
    if (exceedsStock) {
      setMessage("За някой от продуктите няма достатъчна наличност за добавяне. Провери количката.");
      return;
    }

    additions.forEach(({ product, selection }) => {
      addToCart({
        id: product.id,
        name: product.name,
        price: product.price,
        image: product.image,
        stock: product.stock,
        size: selection.size,
        color: selection.color,
      });
    });
    setMessage("Всички любими продукти са добавени в количката.");
  }

  return (
    <main className="mx-auto max-w-6xl px-6 py-12 md:px-8 md:py-16">
      <div className="mb-9 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[.2em] text-[#9b8064]">ELAYEN · ТВОЯТ ИЗБОР</p>
          <h1 className="text-3xl font-bold md:text-4xl">Любими продукти</h1>
          <p className="mt-2 text-sm text-[#777168]">{wishlist.length} {wishlist.length === 1 ? "избран продукт" : "избрани продукта"}</p>
        </div>
        {wishlist.length > 0 && (
          <Link href="/products" className="text-sm font-semibold underline underline-offset-4">Продължи да разглеждаш</Link>
        )}
      </div>

      {wishlist.length === 0 ? (
        <div className="rounded-2xl border border-[#ded9cf] bg-white/50 px-6 py-16 text-center">
          <h2 className="text-xl font-semibold">Все още нямаш любими продукти</h2>
          <p className="mt-2 text-sm text-[#777168]">Натисни сърцето на продуктите, които харесваш, за да ги запазиш тук.</p>
          <Link href="/products" className="mt-7 inline-flex rounded-lg bg-[#242321] px-6 py-3 text-sm font-semibold text-white transition hover:bg-black">Разгледай продуктите</Link>
        </div>
      ) : (
        <div className="grid items-start gap-8 lg:grid-cols-[1fr_320px]">
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {wishlist.map((item) => {
              const product = catalogById.get(item.id);
              const sizes = getOptions(product?.sizes ?? "");
              const colors = getOptions(product?.colors ?? "");
              const selection = selected[item.id] ?? { size: "", color: "" };
              const outOfStock = !loading && (!product || product.stock <= 0);
              return (
                <article key={item.id} className="overflow-hidden rounded-xl border border-[#d8d3c9] bg-white/40 p-4">
                  <Link href={"/products/" + item.id} className="relative block aspect-[4/5] overflow-hidden rounded-lg bg-[#eeeae3]">
                    <Image src={product?.image || item.image} alt={product?.name || item.name} fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 280px" className="object-cover transition duration-500 hover:scale-[1.02]" />
                  </Link>
                  <div className="mt-4 flex items-start justify-between gap-3">
                    <div>
                      <Link href={"/products/" + item.id} className="font-semibold hover:underline">{product?.name || item.name}</Link>
                      <p className="mt-1 text-sm">{(product?.price ?? item.price).toFixed(2)} €</p>
                    </div>
                    <button type="button" onClick={() => removeFromWishlist(item.id)} className="text-xs font-medium text-[#8a2929] underline underline-offset-4">Премахни</button>
                  </div>
                  {loading ? (
                    <p className="mt-4 text-xs text-[#777168]">Проверка на наличност...</p>
                  ) : outOfStock ? (
                    <p className="mt-4 text-sm font-medium text-red-700">В момента няма наличност</p>
                  ) : (
                    <div className="mt-4 space-y-3">
                      {sizes.length > 0 && (
                        <label className="block text-xs font-medium text-[#5e5951]">
                          Размер
                          <select value={selection.size} onChange={(event) => updateSelection(item.id, "size", event.target.value)} className="mt-1.5 w-full rounded-md border border-[#d8d3c9] bg-white px-3 py-2 text-sm text-[#242321]">
                            <option value="">Избери размер</option>
                            {sizes.map((size) => <option key={size} value={size}>{size}</option>)}
                          </select>
                        </label>
                      )}
                      {colors.length > 0 && (
                        <label className="block text-xs font-medium text-[#5e5951]">
                          Цвят
                          <select value={selection.color} onChange={(event) => updateSelection(item.id, "color", event.target.value)} className="mt-1.5 w-full rounded-md border border-[#d8d3c9] bg-white px-3 py-2 text-sm text-[#242321]">
                            <option value="">Избери цвят</option>
                            {colors.map((color) => <option key={color} value={color}>{color}</option>)}
                          </select>
                        </label>
                      )}
                      <p className="text-xs text-[#777168]">Наличност: {product?.stock ?? 0} бр.</p>
                    </div>
                  )}
                </article>
              );
            })}
          </div>

          <aside className="rounded-xl border border-[#d8d3c9] bg-white/60 p-6 lg:sticky lg:top-28">
            <h2 className="text-xl font-semibold">Обобщение</h2>
            <div className="mt-5 flex justify-between gap-4 text-sm text-[#625d55]">
              <span>Продукти ({wishlist.length})</span>
              <span>{total.toFixed(2)} €</span>
            </div>
            <div className="mt-4 border-t border-[#ded9cf] pt-4">
              <div className="flex items-center justify-between gap-4">
                <span className="font-semibold">Обща стойност</span>
                <span className="text-xl font-bold tabular-nums">{total.toFixed(2)} €</span>
              </div>
              <p className="mt-2 text-xs leading-5 text-[#777168]">Сумата е ориентировъчна за избраните продукти. Доставката се изчислява при оформяне на поръчката.</p>
            </div>
            {catalogError && <p role="alert" className="mt-4 text-sm text-red-700">{catalogError}</p>}
            {message && <p role="status" className="mt-4 rounded-lg bg-[#f2eee7] p-3 text-sm text-[#51483d]">{message}</p>}
            <button type="button" onClick={addAllToCart} disabled={loading || Boolean(catalogError) || wishlist.length === 0} className="mt-6 w-full rounded-lg bg-[#242321] px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-black disabled:cursor-not-allowed disabled:opacity-50">
              {loading ? "Зареждане..." : "Добави всички в количката"}
            </button>
            <Link href="/cart" className="mt-3 flex w-full items-center justify-center rounded-lg border border-[#242321] px-5 py-3 text-sm font-semibold text-[#242321] transition hover:bg-[#f2eee7]">Към количката</Link>
            {unavailable.length > 0 && !loading && <p className="mt-4 text-xs leading-5 text-red-700">{unavailable.length} продукт(а) са изчерпани или вече не се предлагат.</p>}
            {missingVariants.length > 0 && !loading && <p className="mt-2 text-xs leading-5 text-[#777168]">Избери необходимите размери и цветове, за да продължиш.</p>}
          </aside>
        </div>
      )}
    </main>
  );
}
