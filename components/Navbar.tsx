"use client";

import { Search, Heart, ShoppingBag, User, Menu, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";

const links = [
  { href: "/", label: "Начало" },
  { href: "/products?category=Дамски", label: "Дамски" },
  { href: "/products?category=Мъжки", label: "Мъжки" },
  { href: "/products?category=Аксесоари", label: "Аксесоари" },
  { href: "/products?sale=true", label: "Намаления" },
];

export default function Navbar() {
  const { cart } = useCart();
  const { wishlist } = useWishlist();
  const [isAdmin, setIsAdmin] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    fetch("/api/admin/check")
      .then((res) => res.json())
      .then((data) => setIsAdmin(Boolean(data.isAdmin)))
      .catch(() => setIsAdmin(false));
  }, []);

  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <header className="site-header">
      <div className="site-header-inner">
        <button
          type="button"
          className="mobile-menu-button"
          aria-label={mobileOpen ? "Затвори менюто" : "Отвори менюто"}
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((open) => !open)}
        >
          {mobileOpen ? <X size={21} /> : <Menu size={21} />}
        </button>

        <Link href="/" className="brand-mark" aria-label="ELAYEN — Начало">ELAYEN</Link>

        <nav className="site-nav" aria-label="Основна навигация">
          {links.map((link) => <Link key={link.href} href={link.href}>{link.label}</Link>)}
          {isAdmin && (
            <>
              <Link href="/admin/products">Продукти</Link>
              <Link href="/admin/products/new">Добави</Link>
              <Link href="/admin/orders">Поръчки</Link>
            </>
          )}
        </nav>

        <div className="nav-actions">
          <Link href="/products" className="nav-icon" aria-label="Търсене"><Search size={19} /></Link>
          <Link href="/wishlist" className="nav-icon" aria-label="Любими">
            <Heart size={19} />
            {wishlist.length > 0 && <span className="absolute -right-1 -top-1 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-[#9b8064] px-1 text-[10px] font-bold text-white">{wishlist.length}</span>}
          </Link>
          <Link href="/cart" className="nav-icon" aria-label="Количка">
            <ShoppingBag size={19} />
            {totalItems > 0 && <span className="absolute -right-1 -top-1 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-[#9b8064] px-1 text-[10px] font-bold text-white">{totalItems}</span>}
          </Link>
          {!isAdmin && <Link href="/admin/login" className="nav-icon" aria-label="Администрация"><User size={19} /></Link>}
        </div>
      </div>

      {mobileOpen && (
        <nav className="mobile-nav" aria-label="Мобилна навигация">
          {links.map((link) => <Link key={link.href} href={link.href} onClick={() => setMobileOpen(false)}>{link.label}</Link>)}
          {isAdmin && <><Link href="/admin/products" onClick={() => setMobileOpen(false)}>Продукти</Link><Link href="/admin/orders" onClick={() => setMobileOpen(false)}>Поръчки</Link></>}
        </nav>
      )}
    </header>
  );
}