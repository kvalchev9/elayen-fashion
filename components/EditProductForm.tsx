"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const SUBCATEGORIES: Record<string, string[]> = {
  "Дамски": ["Рокли", "Дънки", "Панталони", "Поли", "Блузи и ризи", "Топове и бодита", "Пуловери и жилетки", "Сака", "Якета и палта", "Комплекти", "Гащеризони", "Къси панталони"],
  "Мъжки": ["Тениски", "Ризи", "Дънки", "Панталони", "Суичъри и пуловери", "Якета", "Комплекти"],
  "Аксесоари": ["Чанти", "Шапки", "Колани", "Бижута", "Очила", "Други"],
};

type Props = {
  product: {
    id: number; name: string; price: number; oldPrice: number | null;
    stock: number; category: string; subcategory: string; image: string;
    sizes: string; colors: string; description: string | null;
  };
};

export default function EditProductForm({ product }: Props) {
  const router = useRouter();
  const [form, setForm] = useState({
    name: product.name, price: String(product.price),
    oldPrice: product.oldPrice ? String(product.oldPrice) : "",
    stock: String(product.stock), category: product.category,
    subcategory: product.subcategory, sizes: product.sizes,
    colors: product.colors, image: product.image,
    description: product.description ?? "",
  });
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState("");

  function update(field: string, value: string) {
    setForm(current => ({
      ...current, [field]: value,
      ...(field === "category" ? { subcategory: "" } : {}),
    }));
  }

  async function uploadImage() {
    if (!file) return form.image;
    const data = new FormData();
    data.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body: data });
    const result = await res.json();
    if (!res.ok || !result.url) throw new Error(result.error || "Качването на снимката не успя.");
    return result.url;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!form.category || !form.subcategory || !SUBCATEGORIES[form.category]?.includes(form.subcategory)) {
      setError("Избери валидна основна категория и подкатегория.");
      return;
    }
    try {
      const imageUrl = await uploadImage();
      const res = await fetch(`/api/products/${product.id}`, {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form, price: Number(form.price),
          oldPrice: form.oldPrice ? Number(form.oldPrice) : null,
          stock: Number(form.stock), image: imageUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Промените не бяха записани.");
      router.push("/admin/products");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Възникна грешка.");
    }
  }

  const fieldClass = "w-full rounded border border-neutral-300 bg-white p-3 text-black";
  const subcategories = SUBCATEGORIES[form.category] ?? [];
  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <input required className={fieldClass} value={form.name} onChange={e => update("name", e.target.value)} placeholder="Име" />
      <input required className={fieldClass} type="number" min="0" step="0.01" value={form.price} onChange={e => update("price", e.target.value)} placeholder="Цена (€)" />
      <input className={fieldClass} type="number" min="0" step="0.01" value={form.oldPrice} onChange={e => update("oldPrice", e.target.value)} placeholder="Стара цена (€)" />
      <input className={fieldClass} type="number" min="0" value={form.stock} onChange={e => update("stock", e.target.value)} placeholder="Наличност" />

      <label className="block space-y-2 text-sm font-medium text-neutral-700">
        Основна категория
        <select required className={fieldClass} value={form.category} onChange={e => update("category", e.target.value)}>
          <option value="">Избери категория</option>
          {Object.keys(SUBCATEGORIES).map(category => <option key={category} value={category}>{category}</option>)}
        </select>
      </label>
      <label className="block space-y-2 text-sm font-medium text-neutral-700">
        Подкатегория
        <select required disabled={!form.category} className={fieldClass} value={form.subcategory} onChange={e => update("subcategory", e.target.value)}>
          <option value="">Избери подкатегория</option>
          {subcategories.map(item => <option key={item} value={item}>{item}</option>)}
        </select>
      </label>

      <input className={fieldClass} value={form.sizes} onChange={e => update("sizes", e.target.value)} placeholder="Размери (S,M,L,XL)" />
      <input className={fieldClass} value={form.colors} onChange={e => update("colors", e.target.value)} placeholder="Цветове (Черен,Бял)" />
      <div className="rounded border p-3">
        <p className="mb-2 text-sm text-neutral-700">Смени снимка:</p>
        <input type="file" accept="image/*" onChange={e => setFile(e.target.files?.[0] ?? null)} />
      </div>
      <textarea className={fieldClass} value={form.description} onChange={e => update("description", e.target.value)} placeholder="Описание" />
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <button className="w-full rounded bg-black p-3 text-white">Запази промените</button>
    </form>
  );
}
