"use client";

import { Search, Heart, ShoppingBag, Menu, X, LogOut } from "lucide-react";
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
  const [unreadOrders, setUnreadOrders] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    fetch("/api/admin/check", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => setIsAdmin(Boolean(data.isAdmin)))
      .catch(() => setIsAdmin(false));
  }, []);

  useEffect(() => {
    if (!isAdmin) {
      setUnreadOrders(0);
      return;
    }

    let active = true;
    const loadUnreadOrders = async () => {
      try {
        const response = await fetch("/api/admin/orders/notifications", { cache: "no-store" });
        if (!response.ok) return;
        const data = await response.json();
        if (active) setUnreadOrders(Number.isSafeInteger(data.count) ? data.count : 0);
      } catch {
        // Keep the last known count if the network is temporarily unavailable.
      }
    };

    loadUnreadOrders();
    const interval = window.setInterval(loadUnreadOrders, 10000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [isAdmin]);

  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      const response = await fetch("/api/admin/logout", { method: "POST" });
      if (!response.ok) throw new Error("Неуспешен изход");
      setIsAdmin(false);
      setUnreadOrders(0);
      setMobileOpen(false);
      router.replace("/");
      router.refresh();
    } catch {
      setLoggingOut(false);
    }
  }

  function OrdersLink({ mobile = false }: { mobile?: boolean }) {
    return (
      <Link
        href="/admin/orders"
        onClick={mobile ? () => setMobileOpen(false) : undefined}
        className={mobile ? "flex items-center justify-between px-4 py-3" : "inline-flex items-center gap-1.5"}
        aria-label={unreadOrders > 0 ? `Поръчки, ${unreadOrders} непрегледани нови` : "Поръчки"}
      >
        <span>Поръчки</span>
        {unreadOrders > 0 && (
          <span className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold leading-none text-white shadow-sm" aria-label={`${unreadOrders} непрегледани поръчки`}>
            {unreadOrders > 99 ? "99+" : unreadOrders}
          </span>
        )}
      </Link>
    );
  }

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

        <Link href="/" className="brand-mark christmas-brand" aria-label="ELAYEN — Начало">
          <span className="christmas-brand-wire" aria-hidden="true" />
          <span className="christmas-brand-bulbs" aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /><i /><i /></span>
          <span className="christmas-brand-holly" aria-hidden="true">❧</span>
          <span className="christmas-brand-name">ELAYEN</span>
          <span className="christmas-brand-sparkles" aria-hidden="true">✦　✧　✦</span>
        </Link>

        <nav className="site-nav" aria-label="Основна навигация">
          {links.map((link) => <Link key={link.href} href={link.href}>{link.label}</Link>)}
          {isAdmin && (
            <>
              <Link href="/admin/products">Продукти</Link>
              <Link href="/admin/products/new">Добави</Link>
              <OrdersLink />
            </>
          )}
        </nav>

        <div className="nav-actions">
          <button type="button" className="nav-icon" aria-label={searchOpen ? "Затвори търсенето" : "Отвори търсенето"} aria-expanded={searchOpen} aria-controls="site-search-panel" onClick={() => setSearchOpen((open) => !open)}><Search size={19} /></button>
          <Link href="/wishlist" className="nav-icon" aria-label="Любими">
            <Heart size={19} />
            {wishlist.length > 0 && <span className="absolute -right-1 -top-1 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-[#9b8064] px-1 text-[10px] font-bold text-white">{wishlist.length}</span>}
          </Link>
          <Link href="/cart" className="nav-icon" aria-label="Количка">
            <ShoppingBag size={19} />
            {totalItems > 0 && <span className="absolute -right-1 -top-1 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-[#9b8064] px-1 text-[10px] font-bold text-white">{totalItems}</span>}
          </Link>
          {isAdmin ? (
            <div className="flex items-center gap-2 pl-2" aria-label="Влязъл сте като администратор">
              <span className="hidden rounded-full border border-[#b8a58d] bg-[#f3eee6] px-3 py-1 text-[10px] font-bold uppercase tracking-[.12em] text-[#66543e] sm:inline-flex">
                Администратор
              </span>
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#24221f] px-3 py-2 text-xs font-semibold text-[#24221f] transition-colors hover:bg-[#24221f] hover:text-white disabled:opacity-60"
                aria-label="Изход от администрацията"
              >
                <LogOut size={15} />
                <span>{loggingOut ? "Изход..." : "Изход"}</span>
              </button>
            </div>
          ) : null}
        </div>
      </div>

      {searchOpen && (
        <form id="site-search-panel" role="search" className="site-search-panel" onSubmit={(event) => {
          event.preventDefault();
          const query = searchQuery.trim();
          if (!query) return;
          setSearchOpen(false);
          setMobileOpen(false);
          router.push(`/products?q=${encodeURIComponent(query)}`);
        }}>
          <label htmlFor="site-product-search" className="sr-only">Търси продукти</label>
          <Search size={19} aria-hidden="true" />
          <input id="site-product-search" type="search" value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Какво търсиш? Например: риза" autoFocus autoComplete="off" />
          <button type="submit" disabled={!searchQuery.trim()}>Търси</button>
          <button type="button" className="site-search-close" onClick={() => setSearchOpen(false)} aria-label="Затвори търсенето">×</button>
        </form>
      )}

      {mobileOpen && (
        <nav className="mobile-nav" aria-label="Мобилна навигация">
          {links.map((link) => <Link key={link.href} href={link.href} onClick={() => setMobileOpen(false)}>{link.label}</Link>)}
          {isAdmin && (
            <>
              <Link href="/admin/products" onClick={() => setMobileOpen(false)}>Продукти</Link>
              <Link href="/admin/products/new" onClick={() => setMobileOpen(false)}>Добави</Link>
              <OrdersLink mobile />
              <button type="button" onClick={handleLogout} disabled={loggingOut} className="flex items-center gap-2 px-4 py-3 text-left font-semibold">
                <LogOut size={16} /> {loggingOut ? "Изход..." : "Изход от администрацията"}
              </button>
            </>
          )}
        </nav>
      )}
    </header>
  );
}
