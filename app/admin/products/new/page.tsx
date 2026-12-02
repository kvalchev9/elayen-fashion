"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

const SUBCATEGORIES: Record<string, string[]> = {
  "Дамски": ["Рокли", "Дънки", "Панталони", "Поли", "Блузи и ризи", "Топове и бодита", "Пуловери и жилетки", "Сака", "Якета и палта", "Комплекти", "Гащеризони", "Къси панталони"],
  "Мъжки": ["Тениски", "Ризи", "Дънки", "Панталони", "Суичъри и пуловери", "Якета", "Комплекти"],
  "Аксесоари": ["Чанти", "Шапки", "Колани", "Бижута", "Очила", "Други"],
};

export default function NewProductPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: "", price: "", oldPrice: "", stock: "0",
    category: "", subcategory: "", sizes: "", colors: "",
    description: "", image: "",
  });
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const subcategories = useMemo(() => SUBCATEGORIES[form.category] ?? [], [form.category]);

  function update(field: string, value: string) {
    setForm(current => ({
      ...current,
      [field]: value,
      ...(field === "category" ? { subcategory: "" } : {}),
    }));
  }

  async function uploadImage() {
    if (!file) return "";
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
    if (!form.category || !form.subcategory) {
      setError("Избери основна категория и подкатегория.");
      return;
    }
    try {
      const imageUrl = await uploadImage();
      const res = await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          price: Number(form.price),
          oldPrice: form.oldPrice ? Number(form.oldPrice) : null,
          stock: Number(form.stock),
          image: imageUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Продуктът не беше записан.");
      router.push("/admin/products");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Възникна грешка.");
    }
  }

  const fieldClass = "w-full rounded border border-neutral-300 bg-white p-3 text-black";
  return (
    <main className="mx-auto max-w-xl px-8 py-16">
      <h1 className="mb-8 text-4xl font-bold">Добави продукт</h1>
      <form onSubmit={handleSubmit} className="space-y-4">
        <input required placeholder="Име" className={fieldClass} value={form.name} onChange={e => update("name", e.target.value)} />
        <input required placeholder="Цена (€)" type="number" min="0" step="0.01" className={fieldClass} value={form.price} onChange={e => update("price", e.target.value)} />
        <input placeholder="Стара цена (€)" type="number" min="0" step="0.01" className={fieldClass} value={form.oldPrice} onChange={e => update("oldPrice", e.target.value)} />
        <input placeholder="Наличност" type="number" min="0" className={fieldClass} value={form.stock} onChange={e => update("stock", e.target.value)} />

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
            <option value="">{form.category ? "Избери подкатегория" : "Първо избери основна категория"}</option>
            {subcategories.map(item => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>

        <input placeholder="Размери (пример: S,M,L,XL)" className={fieldClass} value={form.sizes} onChange={e => update("sizes", e.target.value)} />
        <input placeholder="Цветове (пример: Черен,Бял,Сив)" className={fieldClass} value={form.colors} onChange={e => update("colors", e.target.value)} />
        <input required type="file" accept="image/*" className="w-full rounded border p-3" onChange={e => setFile(e.target.files?.[0] ?? null)} />
        <textarea placeholder="Описание" className={fieldClass} value={form.description} onChange={e => update("description", e.target.value)} />
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <button className="w-full rounded bg-black p-3 text-white">Запази продукт</button>
      </form>
    </main>
  );
}
