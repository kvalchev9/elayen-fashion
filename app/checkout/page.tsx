"use client";

import { useCallback, useEffect, useState } from "react";
import CourierOfficeLocator from "@/components/CourierOfficeLocator";
import Link from "next/link";
import { useCart } from "@/context/CartContext";
import { trackAnalyticsEvent } from "@/components/VisitorTracker";

type OrderInfo = { id: number; total: number };
type SelectedOffice = { courier: "Еконт" | "Speedy"; code: string; name: string; city: string; address: string };

export default function CheckoutPage() {
  const { cart, clearCart } = useCart();
  const [orderInfo, setOrderInfo] = useState<OrderInfo | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [selectedOffice, setSelectedOffice] = useState<SelectedOffice | null>(null);

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    city: "",
    address: "",
    courier: "Еконт",
    deliveryType: "Офис",
  });

  const handleOfficeSelect = useCallback((office: SelectedOffice) => {
    setSelectedOffice(office);
    setForm((current) => ({
      ...current,
      city: office.city || current.city,
      address: [office.name, office.address, office.code ? "Код: " + office.code : ""].filter(Boolean).join(" — "),
    }));
  }, []);

  useEffect(() => { trackAnalyticsEvent("checkout_start"); }, []);

  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  function handleChange(
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
  ) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    if (name === "courier" || name === "deliveryType") setSelectedOffice(null);
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError("");

    if (cart.length === 0) {
      setError("Количката е празна.");
      return;
    }

    if (form.deliveryType === "Офис" && !selectedOffice) {
      setError("Моля, изберете офис от официалната карта на куриера.");
      return;
    }

    setSaving(true);
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, products: cart }),
      });
      const data = await response.json();

      if (!response.ok || !data.success || !data.order) {
        throw new Error(data.error || "Поръчката не беше изпратена.");
      }

      setOrderInfo({ id: data.order.id, total: data.order.total });
      clearCart();
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Възникна грешка при изпращане на поръчката.",
      );
    } finally {
      setSaving(false);
    }
  }

  if (orderInfo) {
    return (
      <main className="mx-auto max-w-4xl px-8 py-20 text-center">
        <h1 className="text-4xl font-bold">Благодарим за поръчката!</h1>
        <p className="mt-6 text-gray-500">Поръчка №{orderInfo.id} е записана успешно.</p>
        <p className="mt-2 text-gray-500">Обща сума: {orderInfo.total.toFixed(2)} €</p>
        <Link href="/products" className="mt-8 inline-block rounded-lg bg-white px-6 py-3 text-black">
          Към продуктите
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-8 py-16">
      <h1 className="mb-10 text-4xl font-bold">Завършване на поръчка</h1>
      <div className="grid gap-10 md:grid-cols-2">
        <form onSubmit={handleSubmit} className="space-y-5 rounded-xl border p-6">
          <h2 className="text-2xl font-bold">Данни за доставка</h2>

          <input required minLength={2} maxLength={120} name="name" value={form.name}
            onChange={handleChange} placeholder="Име и фамилия"
            className="w-full rounded-lg border bg-white px-4 py-3 text-black" />
          <input required type="email" maxLength={254} name="email" value={form.email}
            onChange={handleChange} placeholder="Email"
            className="w-full rounded-lg border bg-white px-4 py-3 text-black" />
          <input required minLength={5} maxLength={40} name="phone" value={form.phone}
            onChange={handleChange} placeholder="Телефон"
            className="w-full rounded-lg border bg-white px-4 py-3 text-black" />

          <select name="courier" value={form.courier} onChange={handleChange}
            className="w-full rounded-lg border bg-white px-4 py-3 text-black">
            <option value="Еконт">Еконт</option>
            <option value="Speedy">Speedy</option>
          </select>

          <select name="deliveryType" value={form.deliveryType} onChange={handleChange}
            className="w-full rounded-lg border bg-white px-4 py-3 text-black">
            <option value="Офис">До офис</option>
            <option value="Адрес">До адрес</option>
          </select>

          {form.deliveryType === "Офис" ? (
            <CourierOfficeLocator courier={form.courier as "Еконт" | "Speedy"} onSelect={handleOfficeSelect} />
          ) : (
            <>
              <input required minLength={2} maxLength={100} name="city" value={form.city}
                onChange={handleChange} placeholder="Град"
                className="w-full rounded-lg border bg-white px-4 py-3 text-black" />
              <textarea required minLength={2} maxLength={500} name="address" value={form.address}
                onChange={handleChange} placeholder="Пълен адрес за доставка"
                className="h-32 w-full rounded-lg border bg-white px-4 py-3 text-black" />
            </>
          )}
          {form.deliveryType === "Офис" && selectedOffice && (
            <p className="rounded-lg bg-[#f6f3ee] p-3 text-sm text-gray-800">
              Избран офис: {selectedOffice.name}{selectedOffice.city ? ", " + selectedOffice.city : ""}
            </p>
          )}

          {error && <p role="alert" className="rounded border border-red-500 p-3 text-red-600">{error}</p>}

          <button type="submit" disabled={saving || cart.length === 0}
            className="w-full rounded-lg bg-black px-6 py-3 text-white disabled:opacity-50">
            {saving ? "Изпращане..." : "Направи поръчка"}
          </button>
        </form>

        <div className="rounded-xl border p-6">
          <h2 className="mb-6 text-2xl font-bold">Обобщение</h2>
          {cart.map((item) => (
            <div key={item.id + "-" + item.size + "-" + item.color} className="mb-5 border-b pb-4">
              <div className="flex justify-between gap-4">
                <span>{item.name} × {item.quantity}</span>
                <span>{(item.price * item.quantity).toFixed(2)} €</span>
              </div>
              {item.size && <p className="text-gray-500">Размер: {item.size}</p>}
              {item.color && <p className="text-gray-500">Цвят: {item.color}</p>}
            </div>
          ))}
          <div className="mt-6 border-t pt-6">
            <p className="text-2xl font-bold">Общо: {total.toFixed(2)} €</p>
            <p className="mt-2 text-sm text-gray-500">Крайната сума се потвърждава от сървъра при поръчка.</p>
          </div>
        </div>
      </div>
    </main>
  );
}
