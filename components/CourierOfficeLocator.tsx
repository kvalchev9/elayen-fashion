"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type Courier = "Еконт" | "Speedy";
type SelectedOffice = { courier: Courier; code: string; name: string; city: string; address: string };

type Props = {
  courier: Courier;
  onSelect: (office: SelectedOffice) => void;
};

function asObject(value: unknown): Record<string, unknown> | null {
  if (typeof value === "string") {
    try {
      const parsed: unknown = JSON.parse(value);
      return parsed && typeof parsed === "object" ? parsed as Record<string, unknown> : null;
    } catch {
      return null;
    }
  }
  return value && typeof value === "object" ? value as Record<string, unknown> : null;
}

function text(value: unknown): string {
  if (typeof value === "string" || typeof value === "number") return String(value);
  return "";
}

function firstText(...values: unknown[]): string {
  for (const value of values) {
    const result = text(value);
    if (result.trim()) return result.trim();
  }
  return "";
}

function normalizeOffice(message: unknown, courier: Courier): SelectedOffice | null {
  const raw = asObject(message);
  if (!raw) return null;

  // Speedy may send the returnedOfficeJsonObject as a JSON string inside
  // the postMessage payload; Econt sends an object in "office".
  const nested = asObject(
    raw.returnedOfficeJsonObject ??
    raw.office ??
    raw.data ??
    raw.payload ??
    raw.message
  );
  const candidate = nested ?? raw;
  const addressObject = asObject(candidate.address) ?? asObject(candidate.officeAddress) ?? {};
  const cityObject = asObject(addressObject.site) ?? asObject(addressObject.city) ?? {};

  const city = firstText(
    cityObject.name,
    cityObject.siteName,
    addressObject.siteName,
    addressObject.cityName,
    candidate.siteName,
    candidate.city,
    raw.siteName,
    raw.city
  );

  const address = firstText(
    addressObject.fullAddress,
    addressObject.address,
    addressObject.address1,
    candidate.fullAddress,
    candidate.addressText,
    typeof candidate.address === "string" ? candidate.address : "",
    candidate.addressNote
  );

  const name = firstText(
    candidate.name,
    candidate.officeName,
    candidate.nameOffice,
    candidate.nameEn,
    raw.officeName
  );
  const code = firstText(
    candidate.code,
    candidate.officeCode,
    candidate.id,
    candidate.siteId,
    candidate.officeId,
    raw.officeCode,
    raw.officeId
  );

  if (!name && !address && !code) return null;
  return {
    courier,
    code,
    name: name || (courier === "Еконт" ? "Офис на Еконт" : "Офис на Speedy"),
    city,
    address,
  };
}

export default function CourierOfficeLocator({ courier, onSelect }: Props) {
  const [office, setOffice] = useState<SelectedOffice | null>(null);
  const [manualName, setManualName] = useState("");
  const [manualCode, setManualCode] = useState("");
  const [manualCity, setManualCity] = useState("");
  const [manualAddress, setManualAddress] = useState("");
  const iframeRef = useRef<HTMLIFrameElement>(null);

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
    setManualName("");
    setManualCode("");
    setManualCity("");
    setManualAddress("");
    const allowedOrigin = courier === "Еконт"
      ? "https://officelocator.econt.com"
      : "https://services.speedy.bg";

    function handleMessage(event: MessageEvent) {
      if (event.origin !== allowedOrigin) return;
      if (iframeRef.current?.contentWindow && event.source !== iframeRef.current.contentWindow) return;

      const selected = normalizeOffice(event.data, courier);
      if (!selected) return;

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
        ref={iframeRef}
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
      ) : courier === "Speedy" ? (
        <div className="space-y-2 rounded-lg border border-amber-300 bg-amber-50 p-3">
          <p className="text-sm font-semibold text-amber-900">Потвърди избрания офис на Speedy</p>
          <p className="text-xs text-amber-800">Ако картата не изпрати автоматично избора, въведи данните на маркирания офис от информационния панел/списъка и натисни бутона.</p>
          <input value={manualName} onChange={(e) => setManualName(e.target.value)} placeholder="Име на офис / автомат" className="w-full rounded-md border bg-white px-3 py-2 text-sm text-black" />
          <input value={manualCode} onChange={(e) => setManualCode(e.target.value)} placeholder="Код на офис (напр. 9004)" className="w-full rounded-md border bg-white px-3 py-2 text-sm text-black" />
          <input value={manualCity} onChange={(e) => setManualCity(e.target.value)} placeholder="Град" className="w-full rounded-md border bg-white px-3 py-2 text-sm text-black" />
          <input value={manualAddress} onChange={(e) => setManualAddress(e.target.value)} placeholder="Адрес на офиса" className="w-full rounded-md border bg-white px-3 py-2 text-sm text-black" />
          <button type="button" disabled={!manualName.trim() || !manualCode.trim() || !manualCity.trim() || !manualAddress.trim()} onClick={() => {
            const selected = { courier: "Speedy" as const, name: manualName.trim(), code: manualCode.trim(), city: manualCity.trim(), address: manualAddress.trim() };
            setOffice(selected);
            onSelect(selected);
          }} className="w-full rounded-md bg-black px-4 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40">Потвърди този офис</button>
        </div>
      ) : (
        <p className="text-sm text-amber-700">След избора натиснете бутона за потвърждение в картата на куриера. Офисът трябва да се покаже тук, преди да изпратите поръчката.</p>
      )}
    </section>
  );
}
