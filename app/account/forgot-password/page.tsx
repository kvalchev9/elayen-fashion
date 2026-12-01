"use client";

import { useState } from "react";
import Link from "next/link";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault(); setError(""); setBusy(true);
    try {
      const response = await fetch("/api/customer/forgot-password", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.error || "Заявката не беше изпратена.");
      setSent(true);
    } catch (e) { setError(e instanceof Error ? e.message : "Възникна грешка."); }
    finally { setBusy(false); }
  }

  return <main className="admin-login-shell"><section className="admin-login-card">
    <p className="admin-eyebrow">ELAYEN · Възстановяване на достъп</p>
    <h1>Забравена парола?</h1>
    {sent ? <><p className="mt-4 text-sm">Ако има профил с този имейл, ще получиш инструкции за смяна на паролата. Провери и папка „Спам“.</p><Link className="button-primary mt-6 block w-full text-center" href="/account/login">Обратно към вход</Link></> :
    <form onSubmit={submit}>
      <p className="mb-6 mt-2 text-sm">Въведи имейла, с който си регистриран. Ще ти изпратим еднократен линк.</p>
      <label className="admin-form-label" htmlFor="reset-email">Имейл</label>
      <input id="reset-email" required type="email" autoComplete="email" maxLength={254} value={email} onChange={e=>setEmail(e.target.value)} />
      {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
      <button className="button-primary mt-6 w-full" disabled={busy}>{busy ? "Изпращане..." : "Изпрати линк"}</button>
      <p className="mt-5 text-center text-sm"><Link className="underline" href="/account/login">Обратно към вход</Link></p>
    </form>}
  </section></main>;
}
