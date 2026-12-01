"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { href: "/admin/orders", label: "Поръчки" },
  { href: "/admin/products", label: "Продукти" },
  { href: "/admin/products/new", label: "Добави артикул" },
];

export default function AdminNavigation() {
  const pathname = usePathname();

  return (
    <nav aria-label="Административно меню" className="admin-navigation">
      {items.map((item) => {
        const active = item.href === "/admin/products"
          ? pathname === item.href || pathname.includes("/edit")
          : item.href === "/admin/products/new"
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
  );
}