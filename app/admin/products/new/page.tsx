"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function NewProductPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: "", price: "", oldPrice: "", stock: "0", category: "",
    sizes: "", colors: "", description: "",
  });
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function update(field: string, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function uploadImage(): Promise<string> {
    if (!file) throw new Error("Добави снимка на продукта.");

    const data = new FormData();
    data.append("file", file);

    const response = await fetch("/api/upload", { method: "POST", body: data });
    const result = await response.json();

    if (!response.ok || !result.success || typeof result.url !== "string") {
      throw new Error(result.error || "Снимката не беше качена.");
    }
    return result.url;
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setSaving(true);

    try {
      const imageUrl = await uploadImage();
      const response = await fetch("/api/products", {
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
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || "Продуктът не беше записан.");
      }

      router.push("/admin/products");
      router.refresh();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Възникна неочаквана грешка.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="mx-auto max-w-xl px-8 py-16">
      <h1 className="mb-8 text-4xl font-bold">Добави продукт</h1>
      <form onSubmit={handleSubmit} className="space-y-4">
        <input required placeholder="Име" className="w-full rounded border p-3 text-black"
          value={form.name} onChange={(e) => update("name", e.target.value)} />
        <input required placeholder="Цена (€)" type="number" min="0" step="0.01"
          className="w-full rounded border p-3 text-black" value={form.price}
          onChange={(e) => update("price", e.target.value)} />
        <input placeholder="Стара цена (€)" type="number" min="0" step="0.01"
          className="w-full rounded border p-3 text-black" value={form.oldPrice}
          onChange={(e) => update("oldPrice", e.target.value)} />
        <input required placeholder="Наличност" type="number" min="0" step="1"
          className="w-full rounded border p-3 text-black" value={form.stock}
          onChange={(e) => update("stock", e.target.value)} />
        <input required placeholder="Категория" className="w-full rounded border p-3 text-black"
          value={form.category} onChange={(e) => update("category", e.target.value)} />
        <input placeholder="Размери (пример: S,M,L,XL)" className="w-full rounded border p-3 text-black"
          value={form.sizes} onChange={(e) => update("sizes", e.target.value)} />
        <input placeholder="Цветове (пример: Черен,Бял,Сив)" className="w-full rounded border p-3 text-black"
          value={form.colors} onChange={(e) => update("colors", e.target.value)} />
        <input required type="file" accept="image/jpeg,image/png,image/webp"
          className="w-full rounded border p-3 text-white"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        <p className="text-sm text-gray-500">JPG, PNG или WebP, до 5 MB.</p>
        <textarea placeholder="Описание" className="w-full rounded border p-3 text-black"
          value={form.description} onChange={(e) => update("description", e.target.value)} />
        {error && <p role="alert" className="rounded border border-red-500 p-3 text-red-600">{error}</p>}
        <button disabled={saving} className="w-full rounded bg-black p-3 text-white disabled:opacity-50">
          {saving ? "Запазване..." : "Запази продукт"}
        </button>
      </form>
    </main>
  );
}
