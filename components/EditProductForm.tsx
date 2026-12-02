"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";

const SUBCATEGORIES: Record<string, string[]> = {
  "Дамски": ["Рокли", "Дънки", "Панталони", "Поли", "Блузи и ризи", "Топове и бодита", "Пуловери и жилетки", "Сака", "Якета и палта", "Комплекти", "Гащеризони", "Къси панталони"],
  "Мъжки": ["Тениски", "Ризи", "Дънки", "Панталони", "Суичъри и пуловери", "Якета", "Комплекти"],
  "Аксесоари": ["Чанти", "Шапки", "Колани", "Бижута", "Очила", "Други"],
};


type Props = {
  product: {
    id: number;
    name: string;
    price: number;
    oldPrice: number | null;
    stock: number;
    category: string;
    subcategory: string;
    image: string;
    images: string[];
    sizes: string;
    colors: string;
    description: string | null;
  };
};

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

export default function EditProductForm({ product }: Props) {
  const router = useRouter();
  const [form, setForm] = useState({
    name: product.name,
    price: String(product.price),
    oldPrice: product.oldPrice === null ? "" : String(product.oldPrice),
    stock: String(product.stock),
    category: product.category,
    subcategory: product.subcategory,
    sizes: product.sizes,
    colors: product.colors,
    description: product.description ?? "",
  });
  const [existingImages, setExistingImages] = useState(product.images.length ? product.images : [product.image]);
  const [files, setFiles] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [primaryExisting, setPrimaryExisting] = useState(0);
  const [primaryNew, setPrimaryNew] = useState<number | null>(null);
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

  function removeExisting(index: number) {
    setExistingImages((current) => current.filter((_, i) => i !== index));
    setPrimaryExisting((current) => current === index ? 0 : current > index ? current - 1 : current);
  }

  function removeNew(index: number) {
    setFiles((current) => current.filter((_, i) => i !== index));
    setPrimaryNew((current) => current === index ? null : current !== null && current > index ? current - 1 : current);
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    if (!existingImages.length && !files.length) {
      setError("Артикулът трябва да има поне една снимка.");
      return;
    }
    setSaving(true);
    try {
      const uploaded = await Promise.all(files.map(uploadImage));
      let orderedImages: string[];
      if (primaryNew !== null && uploaded[primaryNew]) {
        orderedImages = [uploaded[primaryNew], ...existingImages, ...uploaded.filter((_, index) => index !== primaryNew)];
      } else {
        const first = existingImages[primaryExisting] ?? existingImages[0] ?? uploaded[0];
        orderedImages = [first, ...existingImages.filter((url) => url !== first), ...uploaded];
      }
      const response = await fetch("/api/products/" + product.id, {
        method: "PUT",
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
      if (!response.ok || !result.success) throw new Error(result.error || "Промените не бяха записани.");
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
      <input required className="w-full" value={form.name} onChange={(e) => update("name", e.target.value)} placeholder="Име" />
      <input required className="w-full" type="number" min="0" step="0.01" value={form.price} onChange={(e) => update("price", e.target.value)} placeholder="Цена (€)" />
      <input className="w-full" type="number" min="0" step="0.01" value={form.oldPrice} onChange={(e) => update("oldPrice", e.target.value)} placeholder="Стара цена (€)" />
      <input required className="w-full" type="number" min="0" step="1" value={form.stock} onChange={(e) => update("stock", e.target.value)} placeholder="Наличност" />
      <div>
        <label className="admin-form-label">Основна категория</label>
        <select required className="w-full" value={form.category} onChange={(e) => update("category", e.target.value)}>
          <option value="">Избери категория</option>
          {Object.keys(SUBCATEGORIES).map((category) => <option key={category} value={category}>{category}</option>)}
        </select>
      </div>
      <div>
        <label className="admin-form-label">Подкатегория</label>
        <select required disabled={!form.category} className="w-full" value={form.subcategory} onChange={(e) => update("subcategory", e.target.value)}>
          <option value="">Избери подкатегория</option>
          {(SUBCATEGORIES[form.category] ?? []).map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
      </div>
      <input className="w-full" value={form.sizes} onChange={(e) => update("sizes", e.target.value)} placeholder="Размери (S,M,L,XL)" />
      <input className="w-full" value={form.colors} onChange={(e) => update("colors", e.target.value)} placeholder="Цветове (Черен,Бял)" />

      <div className="rounded border p-3">
        <p className="admin-form-label">Снимки на артикула</p>
        <p className="mb-3 text-xs text-[#8a8378]">Първата снимка е основната и се показва в каталога. Можеш да я смениш, да добавиш снимки или да премахнеш ненужни.</p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {existingImages.map((url, index) => (
            <div key={url} className="rounded border border-[#e5ded3] p-2">
              <div className="relative aspect-[3/4] overflow-hidden bg-[#eeeae3]">
                <Image src={url} alt={`Снимка ${index + 1}`} fill className="object-cover" />
              </div>
              <button type="button" onClick={() => { setPrimaryExisting(index); setPrimaryNew(null); }} className="mt-2 w-full text-xs font-semibold">
                {primaryNew === null && primaryExisting === index ? "✓ Основна снимка" : "Направи основна"}
              </button>
              <button type="button" onClick={() => removeExisting(index)} className="mt-1 w-full text-xs text-red-700">Премахни</button>
            </div>
          ))}
          {previewUrls.map((url, index) => (
            <div key={url} className="rounded border border-[#e5ded3] p-2">
              <div className="relative aspect-[3/4] overflow-hidden bg-[#eeeae3]">
                <Image src={url} alt={`Нова снимка ${index + 1}`} fill unoptimized className="object-cover" />
              </div>
              <button type="button" onClick={() => { setPrimaryNew(index); }} className="mt-2 w-full text-xs font-semibold">
                {primaryNew === index ? "✓ Основна снимка" : "Направи основна"}
              </button>
              <button type="button" onClick={() => removeNew(index)} className="mt-1 w-full text-xs text-red-700">Премахни</button>
            </div>
          ))}
        </div>
        <input type="file" multiple accept="image/jpeg,image/png,image/webp" className="mt-4 text-white"
          onChange={(e) => setFiles((current) => [...current, ...Array.from(e.target.files ?? [])])} />
        <p className="mt-2 text-xs text-[#8a8378]">JPG, PNG или WebP · До 4 MB на снимка · Максимум 20 снимки общо.</p>
      </div>

      <textarea className="w-full" value={form.description} onChange={(e) => update("description", e.target.value)} placeholder="Описание" />
      {error && <p role="alert" className="rounded border border-red-500 p-3 text-red-600">{error}</p>}
      <button disabled={saving} className="button-primary w-full disabled:opacity-50">
        {saving ? "Качване и запазване..." : "Запази промените"}
      </button>
    </form>
  );
}
