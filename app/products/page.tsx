import { prisma } from "@/lib/prisma";
import SortSelect from "@/components/SortSelect";
import ProductGrid from "@/components/ProductGrid";
import ProductFilters from "@/components/ProductFilters";

type Props = {
  searchParams: Promise<{
    category?: string;
    sort?: string;
    min?: string;
    max?: string;
    sale?: string;
    q?: string;
  }>;
};

function normalizeSearch(value: string) {
  return value.normalize("NFC").toLocaleLowerCase("bg-BG").trim().replace(/\\s+/g, " ");
}

export default async function ProductsPage({ searchParams }: Props) {
  const { category, sort, min, max, sale, q } = await searchParams;
  const query = typeof q === "string" ? q.trim().slice(0, 100) : "";
  const normalizedQuery = normalizeSearch(query);

  const products = await prisma.product.findMany({
    orderBy: { createdAt: "desc" },
  });

  let filteredProducts = [...products];

  if (normalizedQuery) {
    filteredProducts = filteredProducts.filter((product) => {
      if (product.stock <= 0) return false;
      const searchableText = normalizeSearch(
        [product.name, product.description ?? "", product.category].join(" "),
      );
      return searchableText.includes(normalizedQuery);
    });
  }

  if (sale === "true") {
    filteredProducts = filteredProducts.filter(
      (product) => product.oldPrice && product.oldPrice > product.price,
    );
  }

  if (category) {
    filteredProducts = filteredProducts.filter((product) => product.category === category);
  }

  if (min) {
    const minPrice = Number(min);
    if (Number.isFinite(minPrice)) {
      filteredProducts = filteredProducts.filter((product) => product.price >= minPrice);
    }
  }

  if (max) {
    const maxPrice = Number(max);
    if (Number.isFinite(maxPrice)) {
      filteredProducts = filteredProducts.filter((product) => product.price <= maxPrice);
    }
  }

  switch (sort) {
    case "price-asc":
      filteredProducts.sort((a, b) => a.price - b.price);
      break;
    case "price-desc":
      filteredProducts.sort((a, b) => b.price - a.price);
      break;
    case "name":
      filteredProducts.sort((a, b) => a.name.localeCompare(b.name, "bg"));
      break;
    default:
      break;
  }

  return (
    <main className="mx-auto max-w-7xl px-8 py-16">
      <div className="mb-10 flex flex-wrap items-center justify-between gap-5">
        <div>
          <h1 className="text-4xl font-bold">
            {normalizedQuery
              ? `Резултати за „${query}“`
              : sale === "true"
                ? "Намаления"
                : category ?? "Всички продукти"}
          </h1>
          {normalizedQuery && (
            <p className="mt-2 text-sm text-[#777168]">
              {filteredProducts.length > 0
                ? `${filteredProducts.length} налични ${filteredProducts.length === 1 ? "продукт" : "продукта"}`
                : "Няма налични продукти по това търсене."}
            </p>
          )}
        </div>
        <SortSelect />
      </div>

      <div className="grid gap-10 lg:grid-cols-[260px_1fr]">
        <ProductFilters category={category} />
        <ProductGrid
          products={filteredProducts}
          emptyMessage={
            normalizedQuery
              ? "Не открихме налични продукти, които да отговарят на търсенето. Опитай с друга дума."
              : "Очаквайте скоро новите ни предложения."
          }
        />
      </div>
    </main>
  );
}
