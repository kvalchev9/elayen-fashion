"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Props = { id: number; name: string };

export default function DeleteCustomerButton({ id, name }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function removeCustomer() {
    const confirmed = window.confirm(
      `Да изтрия ли регистрацията на ${name}? Клиентският профил и личните бележки към него ще бъдат изтрити. Историческите поръчки ще останат в системата, но няма да са свързани с профила.`
    );
    if (!confirmed) return;

    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/customers/${id}`, { method: "DELETE" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.success) {
        throw new Error(data.error || "Неуспешно изтриване на клиента.");
      }
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Възникна грешка.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
      <button
        type="button"
        onClick={removeCustomer}
        disabled={busy}
        className="inline-flex min-h-10 items-center justify-center border border-[#d8bdb5] px-4 text-xs font-bold uppercase tracking-[.1em] text-[#925c50] transition hover:bg-[#f8efec] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {busy ? "Изтриване..." : "Изтрий регистрацията"}
      </button>
      {error && <p role="alert" className="max-w-xs text-xs text-red-700">{error}</p>}
    </div>
  );
}
