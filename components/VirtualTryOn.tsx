"use client";

import { useEffect, useState } from "react";
import { Camera, Check, ImagePlus, LoaderCircle, RotateCcw, Sparkles, X } from "lucide-react";

type Props = {
  productId: number;
  productName: string;
  productImage: string;
};

type TryOnState = "idle" | "processing" | "success" | "error";

export default function VirtualTryOn({ productId, productName, productImage }: Props) {
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [result, setResult] = useState("");
  const [consent, setConsent] = useState(false);
  const [state, setState] = useState<TryOnState>("idle");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!photo) {
      setPreview("");
      return;
    }
    const url = URL.createObjectURL(photo);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  function selectPhoto(file?: File) {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Избери JPG, PNG или WebP изображение.");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setError("Снимката трябва да е до 8 MB.");
      return;
    }
    setError("");
    setResult("");
    setState("idle");
    setPhoto(file);
  }

  async function handleTryOn() {
    if (!photo || !consent) return;
    setState("processing");
    setError("");
    setResult("");
    try {
      const body = new FormData();
      body.append("person", photo);
      body.append("productId", String(productId));
      body.append("consent", "true");
      const response = await fetch("/api/try-on", { method: "POST", body });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Възникна проблем при обработката.");
      if (!data.resultImage) throw new Error("AI услугата не върна готово изображение.");
      setResult(data.resultImage);
      setState("success");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Неуспешна обработка. Опитай отново.");
      setState("error");
    }
  }

  function reset() {
    setPhoto(null);
    setResult("");
    setError("");
    setConsent(false);
    setState("idle");
  }

  return (
    <section className="mt-10 overflow-hidden rounded-2xl border border-white/10 bg-[#111]">
      <div className="border-b border-white/10 px-5 py-5 sm:px-7">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-black">
            <Sparkles size={19} />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/45">ELAYEN EXPERIENCE</p>
            <h2 className="mt-1 text-xl font-semibold text-white">Виртуална пробна</h2>
          </div>
          <span className="ml-auto rounded-full border border-white/15 px-3 py-1 text-[11px] text-white/55">AI preview</span>
        </div>
        <p className="mt-4 max-w-xl text-sm leading-6 text-white/55">
          Качи своя снимка и виж визуализация как изглежда {productName} върху теб.
        </p>
      </div>

      <div className="grid gap-5 p-5 sm:grid-cols-2 sm:p-7">
        <div>
          <p className="mb-3 text-sm font-medium text-white/80">Твоята снимка</p>
          <label className="group relative flex min-h-[280px] cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border border-dashed border-white/20 bg-black/40 transition hover:border-white/50">
            {preview ? (
              <>
                <img src={preview} alt="Твоята снимка" className="absolute inset-0 h-full w-full object-contain" />
                <span className="absolute bottom-3 right-3 rounded-full bg-black/75 p-2 text-white"><RotateCcw size={16} /></span>
              </>
            ) : (
              <div className="flex flex-col items-center px-6 text-center">
                <div className="mb-4 rounded-full border border-white/10 bg-white/5 p-4 text-white/75"><ImagePlus size={25} /></div>
                <span className="text-sm font-medium text-white">Качи снимка</span>
                <span className="mt-2 text-xs leading-5 text-white/40">Цяло тяло, добра светлина и изчистен фон</span>
                <span className="mt-4 rounded-full border border-white/15 px-4 py-2 text-xs text-white/70">Избери файл</span>
              </div>
            )}
            <input className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => selectPhoto(e.target.files?.[0])} />
          </label>
          <p className="mt-2 text-[11px] text-white/35">JPG, PNG или WebP · до 8 MB</p>
        </div>

        <div>
          <p className="mb-3 text-sm font-medium text-white/80">Избраният продукт</p>
          <div className="relative flex min-h-[280px] items-center justify-center overflow-hidden rounded-xl bg-[#1a1a1a]">
            {productImage ? <img src={productImage} alt={productName} className="h-[280px] w-full object-contain" /> : <div className="text-sm text-white/35">Няма снимка на продукта</div>}
            <span className="absolute bottom-3 left-3 rounded-full bg-black/75 px-3 py-1.5 text-xs text-white/75"> {productName} </span>
          </div>
        </div>
      </div>

      <div className="px-5 pb-6 sm:px-7">
        <label className="flex cursor-pointer items-start gap-3 text-xs leading-5 text-white/50">
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 h-4 w-4 accent-white" />
          <span>Съгласявам се снимката ми да бъде обработена временно за създаване на визуализация. Не качвай снимки на други хора без тяхното разрешение.</span>
        </label>

        {error && <div role="alert" className="mt-4 flex items-start gap-2 rounded-lg border border-red-400/20 bg-red-400/5 p-3 text-sm text-red-200"><X size={16} className="mt-0.5 shrink-0" />{error}</div>}

        <button type="button" onClick={handleTryOn} disabled={!photo || !consent || state === "processing"} className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-white px-6 py-3.5 text-sm font-semibold text-black transition hover:bg-white/85 disabled:cursor-not-allowed disabled:bg-white/15 disabled:text-white/35">
          {state === "processing" ? <><LoaderCircle size={17} className="animate-spin" /> Обработваме снимката…</> : <><Camera size={17} /> Виж как ти стои</>}
        </button>
        {state === "processing" && <p className="mt-3 text-center text-xs text-white/40">Това може да отнеме до минута. Не затваряй страницата.</p>}
      </div>

      {state === "success" && result && (
        <div className="border-t border-white/10 p-5 sm:p-7">
          <div className="mb-4 flex items-center gap-2 text-sm font-medium text-emerald-300"><Check size={17} /> Готова визуализация</div>
          <img src={result} alt="Резултат от виртуалното пробване" className="mx-auto max-h-[620px] w-full rounded-xl bg-black object-contain" />
          <div className="mt-4 flex flex-wrap gap-3">
            <a href={result} download="elayen-virtual-try-on.png" className="rounded-full border border-white/20 px-5 py-2.5 text-sm text-white hover:bg-white/10">Запази изображението</a>
            <button type="button" onClick={reset} className="rounded-full border border-white/20 px-5 py-2.5 text-sm text-white hover:bg-white/10">Пробвай друга снимка</button>
          </div>
          <p className="mt-4 text-xs leading-5 text-white/35">Визуализацията е ориентировъчна и не гарантира реално прилягане или точен размер.</p>
        </div>
      )}
    </section>
  );
}
