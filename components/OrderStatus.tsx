"use client";

import { useState } from "react";

type Props = {
  id: number;
  currentStatus: string;
};

const statuses = ["Нова", "Обработва се", "Изпратена", "Завършена", "Отказана"];

function getStatusStyle(status: string) {
  switch (status) {
    case "Нова": return "bg-yellow-500 text-black";
    case "Обработва се": return "bg-blue-600 text-white";
    case "Изпратена": return "bg-purple-600 text-white";
    case "Завършена": return "bg-green-600 text-white";
    case "Отказана": return "bg-red-600 text-white";
    default: return "bg-black text-white";
  }
}

export default function OrderStatus({ id, currentStatus }: Props) {
  const [status, setStatus] = useState(currentStatus);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function changeStatus(event: React.ChangeEvent<HTMLSelectElement>) {
    const newStatus = event.target.value;
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/orders/status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status: newStatus }),
      });
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || "Статусът не беше променен.");
      }

      setStatus(newStatus);
      window.location.reload();
    } catch (changeError) {
      setError(changeError instanceof Error ? changeError.message : "Възникна грешка.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <select
        value={status}
        onChange={changeStatus}
        disabled={loading}
        className={"rounded-lg px-4 py-2 font-semibold " + getStatusStyle(status)}
      >
        {statuses.map((item) => (
          <option key={item} value={item} className="bg-black text-white">
            {item}
          </option>
        ))}
      </select>
      {error && <p role="alert" className="max-w-xs text-sm text-red-500">{error}</p>}
    </div>
  );
}
