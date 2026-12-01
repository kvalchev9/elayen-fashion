"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault(); setError(""); setBusy(true);
    try {
      const response = await fetch("/api/customer/register", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.error || "Регистрацията не беше успешна.");
      router.replace("/account"); router.refresh();
    } catch (e) { setError(e instanceof Error ? e.message : "Възникна грешка."); }
    finally { setBusy(false); }
  }

  return <main className="admin-login-shell"><form onSubmit={submit} className="admin-login-card">
    <p className="admin-eyebrow">ELAYEN · Клиентски профил</p><h1>Създай профил</h1>
    <p className="mb-6 mt-2 text-sm">Следи поръчките си и преглеждай историята на покупките.</p>
    <label className="admin-form-label" htmlFor="register-name">Име</label>
    <input id="register-name" required minLength={2} maxLength={120} autoComplete="name" value={name} onChange={e=>setName(e.target.value)} />
    <label className="admin-form-label mt-4" htmlFor="register-email">Имейл</label>
    <input id="register-email" required type="email" autoComplete="email" maxLength={254} value={email} onChange={e=>setEmail(e.target.value)} />
    <label className="admin-form-label mt-4" htmlFor="register-password">Парола</label>
    <input id="register-password" required type="password" autoComplete="new-password" minLength={10} maxLength={128} value={password} onChange={e=>setPassword(e.target.value)} />
    <p className="mt-2 text-xs text-[#777168]">Минимум 10 символа. Потвърждение по имейл засега не се изисква.</p>
    {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
    <button className="button-primary mt-6 w-full" disabled={busy}>{busy ? "Създаване..." : "Регистрация"}</button>
    <p className="mt-5 text-center text-sm">Вече имаш профил? <Link className="underline" href="/account/login">Вход</Link></p>
  </form></main>;
}
