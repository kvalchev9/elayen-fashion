"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import AdminNavigation from "@/components/AdminNavigation";

async function uploadImage(file: File): Promise<string> {
  const data = new FormData();
  data.append("file", file);
  const response = await fetch("/api/upload", { method: "POST", body: data });
  const result = await response.json();
  if (!response.ok || !result.success || typeof result.url !== "string") {
    throw new Error(result.error || "Снимката не беше качена.");
  }
  return result.url;
}

const SUBCATEGORIES: Record<string, string[]> = {
  "Дамски": ["Рокли", "Дънки", "Панталони", "Поли", "Блузи и ризи", "Топове и бодита", "Пуловери и жилетки", "Сака", "Якета и палта", "Комплекти", "Гащеризони", "Къси панталони"],
  "Мъжки": ["Тениски", "Ризи", "Дънки", "Панталони", "Суичъри и пуловери", "Якета", "Комплекти"],
  "Аксесоари": ["Чанти", "Шапки", "Колани", "Бижута", "Очила", "Други"],
};

export default function NewProductPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: "", price: "", oldPrice: "", stock: "0", category: "", subcategory: "",
    sizes: "", colors: "", description: "",
  });
  const [files, setFiles] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [primaryIndex, setPrimaryIndex] = useState(0);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const urls = files.map((file) => URL.createObjectURL(file));
    setPreviewUrls(urls);
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, [files]);

  function update(field: string, value: string) {
    setForm((current) => ({ ...current, [field]: value, ...(field === "category" ? { subcategory: "" } : {}) }));
  }

  function removeFile(index: number) {
    setFiles((current) => current.filter((_, i) => i !== index));
    setPrimaryIndex((current) => current === index ? 0 : current > index ? current - 1 : current);
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    if (!files.length) {
      setError("Добави поне една снимка на артикула.");
      return;
    }
    setSaving(true);
    try {
      const uploaded = await Promise.all(files.map(uploadImage));
      const orderedImages = [
        uploaded[primaryIndex],
        ...uploaded.filter((_, index) => index !== primaryIndex),
      ];
      const response = await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          price: Number(form.price),
          oldPrice: form.oldPrice ? Number(form.oldPrice) : null,
          stock: Number(form.stock),
          image: orderedImages[0],
          images: orderedImages,
        }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error || "Продуктът не беше записан.");
      router.push("/admin/products");
      router.refresh();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Възникна неочаквана грешка.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="admin-shell">
      <div className="admin-heading">
        <div>
          <p className="admin-eyebrow">ELAYEN · Каталог</p>
          <h1 className="admin-title">Добави артикул</h1>
          <p className="mt-2 text-sm text-[#777168]">Попълни информацията и качи снимките на продукта.</p>
        </div>
        <Link href="/admin/products" className="text-xs font-bold uppercase tracking-[.1em] text-[#776b5c]">← Назад към продуктите</Link>
      </div>
      <AdminNavigation />
      <form onSubmit={handleSubmit} className="admin-form-card space-y-5">
        <div>
          <label className="admin-form-label">Име на артикула</label>
          <input required value={form.name} onChange={(e) => update("name", e.target.value)} placeholder="Напр. Класическо сако" />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div><label className="admin-form-label">Цена (€)</label><input required type="number" min="0" step="0.01" value={form.price} onChange={(e) => update("price", e.target.value)} placeholder="0.00" /></div>
          <div><label className="admin-form-label">Стара цена (€)</label><input type="number" min="0" step="0.01" value={form.oldPrice} onChange={(e) => update("oldPrice", e.target.value)} placeholder="По желание" /></div>
          <div><label className="admin-form-label">Наличност</label><input required type="number" min="0" step="1" value={form.stock} onChange={(e) => update("stock", e.target.value)} /></div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="admin-form-label">Основна категория</label><select required value={form.category} onChange={(e) => update("category", e.target.value)}><option value="">Избери категория</option>{Object.keys(SUBCATEGORIES).map((category) => <option key={category} value={category}>{category}</option>)}</select></div>
          <div><label className="admin-form-label">Подкатегория</label><select required disabled={!form.category} value={form.subcategory} onChange={(e) => update("subcategory", e.target.value)}><option value="">Избери подкатегория</option>{(SUBCATEGORIES[form.category] ?? []).map((item) => <option key={item} value={item}>{item}</option>)}</select></div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="admin-form-label">Размери</label><input value={form.sizes} onChange={(e) => update("sizes", e.target.value)} placeholder="XS,S,M,L,XL" /></div>
          <div><label className="admin-form-label">Цветове</label><input value={form.colors} onChange={(e) => update("colors", e.target.value)} placeholder="Черен,Бял,Бежов" /></div>
        </div>
        <div>
          <label className="admin-form-label">Снимки на артикула</label>
          <input required type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={(e) => { setFiles(Array.from(e.target.files ?? [])); setPrimaryIndex(0); }} />
          <p className="mt-2 text-xs text-[#8a8378]">Можеш да избереш няколко JPG, PNG или WebP файла. До 4 MB на снимка и максимум 20 снимки.</p>
          {previewUrls.length > 0 && (
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {previewUrls.map((url, index) => (
                <div key={url} className="rounded border border-[#e5ded3] p-2">
                  <div className="relative aspect-[3/4] overflow-hidden bg-[#eeeae3]">
                    <Image src={url} alt={`Преглед на снимка ${index + 1}`} fill unoptimized className="object-cover" />
                  </div>
                  <button type="button" onClick={() => setPrimaryIndex(index)} className="mt-2 w-full text-xs font-semibold">
                    {primaryIndex === index ? "✓ Основна снимка" : "Направи основна"}
                  </button>
                  <button type="button" onClick={() => removeFile(index)} className="mt-1 w-full text-xs text-red-700">Премахни</button>
                </div>
              ))}
            </div>
          )}
        </div>
        <div><label className="admin-form-label">Описание</label><textarea value={form.description} onChange={(e) => update("description", e.target.value)} placeholder="Материя, кройка, детайли и друга полезна информация..." /></div>
        {error && <p role="alert" className="border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <div className="flex flex-wrap gap-3 border-t border-[#ebe6dd] pt-5">
          <button disabled={saving} className="button-primary disabled:opacity-50">{saving ? "Качване и запазване..." : "Запази артикула"}</button>
          <Link href="/admin/products" className="inline-flex min-h-[52px] items-center border border-[#d8d0c4] px-6 text-xs font-bold uppercase tracking-[.1em]">Отказ</Link>
        </div>
      </form>
    </main>
  );
}
