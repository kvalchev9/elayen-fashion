"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

type WishlistItem = {
  id: number;
  name: string;
  price: number;
  image: string;
};

type WishlistContextType = {
  wishlist: WishlistItem[];
  addToWishlist: (item: WishlistItem) => void;
  removeFromWishlist: (id: number) => void;
  isInWishlist: (id: number) => boolean;
};

const WishlistContext = createContext<WishlistContextType | undefined>(undefined);

function isWishlistItem(value: unknown): value is WishlistItem {
  if (typeof value !== "object" || value === null) return false;
  const item = value as Record<string, unknown>;
  return Number.isSafeInteger(item.id) &&
    typeof item.name === "string" &&
    typeof item.price === "number" &&
    typeof item.image === "string";
}

export function WishlistProvider({ children }: { children: React.ReactNode }) {
  const [wishlist, setWishlist] = useState<WishlistItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let active = true;
    let restored: WishlistItem[] = [];

    try {
      const saved = localStorage.getItem("wishlist");
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (Array.isArray(parsed)) restored = parsed.filter(isWishlistItem);
      }
    } catch {
      localStorage.removeItem("wishlist");
    }

    queueMicrotask(() => {
      if (active) {
        setWishlist(restored);
        setHydrated(true);
      }
    });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (hydrated) {
      localStorage.setItem("wishlist", JSON.stringify(wishlist));
    }
  }, [wishlist, hydrated]);

  const addToWishlist = (item: WishlistItem) => {
    setWishlist((current) => {
      if (current.some((product) => product.id === item.id)) return current;
      return [...current, item];
    });
  };

  const removeFromWishlist = (id: number) => {
    setWishlist((current) => current.filter((item) => item.id !== id));
  };

  const isInWishlist = (id: number) => wishlist.some((item) => item.id === id);

  return (
    <WishlistContext.Provider
      value={{ wishlist, addToWishlist, removeFromWishlist, isInWishlist }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const context = useContext(WishlistContext);
  if (!context) {
    throw new Error("useWishlist must be used inside WishlistProvider");
  }
  return context;
}
