"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function DeleteProductButton({ id }: { id: number }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function removeProduct() {
    const confirmed = window.confirm("Сигурен ли си, че искаш да изтриеш продукта?");
    if (!confirmed) return;

    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/products/" + id, { method: "DELETE" });
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || "Продуктът не беше изтрит.");
      }

      router.refresh();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Възникна грешка.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={removeProduct}
        disabled={loading}
        className="mt-4 rounded bg-red-600 px-4 py-2 text-white disabled:opacity-50"
      >
        {loading ? "Изтриване..." : "Изтрий"}
      </button>
      {error && <p role="alert" className="mt-2 text-sm text-red-500">{error}</p>}
    </div>
  );
}
