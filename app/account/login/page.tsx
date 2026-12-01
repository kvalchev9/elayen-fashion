"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function CustomerLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault(); setError(""); setBusy(true);
    try {
      const response = await fetch("/api/customer/login", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.error || "Входът не беше успешен.");
      router.replace("/account"); router.refresh();
    } catch (e) { setError(e instanceof Error ? e.message : "Възникна грешка."); }
    finally { setBusy(false); }
  }

  return <main className="admin-login-shell"><form onSubmit={submit} className="admin-login-card">
    <p className="admin-eyebrow">ELAYEN · Клиентски профил</p><h1>Добре дошъл</h1>
    <p className="mb-6 mt-2 text-sm">Влез в профила си, за да следиш поръчките.</p>
    <label className="admin-form-label" htmlFor="customer-email">Имейл</label>
    <input id="customer-email" required type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} />
    <label className="admin-form-label mt-4" htmlFor="customer-password">Парола</label>
    <input id="customer-password" required type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} />
    <div className="mt-2 text-right text-sm"><Link className="underline" href="/account/forgot-password">Забравена парола?</Link></div>
    {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
    <button className="button-primary mt-6 w-full" disabled={busy}>{busy ? "Влизане..." : "Вход"}</button>
    <p className="mt-5 text-center text-sm">Нямаш профил? <Link className="underline" href="/account/register">Регистрация</Link></p>
  </form></main>;
}
