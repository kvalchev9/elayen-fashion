import Link from "next/link";
import ProductCard from "./ProductCard";

type Product = {
  id: number;
  name: string;
  price: number;
  oldPrice: number | null;
  image: string;
  category: string;
  description: string | null;
  stock: number;
  createdAt: Date;
};

type ProductGridProps = {
  products: Product[];
  emptyMessage?: string;
};

export default function ProductGrid({
  products,
  emptyMessage = "Очаквайте скоро новите ни предложения.",
}: ProductGridProps) {
  if (products.length === 0) {
    return (
      <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-[#e5e0d7] bg-[#f7f5f0] px-8 py-12 text-center">
        <span className="mb-4 text-xs font-semibold uppercase tracking-[0.28em] text-[#9a8970]">
          ELAYEN · НОВА СЕЛЕКЦИЯ
        </span>
        <h2 className="mb-3 text-2xl font-semibold text-[#24221f]">
          Нещо красиво предстои
        </h2>
        <p className="max-w-md text-base leading-7 text-[#716d66]">
          {emptyMessage}
        </p>
        <Link
          href="/products"
          className="mt-7 inline-flex items-center justify-center rounded-lg bg-black px-6 py-3 font-medium !text-white shadow-sm transition-colors hover:bg-gray-800 hover:!text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
        >
          Разгледай продуктите
        </Link>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-8 md:grid-cols-2 xl:grid-cols-3">
      {products.map((product) => (
        <ProductCard
          key={product.id}
          id={product.id}
          title={product.name}
          price={product.price}
          oldPrice={product.oldPrice}
          image={product.image}
          stock={product.stock}
        />
      ))}
    </div>
  );
}