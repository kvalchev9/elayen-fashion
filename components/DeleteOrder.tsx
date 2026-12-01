"use client";

import { useState } from "react";

type Props = { id: number };

export default function DeleteOrder({ id }: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function cancelOrder() {
    const confirmed = window.confirm(
      "Сигурен ли си, че искаш да откажеш тази поръчка? Наличностите ще бъдат възстановени.",
    );
    if (!confirmed) return;

    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/orders/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || "Поръчката не беше отказана.");
      }

      window.location.reload();
    } catch (cancelError) {
      setError(cancelError instanceof Error ? cancelError.message : "Възникна грешка.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-5">
      <button
        type="button"
        onClick={cancelOrder}
        disabled={loading}
        className="rounded-lg bg-red-600 px-5 py-2 text-white hover:bg-red-700 disabled:opacity-50"
      >
        {loading ? "Отказване..." : "Откажи поръчката"}
      </button>
      {error && <p role="alert" className="mt-2 text-sm text-red-500">{error}</p>}
    </div>
  );
}
