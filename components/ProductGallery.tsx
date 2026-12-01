"use client";

import Image from "next/image";
import { useState } from "react";

type Props = { images: string[]; alt: string };

export default function ProductGallery({ images, alt }: Props) {
  const safeImages = images.filter(Boolean);
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState(false);
  const current = safeImages[active] || safeImages[0];

  if (!current) return <div className="flex h-full items-center justify-center bg-[#eeeae3]">ELAYEN</div>;

  return (
    <div className="flex h-full flex-col gap-3">
      <button type="button" className="relative min-h-0 flex-1 overflow-hidden bg-[#eeeae3]" onClick={() => setZoom(true)} aria-label="Увеличи снимката">
        <Image src={current} alt={alt} fill priority sizes="(max-width: 768px) 100vw, 50vw" className="object-cover" />
      </button>
      {safeImages.length > 1 && <div className="grid grid-cols-5 gap-2">
        {safeImages.map((src, index) => <button key={src + index} type="button" onClick={() => setActive(index)} className={"relative aspect-[3/4] overflow-hidden border " + (active === index ? "border-[#292722]" : "border-transparent")} aria-label={"Снимка " + (index + 1)}>
          <Image src={src} alt={alt + " " + (index + 1)} fill sizes="100px" className="object-cover" />
        </button>)}
      </div>}
      {zoom && <div role="dialog" aria-modal="true" aria-label={alt} className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-5" onClick={() => setZoom(false)}>
        <button type="button" className="absolute right-5 top-5 z-10 text-3xl text-white" onClick={() => setZoom(false)} aria-label="Затвори">×</button>
        <div className="relative h-[85vh] w-full max-w-4xl" onClick={(event) => event.stopPropagation()}>
          <Image src={current} alt={alt} fill sizes="90vw" className="object-contain" />
        </div>
      </div>}
    </div>
  );
}
