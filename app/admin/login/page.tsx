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
    <main className="flex min-h-screen items-center justify-center px-6">
      <form onSubmit={handleLogin} className="w-full max-w-md rounded-xl border p-8">
        <h1 className="mb-6 text-3xl font-bold">Admin Login</h1>
        <input
          required
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="Парола"
          className="w-full rounded-lg border bg-white px-4 py-3 text-black"
        />
        {error && <p role="alert" className="mt-3 text-red-600">{error}</p>}
        <button
          type="submit"
          disabled={loading || password.length === 0}
          className="mt-6 w-full rounded-lg bg-black px-6 py-3 text-white disabled:opacity-50"
        >
          {loading ? "Влизане..." : "Вход"}
        </button>
      </form>
    </main>
  );
}
