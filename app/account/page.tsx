"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type Order = { id: number; total: number; status: string; createdAt: string; products: string; courier: string; deliveryType: string; city: string };
type Customer = { id: number; name: string; email: string };

export default function AccountPage() {
  const router = useRouter();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([fetch("/api/customer/me", { cache: "no-store" }), fetch("/api/customer/orders", { cache: "no-store" })])
      .then(async ([profileResponse, ordersResponse]) => {
        const profile = await profileResponse.json();
        if (!profile.customer) { router.replace("/account/login"); return; }
        const history = await ordersResponse.json();
        if (!ordersResponse.ok) throw new Error(history.error || "Неуспешно зареждане на поръчките.");
        if (active) { setCustomer(profile.customer); setOrders(history.orders || []); }
      })
      .catch(e => { if (active) setError(e instanceof Error ? e.message : "Възникна грешка."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [router]);

  async function logout() {
    await fetch("/api/customer/logout", { method: "POST" });
    router.replace("/"); router.refresh();
  }

  if (loading) return <main className="admin-shell"><p>Зареждане на профила...</p></main>;
  if (!customer) return <main className="admin-shell"><p>{error || "Пренасочване към вход..."}</p></main>;

  return <main className="admin-shell">
    <div className="admin-heading"><div><p className="admin-eyebrow">ELAYEN · Личен профил</p><h1 className="admin-title">Здравей, {customer.name}</h1><p className="mt-2 text-sm text-[#777168]">{customer.email}</p></div>
      <button onClick={logout} className="rounded-lg border border-[#d8d0c4] px-4 py-2 text-sm">Изход</button>
    </div>
    <h2 className="admin-section-title">Моите поръчки</h2>
    {error && <p role="alert" className="mb-4 text-red-700">{error}</p>}
    {orders.length === 0 ? <section className="admin-order-card"><p className="text-[#777168]">Все още нямаш поръчки през този профил.</p><Link className="button-primary mt-5" href="/products">Разгледай продуктите</Link></section> :
      <div className="space-y-4">{orders.map(order => {
        let lines: Array<{name:string;quantity:number;size?:string;color?:string;price:number}> = [];
        try { lines = JSON.parse(order.products); } catch {}
        return <Link href={"/account/orders/"+order.id} className="admin-order-card block transition-shadow hover:shadow-md" key={order.id} aria-label={"Отвори поръчка №"+order.id}>
          <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="admin-eyebrow">Поръчка №{order.id}</p><p className="font-semibold">{new Date(order.createdAt).toLocaleDateString("bg-BG")}</p></div>
            <span className="rounded-full border border-[#cbb99f] bg-[#f3eee6] px-3 py-1 text-sm">{order.status}</span></div>
          <div className="mt-4 space-y-2 text-sm">{lines.map((line,i)=><p key={i}>{line.name} × {line.quantity}{line.size ? ` · ${line.size}` : ""}{line.color ? ` · ${line.color}` : ""}</p>)}</div>
          <div className="mt-4 flex flex-wrap justify-between gap-3 border-t pt-4 text-sm"><span className="text-[#777168]">{order.courier} · {order.deliveryType} · {order.city}</span><strong>{order.total.toFixed(2)} €</strong></div><p className="mt-3 text-xs font-semibold text-[#8b7864]">Виж детайли и изпрати лична бележка →</p>
        </article>;
      })}</div>}
  </main>;
}
