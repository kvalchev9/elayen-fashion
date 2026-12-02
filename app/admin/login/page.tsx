"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AdminLoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Грешна парола.");
      }

      router.replace("/admin/orders");
      router.refresh();
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : "Неуспешен вход.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="admin-login-shell">
      <form onSubmit={handleLogin} className="admin-login-card">
        <p className="admin-eyebrow">ELAYEN · Защитен достъп</p>
        <h1>Добре дошли</h1>
        <p className="mb-7 mt-2 text-sm">Влезте в административния панел.</p>
        <label htmlFor="admin-password" className="mb-2 block text-xs font-bold uppercase tracking-[.12em] text-[#625b52]">
          Администраторска парола
        </label>
        <input
          id="admin-password"
          required
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="Въведете паролата"
        />
        {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
        <button
          type="submit"
          disabled={loading || password.length === 0}
          className="button-primary mt-6 w-full disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Влизане..." : "Вход в администрацията"}
        </button>
      </form>
    </main>
  );
}