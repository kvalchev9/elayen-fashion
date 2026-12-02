import Image from "next/image";
import Link from "next/link";
import WishlistButton from "@/components/WishlistButton";

type Props = {
  id: number;
  title: string;
  price: number;
  oldPrice?: number | null;
  image: string;
  stock?: number;
};

export default function ProductCard({ id, title, price, oldPrice, image, stock }: Props) {
  const discount = oldPrice && oldPrice > price
    ? Math.round(((oldPrice - price) / oldPrice) * 100)
    : null;

  return (
    <article className="product-card group">
      <div className="relative">
        <Link href={"/products/" + id} className="block" aria-label={`Виж ${title}`}>
          <div className="product-card-image">
            {image ? (
              <Image
                src={image}
                alt={title}
                fill
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                className="object-cover"
              />
            ) : (
              <div className="flex h-full items-center justify-center text-xs uppercase tracking-[.18em] text-[#aaa196]">ELAYEN</div>
            )}
            {discount && <span className="absolute left-3 top-3 bg-[#292722] px-3 py-1 text-[10px] font-bold tracking-[.12em] text-white">-{discount}%</span>}
            {stock === 0 && <span className="absolute bottom-3 left-3 bg-white/95 px-3 py-2 text-[10px] font-bold uppercase tracking-[.12em] text-[#292722]">Изчерпан</span>}
          </div>
        </Link>
        <WishlistButton
          product={{ id, name: title, price, image }}
        />
      </div>
      <Link href={"/products/" + id} className="block">
        <h2 className="product-card-title">{title}</h2>
        <div className="mt-1 flex items-center gap-3">
          <p className="product-card-price">{price.toFixed(2)} €</p>
          {stock === 0 && <span className="text-[10px] font-semibold uppercase tracking-[.12em] text-[#8b857b]">Изчерпан</span>}
          {oldPrice && oldPrice > price && <p className="text-xs text-[#8b857b] line-through">{oldPrice.toFixed(2)} €</p>}
        </div>
      </Link>
    </article>
  );
}
