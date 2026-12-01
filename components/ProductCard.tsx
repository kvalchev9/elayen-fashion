import Image from "next/image";
import Link from "next/link";

type Props = {
  id: number;
  title: string;
  price: number;
  oldPrice?: number | null;
  image: string;
};

export default function ProductCard({ id, title, price, oldPrice, image }: Props) {
  const discount = oldPrice && oldPrice > price
    ? Math.round(((oldPrice - price) / oldPrice) * 100)
    : null;

  return (
    <Link href={"/products/" + id} className="product-card group">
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
      </div>
      <h2 className="product-card-title">{title}</h2>
      <div className="mt-1 flex items-center gap-3">
        <p className="product-card-price">{price.toFixed(2)} €</p>
        {oldPrice && oldPrice > price && <p className="text-xs text-[#8b857b] line-through">{oldPrice.toFixed(2)} €</p>}
      </div>
    </Link>
  );
}