"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";

const items = [
  { href: "/admin/orders", label: "Поръчки" },
  { href: "/admin/products", label: "Продукти" },
  { href: "/admin/products/new", label: "Добави артикул" },
  { href: "/admin/customers", label: "Клиенти" },
];

export default function AdminNavigation() {
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  async function logout() {
    setLoggingOut(true);
    try {
      await fetch("/api/admin/logout", { method: "POST" });
    } finally {
      router.replace("/admin/login");
      router.refresh();
      setLoggingOut(false);
    }
  }

  return (
    <div className="admin-navigation-wrap">
      <nav aria-label="Административно меню" className="admin-navigation">
        {items.map((item) => {
          const active = item.href === "/admin/products"
            ? pathname === item.href || pathname.includes("/edit")
            : item.href === "/admin/customers"
              ? pathname === item.href
              : pathname === item.href;

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`admin-navigation-link ${active ? "is-active" : ""}`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
      <button
        type="button"
        onClick={logout}
        disabled={loggingOut}
        className="admin-logout-link"
      >
        {loggingOut ? "Излизане..." : "Изход"}
      </button>
    </div>
  );
}