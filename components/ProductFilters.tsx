import Link from "next/link";
import PriceFilter from "./PriceFilter";
import { PRODUCT_SUBCATEGORIES } from "@/lib/product-categories";

type ProductFiltersProps = { category?: string; subcategory?: string; availableCategories: Record<string, string[]> };

export default function ProductFilters({ category, subcategory, availableCategories }: ProductFiltersProps) {
  const linkClass = (value?: string) =>
    `block rounded-lg px-3 py-2 transition ${
      category === value || (!category && !value) ? "bg-white text-black font-semibold" : "hover:bg-[#eeeae3]"
    }`;
  const subcategoryLink = (value: string) =>
    `block rounded-lg px-3 py-2 pl-6 text-sm transition ${
      subcategory === value ? "bg-[#eeeae3] font-semibold text-[#282620]" : "text-[#716b61] hover:bg-[#f4f1eb]"
    }`;

  return (
    <aside className="rounded border border-[#e6e1d8] bg-[#fffefa] p-6">
      <h2 className="mb-6 font-serif text-2xl font-normal text-[#282620]">Филтри</h2>
      <div>
        <h3 className="mb-3 text-xs font-bold uppercase tracking-[.12em] text-[#827b71]">Категория</h3>
        <ul className="space-y-1">
          <li><Link href="/products" className={linkClass()}>Всички</Link></li>
          {(["Дамски", "Мъжки", "Аксесоари"] as const).map((value) => (
            <li key={value}>
              <Link href={`/products?category=${encodeURIComponent(value)}`} className={linkClass(value)}>{value}</Link>
              {category === value && value !== "Мъжки" && (
                <ul className="mt-1 space-y-1 border-l border-[#e6e1d8]">
                  {(availableCategories[value]?.length ? availableCategories[value] : PRODUCT_SUBCATEGORIES[value] ?? []).map((item) => (
                    <li key={item}><Link href={`/products?category=${encodeURIComponent(value)}&subcategory=${encodeURIComponent(item)}`} className={subcategoryLink(item)}>{item}</Link></li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      </div>
      <PriceFilter />
    </aside>
  );
}