"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";

type Props = {
  product: {
    id: number; name: string; price: number; oldPrice: number | null; stock: number;
    category: string; image: string; images: string[]; sizes: string; colors: string; description: string | null;
  };
};

export default function EditProductForm({ product }: Props) {
  const router = useRouter();
  const [form, setForm] = useState({
    name: product.name, price: String(product.price), oldPrice: product.oldPrice === null ? "" : String(product.oldPrice),
    stock: String(product.stock), category: product.category, sizes: product.sizes, colors: product.colors, description: product.description ?? "",
  });
  const [images, setImages] = useState(product.images.length ? product.images : [product.image]);
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function update(field: string, value: string) { setForm((current) => ({ ...current, [field]: value })); }

  function addFiles(selected: FileList | null) {
    if (!selected) return;
    const remaining = Math.max(0, 12 - images.length - files.length);
    setFiles((current) => [...current, ...Array.from(selected).slice(0, remaining)]);
    const urls = Array.from(selected).slice(0, remaining).map((file) => URL.createObjectURL(file));
    setPreviews((current) => [...current, ...urls]);
  }

  function removeExisting(index: number) { setImages((current) => current.filter((_, i) => i !== index)); }
  function removeNew(index: number) {
    URL.revokeObjectURL(previews[index]);
    setFiles((current) => current.filter((_, i) => i !== index));
    setPreviews((current) => current.filter((_, i) => i !== index));
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault(); setError(""); setSaving(true);
    try {
      const uploaded: string[] = [];
      for (const file of files) {
        const data = new FormData(); data.append("file", file);
        const response = await fetch("/api/upload", { method: "POST", body: data });
        const result = await response.json();
        if (!response.ok || !result.success || typeof result.url !== "string") throw new Error(result.error || "Една от снимките не беше качена.");
        uploaded.push(result.url);
      }
      const allImages = [...images, ...uploaded];
      if (!allImages.length) throw new Error("Продуктът трябва да има поне една снимка.");
      const response = await fetch("/api/products/" + product.id, {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, price: Number(form.price), oldPrice: form.oldPrice ? Number(form.oldPrice) : null, stock: Number(form.stock), image: allImages[0], images: allImages }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error || "Промените не бяха записани.");
      router.push("/admin/products"); router.refresh();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Възникна неочаквана грешка.");
    } finally { setSaving(false); }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div><label className="admin-form-label">Име на артикула</label><input required className="w-full" value={form.name} onChange={(e) => update("name", e.target.value)} /></div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div><label className="admin-form-label">Цена (€)</label><input required className="w-full" type="number" min="0" step="0.01" value={form.price} onChange={(e) => update("price", e.target.value)} /></div>
        <div><label className="admin-form-label">Стара цена (€)</label><input className="w-full" type="number" min="0" step="0.01" value={form.oldPrice} onChange={(e) => update("oldPrice", e.target.value)} /></div>
        <div><label className="admin-form-label">Наличност</label><input required className="w-full" type="number" min="0" value={form.stock} onChange={(e) => update("stock", e.target.value)} /></div>
      </div>
      <div><label className="admin-form-label">Категория</label><input required className="w-full" value={form.category} onChange={(e) => update("category", e.target.value)} /></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="admin-form-label">Размери</label><input className="w-full" value={form.sizes} onChange={(e) => update("sizes", e.target.value)} /></div>
        <div><label className="admin-form-label">Цветове</label><input className="w-full" value={form.colors} onChange={(e) => update("colors", e.target.value)} /></div>
      </div>
      <div>
        <label className="admin-form-label">Галерия на артикула (до 12 снимки)</label>
        <div className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-6">
          {images.map((src, index) => <div key={src + index} className="relative aspect-[3/4] overflow-hidden border border-[#d8d0c4]">
            <Image src={src} alt={"Снимка " + (index + 1)} fill sizes="120px" className="object-cover" />
            <span className="absolute bottom-0 left-0 right-0 bg-black/65 py-1 text-center text-[10px] text-white">{index === 0 ? "Основна" : "Снимка " + (index + 1)}</span>
            <button type="button" onClick={() => removeExisting(index)} className="absolute right-1 top-1 rounded bg-white px-2 py-1 text-xs" aria-label="Премахни снимката">×</button>
            {index > 0 && <button type="button" onClick={() => setImages((current) => [current[index], ...current.filter((_, i) => i !== index)])} className="absolute bottom-7 left-1 right-1 bg-white/90 py-1 text-[9px] font-bold">Направи основна</button>}
          </div>)}
          {previews.map((src, index) => <div key={src} className="relative aspect-[3/4] overflow-hidden border border-dashed border-[#b8a990]">
            <Image src={src} alt={"Нова снимка " + (index + 1)} fill unoptimized sizes="120px" className="object-cover" />
            <span className="absolute bottom-0 left-0 right-0 bg-black/65 py-1 text-center text-[10px] text-white">Нова снимка</span>
            <button type="button" onClick={() => removeNew(index)} className="absolute right-1 top-1 rounded bg-white px-2 py-1 text-xs" aria-label="Премахни новата снимка">×</button>
          </div>)}
        </div>
        <input className="mt-4" type="file" multiple accept="image/jpeg,image/png,image/webp" disabled={images.length + files.length >= 12} onChange={(e) => { addFiles(e.target.files); e.currentTarget.value = ""; }} />
        <p className="mt-2 text-xs text-[#8a8378]">Можеш да добавяш още снимки, да премахваш отделни и да избираш основната. JPG, PNG или WebP · до 4 MB на файл.</p>
      </div>
      <div><label className="admin-form-label">Описание</label><textarea className="w-full" value={form.description} onChange={(e) => update("description", e.target.value)} /></div>
      {error && <p role="alert" className="border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <button disabled={saving} className="button-primary w-full disabled:opacity-50">{saving ? "Качване и запазване..." : "Запази промените"}</button>
    </form>
  );
}
