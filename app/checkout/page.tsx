"use client";

import { useState } from "react";
import Link from "next/link";
import { useCart } from "@/context/CartContext";

export default function CheckoutPage() {
  const { cart, clearCart } = useCart();
  const [success, setSuccess] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [emailNotice, setEmailNotice] = useState("");

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    city: "",
    address: "",
    courier: "Еконт",
    deliveryType: "Офис",
  });

  const total = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  function handleChange(
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (cart.length === 0) {
      setError("Количката е празна.");
      return;
    }

    setIsSubmitting(true);
    setError("");

    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, products: cart, total }),
      });
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Поръчката не беше записана. Опитайте отново.");
      }

      clearCart();
      setEmailNotice(
        data.emails?.confirmationSent
          ? `Изпратихме потвърждение на ${form.email}. Проверете и папка „Спам“, ако не го виждате.`
          : `Поръчката е записана успешно, но потвърждението по имейл временно не беше изпратено. Номер на поръчката: #${data.order?.id ?? ""}.`
      );
      setSuccess(true);
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Възникна грешка. Опитайте отново."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (success) {
    return (
      <main className="mx-auto max-w-4xl px-8 py-20 text-center">
        <h1 className="text-4xl font-bold">Благодарим за поръчката!</h1>
        <p className="mt-6 text-gray-500">
          Поръчката е записана успешно. {emailNotice}
        </p>
        <Link
          href="/products"
          className="mt-8 inline-block rounded-lg bg-black px-6 py-3 text-white"
        >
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

          <input required name="name" value={form.name} onChange={handleChange}
            placeholder="Име и фамилия"
            className="w-full rounded-lg border bg-white px-4 py-3 text-black" />
          <input required type="email" name="email" value={form.email} onChange={handleChange}
            placeholder="Email"
            className="w-full rounded-lg border bg-white px-4 py-3 text-black" />
          <input required name="phone" value={form.phone} onChange={handleChange}
            placeholder="Телефон"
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

          <input required name="city" value={form.city} onChange={handleChange}
            placeholder="Град"
            className="w-full rounded-lg border bg-white px-4 py-3 text-black" />
          <textarea required name="address" value={form.address} onChange={handleChange}
            placeholder="Офис или адрес"
            className="h-32 w-full rounded-lg border bg-white px-4 py-3 text-black" />

          {error && (
            <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {error}
            </p>
          )}

          <button type="submit" disabled={isSubmitting}
            className="w-full rounded-lg bg-black px-6 py-3 text-white disabled:cursor-not-allowed disabled:opacity-60">
            {isSubmitting ? "Изпращане..." : "Направи поръчка"}
          </button>
        </form>

        <div className="rounded-xl border p-6">
          <h2 className="mb-6 text-2xl font-bold">Обобщение</h2>
          {cart.map((item) => (
            <div key={`${item.id}-${item.size}-${item.color}`}
              className="mb-5 border-b pb-4">
              <div className="flex justify-between">
                <span>{item.name} × {item.quantity}</span>
                <span>{(item.price * item.quantity).toFixed(2)} €</span>
              </div>
              {item.size && <p className="text-gray-500">Размер: {item.size}</p>}
              {item.color && <p className="text-gray-500">Цвят: {item.color}</p>}
            </div>
          ))}
          <div className="mt-6 border-t pt-6">
            <p className="text-2xl font-bold">Общо: {total.toFixed(2)} €</p>
          </div>
        </div>
      </div>
    </main>
  );
}
