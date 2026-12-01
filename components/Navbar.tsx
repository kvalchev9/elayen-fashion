"use client";

import { Search, Heart, ShoppingBag, User, Menu, X, LogOut } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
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
  const router = useRouter();
  const { cart } = useCart();
  const { wishlist } = useWishlist();
  const [isAdmin, setIsAdmin] = useState(false);
  const [customer, setCustomer] = useState<{name:string}|null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    fetch("/api/admin/check", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => setIsAdmin(Boolean(data.isAdmin)))
      .catch(() => setIsAdmin(false));
    fetch("/api/customer/me", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => setCustomer(data.customer || null))
      .catch(() => setCustomer(null));
  }, []);

  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);

  async function handleCustomerLogout() {
    await fetch("/api/customer/logout", { method: "POST" });
    setCustomer(null); setMobileOpen(false); router.replace("/"); router.refresh();
  }

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      const response = await fetch("/api/admin/logout", { method: "POST" });
      if (!response.ok) throw new Error("Неуспешен изход");
      setIsAdmin(false);
      setMobileOpen(false);
      router.replace("/");
      router.refresh();
    } catch {
      setLoggingOut(false);
    }
  }

  return (
    <header className="site-header">
      <div className="site-header-inner">
        <button type="button" className="mobile-menu-button" aria-label={mobileOpen ? "Затвори менюто" : "Отвори менюто"} aria-expanded={mobileOpen} onClick={() => setMobileOpen((open) => !open)}>
          {mobileOpen ? <X size={21} /> : <Menu size={21} />}
        </button>
        <Link href="/" className="brand-mark" aria-label="ELAYEN — Начало">ELAYEN</Link>
        <nav className="site-nav" aria-label="Основна навигация">
          {links.map((link) => <Link key={link.href} href={link.href}>{link.label}</Link>)}
          {isAdmin && <>
            <Link href="/admin/products">Продукти</Link>
            <Link href="/admin/products/new">Добави</Link>
            <Link href="/admin/orders">Поръчки</Link>
          </>}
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
          {!isAdmin && <Link href="/admin/login" className="px-2 text-[10px] font-semibold uppercase tracking-[.12em] text-[#777168] hover:text-[#24221f]" aria-label="Вход в администрацията">Админ</Link>}
          {isAdmin ? (
            <div className="flex items-center gap-2 pl-2" aria-label="Влязъл сте като администратор">
              <span className="hidden rounded-full border border-[#b8a58d] bg-[#f3eee6] px-3 py-1 text-[10px] font-bold uppercase tracking-[.12em] text-[#66543e] sm:inline-flex">Администратор</span>
              <button type="button" onClick={handleLogout} disabled={loggingOut} className="inline-flex items-center gap-1.5 rounded-lg border border-[#24221f] px-3 py-2 text-xs font-semibold text-[#24221f] transition-colors hover:bg-[#24221f] hover:text-white disabled:opacity-60" aria-label="Изход от администрацията">
                <LogOut size={15} /><span>{loggingOut ? "Изход..." : "Изход"}</span>
              </button>
            </div>
          ) : customer ? (
            <div className="flex items-center gap-2 pl-2">
              <Link href="/account" className="hidden text-xs font-semibold sm:inline-flex">Профил</Link>
              <button type="button" onClick={handleCustomerLogout} className="inline-flex items-center gap-1.5 rounded-lg border border-[#d8d0c4] px-3 py-2 text-xs font-semibold hover:bg-[#24231f] hover:text-white" aria-label="Изход от профила"><LogOut size={15}/><span>Изход</span></button>
            </div>
          ) : (
            <Link href="/account/login" className="nav-icon" aria-label="Вход в клиентски профил"><User size={19} /></Link>
          )}
        </div>
      </div>
      {mobileOpen && (
        <nav className="mobile-nav" aria-label="Мобилна навигация">
          {links.map((link) => <Link key={link.href} href={link.href} onClick={() => setMobileOpen(false)}>{link.label}</Link>)}
          {!isAdmin && <Link href="/admin/login" onClick={() => setMobileOpen(false)}>Администрация</Link>}
          {isAdmin && <>
            <Link href="/admin/products" onClick={() => setMobileOpen(false)}>Продукти</Link>
            <Link href="/admin/products/new" onClick={() => setMobileOpen(false)}>Добави</Link>
            <Link href="/admin/orders" onClick={() => setMobileOpen(false)}>Поръчки</Link>
            <button type="button" onClick={handleLogout} disabled={loggingOut} className="flex items-center gap-2 px-4 py-3 text-left font-semibold"><LogOut size={16} /> {loggingOut ? "Изход..." : "Изход от администрацията"}</button>
          </>}
        </nav>
      )}
    </header>
  );
}