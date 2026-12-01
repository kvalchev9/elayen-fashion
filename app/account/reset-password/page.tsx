"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => { setToken(new URLSearchParams(window.location.search).get("token") || ""); }, []);

  async function submit(event: React.FormEvent) {
    event.preventDefault(); setError("");
    if (password !== confirm) { setError("Паролите не съвпадат."); return; }
    setBusy(true);
    try {
      const response = await fetch("/api/customer/reset-password", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.error || "Линкът е невалиден или е изтекъл.");
      setDone(true);
      window.setTimeout(() => router.replace("/account/login"), 1800);
    } catch (e) { setError(e instanceof Error ? e.message : "Възникна грешка."); }
    finally { setBusy(false); }
  }

  return <main className="admin-login-shell"><section className="admin-login-card">
    <p className="admin-eyebrow">ELAYEN · Нова парола</p><h1>Смени паролата</h1>
    {done ? <p className="mt-4 text-sm">Паролата е сменена успешно. Пренасочваме те към входа...</p> :
    !token ? <><p className="mt-4 text-sm">Липсва код за възстановяване. Заяви нов линк.</p><Link className="button-primary mt-6 block text-center" href="/account/forgot-password">Заяви линк</Link></> :
    <form onSubmit={submit}>
      <p className="mb-5 mt-2 text-sm">Избери нова парола с поне 10 символа.</p>
      <label className="admin-form-label" htmlFor="new-password">Нова парола</label>
      <input id="new-password" required type="password" minLength={10} maxLength={128} autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)} />
      <label className="admin-form-label mt-4" htmlFor="confirm-password">Повтори паролата</label>
      <input id="confirm-password" required type="password" minLength={10} maxLength={128} autoComplete="new-password" value={confirm} onChange={e=>setConfirm(e.target.value)} />
      {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
      <button className="button-primary mt-6 w-full" disabled={busy}>{busy ? "Запазване..." : "Запази новата парола"}</button>
    </form>}
  </section></main>;
}
