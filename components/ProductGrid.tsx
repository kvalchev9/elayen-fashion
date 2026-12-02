import Link from "next/link";
import ProductCard from "./ProductCard";

type Product = {
  id: number;
  name: string;
  price: number;
  oldPrice: number | null;
  image: string;
  secondaryImage?: string | null;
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
      <div className="flex min-h-64 flex-col items-center justify-center rounded-xl border border-[#e5e0d7] bg-[#fffefa] px-8 py-12 text-center">
        <span className="mb-4 text-xs font-semibold uppercase tracking-[.28em] text-[#9a8970]">
          ELAYEN · НОВА СЕЛЕКЦИЯ
        </span>
        <h2 className="mb-3 font-serif text-2xl font-normal text-[#24221f]">
          Нещо красиво предстои
        </h2>
        <p className="max-w-md text-sm leading-7 text-[#716d66]">
          {emptyMessage}
        </p>
        <Link
          href="/products"
          className="mt-7 inline-flex items-center justify-center bg-[#282620] px-6 py-3 text-xs font-semibold uppercase tracking-[.12em] text-white transition-colors hover:bg-[#806b56]"
        >
          Разгледай продуктите
        </Link>
      </div>
    );
  }

  return (
    <div className="product-grid">
      {products.map((product) => (
        <ProductCard
          key={product.id}
          id={product.id}
          title={product.name}
          price={product.price}
          oldPrice={product.oldPrice}
          image={product.image}
          secondaryImage={product.secondaryImage}
          stock={product.stock}
        />
      ))}
    </div>
  );
}
