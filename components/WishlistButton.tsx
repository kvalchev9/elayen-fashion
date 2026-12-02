"use client";

import { Heart } from "lucide-react";
import { useWishlist } from "@/context/WishlistContext";

interface WishlistButtonProps {
  product: {
    id: number;
    name: string;
    price: number;
    image: string;
  };
  className?: string;
  iconSize?: number;
}

export default function WishlistButton({
  product,
  className,
  iconSize = 20,
}: WishlistButtonProps) {
  const {
    addToWishlist,
    removeFromWishlist,
    isInWishlist,
  } = useWishlist();

  const inWishlist = isInWishlist(product.id);

  function handleClick(e: React.MouseEvent<HTMLButtonElement>) {
    e.preventDefault();
    e.stopPropagation();

    if (inWishlist) {
      removeFromWishlist(product.id);
    } else {
      addToWishlist(product);
    }
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className={className ?? "absolute right-3 top-3 z-10 inline-flex items-center justify-center rounded-full bg-white p-2.5 text-black shadow-md transition hover:scale-110"}
      aria-label={inWishlist ? `Премахни ${product.name} от любими` : `Добави ${product.name} в любими`}
      aria-pressed={inWishlist}
      title={inWishlist ? "Премахни от любими" : "Добави в любими"}
    >
      <Heart
        size={iconSize}
        className={inWishlist ? "fill-red-500 text-red-500" : "text-black"}
        aria-hidden="true"
      />
    </button>
  );
}
