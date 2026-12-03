import Image from "next/image";
import Link from "next/link";
import WishlistButton from "@/components/WishlistButton";

type Props = {
  id: number;
  title: string;
  price: number;
  oldPrice?: number | null;
  image: string;
  secondaryImage?: string | null;
  stock?: number;
};

export default function ProductCard({
  id,
  title,
  price,
  oldPrice,
  image,
  secondaryImage,
  stock,
}: Props) {
  const discount = oldPrice && oldPrice > price
    ? Math.round(((oldPrice - price) / oldPrice) * 100)
    : null;

  return (
    <article className="product-card group">
      <div className="product-card-media">
        <Link href={"/products/" + id} className={`product-card-image${stock === 0 ? " is-out-of-stock" : ""}`} aria-label={`Виж ${title}`}>
          {image ? (
            <Image
              src={image}
              alt={title}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 50vw, 25vw"
              className="product-card-primary-image"
            />
          ) : (
            <span className="flex h-full items-center justify-center text-xs uppercase tracking-[.18em] text-[#aaa196]">ELAYEN</span>
          )}
          {secondaryImage && secondaryImage !== image && (
            <Image
              src={secondaryImage}
              alt={`${title} — втора визия`}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 50vw, 25vw"
              className="product-card-secondary-image"
            />
          )}
          {discount !== null && (
            <span className="product-card-badge">-{discount}%</span>
          )}
          {stock === 0 && <span className="product-card-stock">Изчерпан</span>}
          <span className="product-card-quick-view">Разгледай продукта <span aria-hidden="true">↗</span></span>
        </Link>
        <div className="product-card-wishlist">
          <WishlistButton product={{ id, name: title, price, image }} />
        </div>
      </div>

      <Link href={"/products/" + id} className="product-card-info">
        <h2 className="product-card-title">{title}</h2>
        <div className="product-card-price-row">
          <p className="product-card-price">{price.toFixed(2)} €</p>
          {oldPrice && oldPrice > price && (
            <p className="product-card-old-price">{oldPrice.toFixed(2)} €</p>
          )}
        </div>
        {stock === 0 ? (
          <span className="product-card-availability">Временно изчерпан</span>
        ) : stock !== undefined && stock <= 3 ? (
          <span className="product-card-availability">Последни бройки</span>
        ) : null}
      </Link>
    </article>
  );
}
