"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";

type CartItem = {
  id: number;
  name: string;
  price: number;
  image: string;
  stock: number;
  size?: string;
  color?: string;
  quantity: number;
};

type CartContextType = {
  cart: CartItem[];
  addToCart: (item: Omit<CartItem, "quantity">) => void;
  increaseQuantity: (id: number, size?: string, color?: string) => void;
  decreaseQuantity: (id: number, size?: string, color?: string) => void;
  removeFromCart: (id: number, size?: string, color?: string) => void;
  clearCart: () => void;
};

const CartContext = createContext<CartContextType | null>(null);

function isCartItem(value: unknown): value is CartItem {
  if (typeof value !== "object" || value === null) return false;
  const item = value as Record<string, unknown>;
  return Number.isSafeInteger(item.id) &&
    typeof item.name === "string" &&
    typeof item.price === "number" &&
    typeof item.image === "string" &&
    typeof item.stock === "number" &&
    Number.isSafeInteger(item.quantity) &&
    (item.size === undefined || typeof item.size === "string") &&
    (item.color === undefined || typeof item.color === "string");
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let active = true;
    let restored: CartItem[] = [];

    try {
      const saved = localStorage.getItem("cart");
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (Array.isArray(parsed)) restored = parsed.filter(isCartItem);
      }
    } catch {
      localStorage.removeItem("cart");
    }

    queueMicrotask(() => {
      if (active) {
        setCart(restored);
        setHydrated(true);
      }
    });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (hydrated) {
      localStorage.setItem("cart", JSON.stringify(cart));
    }
  }, [cart, hydrated]);

  const addToCart = (item: Omit<CartItem, "quantity">) => {
    setCart((previous) => {
      const existing = previous.find(
        (product) =>
          product.id === item.id &&
          product.size === item.size &&
          product.color === item.color,
      );

      if (existing) {
        return previous.map((product) =>
          product.id === item.id &&
          product.size === item.size &&
          product.color === item.color
            ? { ...product, quantity: Math.min(product.quantity + 1, product.stock) }
            : product,
        );
      }

      return [...previous, { ...item, quantity: 1 }];
    });
  };

  const increaseQuantity = (id: number, size?: string, color?: string) => {
    setCart((previous) =>
      previous.map((item) =>
        item.id === id && item.size === size && item.color === color
          ? { ...item, quantity: Math.min(item.quantity + 1, item.stock) }
          : item,
      ),
    );
  };

  const decreaseQuantity = (id: number, size?: string, color?: string) => {
    setCart((previous) =>
      previous
        .map((item) =>
          item.id === id && item.size === size && item.color === color
            ? { ...item, quantity: item.quantity - 1 }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  };

  const removeFromCart = (id: number, size?: string, color?: string) => {
    setCart((previous) =>
      previous.filter(
        (item) => !(item.id === id && item.size === size && item.color === color),
      ),
    );
  };

  const clearCart = () => {
    setCart([]);
    localStorage.removeItem("cart");
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        addToCart,
        increaseQuantity,
        decreaseQuantity,
        removeFromCart,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used inside CartProvider");
  }
  return context;
}
