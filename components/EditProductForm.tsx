"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";

type Props = {
  product: {
    id: number;
    name: string;
    price: number;
    oldPrice: number | null;
    stock: number;
    category: string;
    image: string;
    sizes: string;
    colors: string;
    description: string | null;
  };
};

export default function EditProductForm({ product }: Props) {
  const router = useRouter();
  const [form, setForm] = useState({
    name: product.name,
    price: String(product.price),
    oldPrice: product.oldPrice === null ? "" : String(product.oldPrice),
    stock: String(product.stock),
    category: product.category,
    sizes: product.sizes,
    colors: product.colors,
    image: product.image,
    description: product.description ?? "",
  });
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  useEffect(() => {
    if (!file) { setPreviewUrl(""); return; }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function update(field: string, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function uploadImage(): Promise<string> {
    if (!file) return form.image;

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
      const response = await fetch("/api/products/" + product.id, {
        method: "PUT",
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
        throw new Error(result.error || "Промените не бяха записани.");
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
    <form onSubmit={handleSubmit} className="space-y-4">
      <input required className="w-full" value={form.name}
        onChange={(e) => update("name", e.target.value)} placeholder="Име" />
      <input required className="w-full" type="number" min="0" step="0.01"
        value={form.price} onChange={(e) => update("price", e.target.value)} placeholder="Цена (€)" />
      <input className="w-full" type="number" min="0" step="0.01"
        value={form.oldPrice} onChange={(e) => update("oldPrice", e.target.value)} placeholder="Стара цена (€)" />
      <input required className="w-full" type="number" min="0" step="1"
        value={form.stock} onChange={(e) => update("stock", e.target.value)} placeholder="Наличност" />
      <input required className="w-full" value={form.category}
        onChange={(e) => update("category", e.target.value)} placeholder="Категория" />
      <input className="w-full" value={form.sizes}
        onChange={(e) => update("sizes", e.target.value)} placeholder="Размери (S,M,L,XL)" />
      <input className="w-full" value={form.colors}
        onChange={(e) => update("colors", e.target.value)} placeholder="Цветове (Черен,Бял)" />
      <div className="rounded border p-3">
        <p className="admin-form-label">Смени основната снимка</p>
        <input type="file" accept="image/jpeg,image/png,image/webp" className="text-white"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        <p className="mt-2 text-xs text-[#8a8378]">JPG, PNG или WebP, до 5 MB.</p>
      </div>
      <textarea className="w-full" value={form.description}
        onChange={(e) => update("description", e.target.value)} placeholder="Описание" />
      {error && <p role="alert" className="rounded border border-red-500 p-3 text-red-600">{error}</p>}
      <button disabled={saving} className="button-primary w-full disabled:opacity-50">
        {saving ? "Запазване..." : "Запази промените"}
      </button>
    </form>
  );
}
