"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

type Props = { images: string[]; alt: string };

export default function ProductGallery({ images, alt }: Props) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const safeImages = images.filter(Boolean);
  const activeImage = safeImages[activeIndex] ?? safeImages[0];

  useEffect(() => {
    if (!lightboxOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setLightboxOpen(false);
      if (event.key === "ArrowRight") setActiveIndex((index) => (index + 1) % safeImages.length);
      if (event.key === "ArrowLeft") setActiveIndex((index) => (index - 1 + safeImages.length) % safeImages.length);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [lightboxOpen, safeImages.length]);

  if (!activeImage) return <div className="h-[600px] rounded-xl bg-gray-100" />;

  return (
    <div className="min-w-0">
      <div className="relative h-[600px] overflow-hidden rounded-xl bg-gray-100">
        <button type="button" onClick={() => setLightboxOpen(true)} className="absolute inset-0 h-full w-full" aria-label="Увеличи снимката">
          <Image src={activeImage} alt={alt} fill priority sizes="(max-width: 768px) 100vw, 50vw" className="object-cover" />
        </button>
      </div>
      {safeImages.length > 1 && (
        <div className="mt-3 grid grid-cols-5 gap-2 sm:grid-cols-6">
          {safeImages.map((src, index) => (
            <button key={src + index} type="button" onClick={() => setActiveIndex(index)}
              aria-label={`Покажи снимка ${index + 1}`}
              aria-pressed={activeIndex === index}
              className={`relative aspect-[3/4] overflow-hidden border-2 ${activeIndex === index ? "border-[#292722]" : "border-transparent opacity-75 hover:opacity-100"}`}>
              <Image src={src} alt={`${alt} – снимка ${index + 1}`} fill sizes="100px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
      {lightboxOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-4" role="presentation" onClick={() => setLightboxOpen(false)}>
          <div className="relative h-[85vh] w-full max-w-5xl" role="dialog" aria-modal="true" aria-label={alt} onClick={(event) => event.stopPropagation()}>
            <button type="button" onClick={() => setLightboxOpen(false)} className="absolute right-0 top-0 z-10 rounded-full bg-white px-4 py-2 text-sm font-semibold text-black">Затвори ✕</button>
            {safeImages.length > 1 && (
              <>
                <button type="button" onClick={() => setActiveIndex((index) => (index - 1 + safeImages.length) % safeImages.length)} className="absolute left-2 top-1/2 z-10 -translate-y-1/2 rounded-full bg-white/90 px-4 py-3 text-black" aria-label="Предишна снимка">‹</button>
                <button type="button" onClick={() => setActiveIndex((index) => (index + 1) % safeImages.length)} className="absolute right-2 top-1/2 z-10 -translate-y-1/2 rounded-full bg-white/90 px-4 py-3 text-black" aria-label="Следваща снимка">›</button>
              </>
            )}
            <Image src={activeImage} alt={alt} fill priority sizes="100vw" className="object-contain" />
            <p className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded bg-black/60 px-3 py-1 text-sm text-white">{activeIndex + 1} / {safeImages.length}</p>
          </div>
        </div>
      )}
    </div>
  );
}
