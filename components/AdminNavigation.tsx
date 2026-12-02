"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const items = [
  { href: "/admin/orders", label: "Поръчки" },
  { href: "/admin/products", label: "Продукти" },
  { href: "/admin/products/new", label: "Добави артикул" },
];

export default function AdminNavigation() {
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);
  const lastRefresh = useRef(Date.now());
  const refreshing = useRef(false);

  useEffect(() => {
    const refreshSession = async () => {
      if (refreshing.current || Date.now() - lastRefresh.current < 60_000) return;
      refreshing.current = true;
      lastRefresh.current = Date.now();
      try {
        const response = await fetch("/api/admin/session/refresh", {
          method: "POST",
          cache: "no-store",
        });
        if (response.status === 401) {
          window.location.assign("/admin/login");
        }
      } catch {
        // A temporary network error must not interrupt the current admin action.
      } finally {
        refreshing.current = false;
      }
    };

    const events = ["pointerdown", "keydown", "touchstart", "scroll"] as const;
    events.forEach((event) => window.addEventListener(event, refreshSession, { passive: true }));
    return () => events.forEach((event) => window.removeEventListener(event, refreshSession));
  }, []);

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