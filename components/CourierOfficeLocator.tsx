"use client";

import { useEffect, useMemo, useState } from "react";

type Courier = "Еконт" | "Speedy";
type SelectedOffice = { courier: Courier; code: string; name: string; city: string; address: string };

type Props = {
  courier: Courier;
  onSelect: (office: SelectedOffice) => void;
};

function text(value: unknown): string {
  return typeof value === "string" || typeof value === "number" ? String(value) : "";
}

export default function CourierOfficeLocator({ courier, onSelect }: Props) {
  const [office, setOffice] = useState<SelectedOffice | null>(null);

  const iframeUrl = useMemo(() => {
    if (courier === "Еконт") {
      const params = new URLSearchParams({
        shopUrl: "https://elayen.eu",
        officeType: "office",
        lang: "bg",
      });
      return `https://officelocator.econt.com/?${params.toString()}`;
    }
    return "https://services.speedy.bg/office_locator_widget_v3/office_locator.php?lang=bg";
  }, [courier]);

  useEffect(() => {
    setOffice(null);
    const allowedOrigins = courier === "Еконт"
      ? new Set(["https://officelocator.econt.com"])
      : new Set(["https://services.speedy.bg"]);

    function handleMessage(event: MessageEvent) {
      if (!allowedOrigins.has(event.origin)) return;
      const raw = event.data as Record<string, unknown> | null;
      if (!raw || typeof raw !== "object") return;

      // Econt sends { office: { id, code, name, address: { city, fullAddress } } }.
      // Speedy widget versions may return returnedOfficeJsonObject or office.
      const candidate = (raw.office ?? raw.returnedOfficeJsonObject ?? raw) as Record<string, unknown>;
      if (!candidate || typeof candidate !== "object") return;

      const addressData = candidate.address && typeof candidate.address === "object"
        ? candidate.address as Record<string, unknown>
        : {};
      const cityData = addressData.city && typeof addressData.city === "object"
        ? addressData.city as Record<string, unknown>
        : {};
      const city = text(cityData.name ?? candidate.city ?? raw.city_name);
      const address = text(addressData.fullAddress ?? candidate.fullAddress ?? candidate.addressText ?? candidate.address);
      const name = text(candidate.name ?? candidate.officeName ?? candidate.nameOffice);
      const code = text(candidate.code ?? candidate.officeCode ?? candidate.id ?? candidate.siteId);

      if (!name && !address) return;
      const selected: SelectedOffice = {
        courier,
        code,
        name: name || (courier === "Еконт" ? "Офис на Еконт" : "Офис на Speedy"),
        city,
        address,
      };
      setOffice(selected);
      onSelect(selected);
    }

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [courier, onSelect]);

  return (
    <section className="space-y-3 rounded-xl border border-[#e7e0d5] p-4">
      <div>
        <h3 className="font-semibold">Избери офис на {courier}</h3>
        <p className="mt-1 text-sm text-gray-500">Избери реален офис от официалния локатор на куриера.</p>
      </div>
      <iframe
        title={`Офиси на ${courier}`}
        src={iframeUrl}
        allow="geolocation"
        className="h-[560px] w-full rounded-lg border-0"
        loading="lazy"
      />
      {office ? (
        <div className="rounded-lg bg-[#f6f3ee] p-3 text-sm">
          <p className="font-semibold">Избран офис: {office.name}</p>
          {office.city && <p>{office.city}</p>}
          {office.address && <p>{office.address}</p>}
          {office.code && <p className="text-xs text-gray-500">Код: {office.code}</p>}
        </div>
      ) : (
        <p className="text-sm text-amber-700">След избора в картата, проверете дали избраният офис се показва тук. Ако не се върне автоматично от локатора, не изпращайте поръчката преди да се потвърди.</p>
      )}
    </section>
  );
}
