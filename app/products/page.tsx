import { prisma } from "@/lib/prisma";
import SortSelect from "@/components/SortSelect";
import ProductGrid from "@/components/ProductGrid";
import ProductFilters from "@/components/ProductFilters";

type Props = {
  searchParams: Promise<{
    category?: string;
    subcategory?: string;
    sort?: string;
    min?: string;
    max?: string;
    sale?: string;
    q?: string;
  }>;
};

function normalizeSearch(value: string) {
  return value.normalize("NFC").toLocaleLowerCase("bg-BG").trim().replace(/\s+/g, " ");
}

export default async function ProductsPage({ searchParams }: Props) {
  const { category, subcategory, sort, min, max, sale, q } = await searchParams;
  const query = typeof q === "string" ? q.trim().slice(0, 100) : "";
  const normalizedQuery = normalizeSearch(query);

  const products = await prisma.product.findMany({
    include: { images: { orderBy: { sortOrder: "asc" } } },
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

  if (subcategory) {
    filteredProducts = filteredProducts.filter((product) => product.subcategory === subcategory);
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

  const availableCategories = Object.fromEntries(
    Object.entries(products.reduce<Record<string, string[]>>((groups, product) => {
      if (!groups[product.category]) groups[product.category] = [];
      if (product.subcategory && !groups[product.category].includes(product.subcategory)) groups[product.category].push(product.subcategory);
      return groups;
    }, {})).map(([key, values]) => [key, values.sort((a, b) => a.localeCompare(b, "bg"))]),
  );

  const pageTitle = normalizedQuery
    ? `Резултати за „${query}“`
    : sale === "true"
      ? "Намаления"
      : category ?? "Всички продукти";

  return (
    <main className="products-page mx-auto max-w-7xl px-6 py-12 md:px-8 md:py-16">
      <div className="products-page-heading">
        <div>
          <p className="products-eyebrow">ELAYEN · ОТКРИЙ СВОЯ СТИЛ</p>
          <h1 className="products-page-title">{pageTitle}</h1>
          <p className="products-result-count">
            {filteredProducts.length} {filteredProducts.length === 1 ? "продукт" : "продукта"}
            {normalizedQuery ? " в резултатите" : " в селекцията"}
          </p>
        </div>
        <SortSelect />
      </div>

      <div className="products-layout">
        <ProductFilters category={category} subcategory={subcategory} availableCategories={availableCategories} />
        <ProductGrid
          products={filteredProducts.map((product) => ({
            ...product,
            secondaryImage: product.images[1]?.url ?? null,
          }))}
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
