"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

type Props = {
  src: string;
  alt: string;
};

export default function ProductImageLightbox({ src, alt }: Props) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        className="product-lightbox-trigger"
        onClick={() => setOpen(true)}
        aria-label="Отвори снимката на цял екран"
        aria-haspopup="dialog"
      >
        <Image
          src={src}
          alt={alt}
          fill
          priority
          className="object-cover"
          sizes="(max-width: 768px) 100vw, 50vw"
        />
        <span className="product-lightbox-hint" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="10.8" cy="10.8" r="6.8" />
            <path d="m16 16 4.5 4.5M10.8 7.8v6M7.8 10.8h6" />
          </svg>
          <span>Увеличи снимката</span>
        </span>
      </button>

      {open && (
        <div
          className="product-lightbox-backdrop"
          role="presentation"
          onClick={() => setOpen(false)}
        >
          <div
            className="product-lightbox-dialog"
            role="dialog"
            aria-modal="true"
            aria-label={alt}
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              className="product-lightbox-close"
              onClick={() => setOpen(false)}
              aria-label="Затвори снимката"
              autoFocus
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
                <path d="m6 6 12 12M18 6 6 18" />
              </svg>
            </button>
            <div className="product-lightbox-image-wrap">
              <Image
                src={src}
                alt={alt}
                fill
                priority
                sizes="100vw"
                className="product-lightbox-image"
              />
            </div>
            <p className="product-lightbox-caption">{alt}</p>
          </div>
        </div>
      )}
    </>
  );
}
