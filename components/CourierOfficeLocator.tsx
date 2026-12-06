"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type Courier = "Еконт" | "Speedy";
type SelectedOffice = { courier: Courier; code: string; name: string; city: string; address: string };
type Props = { courier: Courier; onSelect: (office: SelectedOffice) => void };

function objectOf(value: unknown): Record<string, unknown> | null {
  if (typeof value === "string") {
    const source = value.trim();
    try {
      const parsed: unknown = JSON.parse(source);
      return parsed && typeof parsed === "object" && parsed !== null ? parsed as Record<string, unknown> : null;
    } catch {
      const start = source.indexOf("{");
      const end = source.lastIndexOf("}");
      if (start >= 0 && end > start) {
        try {
          const parsed: unknown = JSON.parse(source.slice(start, end + 1));
          return parsed && typeof parsed === "object" && parsed !== null ? parsed as Record<string, unknown> : null;
        } catch { return null; }
      }
      return null;
    }
  }
  return value && typeof value === "object" && value !== null ? value as Record<string, unknown> : null;
}
function str(value: unknown): string {
  return typeof value === "string" || typeof value === "number" ? String(value).trim() : "";
}
function pick(...values: unknown[]): string {
  return values.map(str).find(Boolean) ?? "";
}

function findOfficePayload(value: unknown, depth = 0): Record<string, unknown> | null {
  if (depth > 4) return null;
  const obj = objectOf(value);
  if (!obj) return null;
  const direct = obj.returnedOfficeJsonObject ?? obj.office ?? obj.selectedOffice ?? obj.officeData ?? obj.returnedOffice ?? obj.selected_office;
  if (direct !== undefined) {
    const found = findOfficePayload(direct, depth + 1);
    if (found) return found;
  }
  const name = pick(obj.name, obj.officeName, obj.nameOffice);
  const id = pick(obj.id, obj.officeId, obj.officeCode, obj.code, obj.siteId);
  if (name || id) return obj;
  for (const key of ["data", "payload", "message", "detail", "result", "selected", "officeInfo", "officeData", "returnedOfficeJsonObject"]) {
    if (obj[key] !== undefined) {
      const found = findOfficePayload(obj[key], depth + 1);
      if (found) return found;
    }
  }
  return null;
}

function normalizeOffice(value: unknown, courier: Courier): SelectedOffice | null {
  // Speedy's official v3 widget posts the selected office ID itself (number/string),
  // not an object. This is confirmed by its selectOffice(officeID) implementation.
  if (courier === "Speedy" && (typeof value === "number" || (typeof value === "string" && /^\\d+$/.test(value.trim())))) {
    const code = String(value).trim();
    return { courier, code, name: "Офис на Speedy", city: "", address: "" };
  }
  const obj = findOfficePayload(value);
  if (!obj) return null;
  const address = objectOf(obj.address) ?? {};
  const site = objectOf(address.site) ?? objectOf(address.city) ?? {};
  const city = pick(
    site.name, site.siteName, address.siteName, address.cityName,
    address.siteAddressString, obj.siteName, obj.city, obj.site
  );
  const fullAddress = pick(
    address.fullAddressString, address.fullAddress, address.address,
    address.localAddressString, obj.fullAddressString, obj.fullAddress,
    obj.addressText, typeof obj.address === "string" ? obj.address : ""
  );
  const name = pick(obj.name, obj.officeName, obj.nameOffice, obj.nameEn, obj.label);
  const code = pick(obj.id, obj.officeId, obj.officeCode, obj.code, obj.siteId);
  if (!name && !code && !fullAddress) return null;
  return {
    courier,
    code,
    name: name || (courier === "Еконт" ? "Офис на Еконт" : "Офис на Speedy"),
    city,
    address: fullAddress,
  };
}

export default function CourierOfficeLocator({ courier, onSelect }: Props) {
  const [office, setOffice] = useState<SelectedOffice | null>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const iframeUrl = useMemo(() => {
    if (courier === "Еконт") {
      const params = new URLSearchParams({ shopUrl: "https://elayen.eu", officeType: "office", lang: "bg" });
      return `https://officelocator.econt.com/?${params.toString()}`;
    }
    const params = new URLSearchParams({
      lang: "bg",
      selectOfficeButtonCaption: "Избери офис",
      officeType: "ALL",
      dropOff: "1",
      pickUp: "1",
    });
    return `https://services.speedy.bg/office_locator_widget_v3/office_locator.php?${params.toString()}`;
  }, [courier]);

  useEffect(() => {
    setOffice(null);
    const allowedOrigin = courier === "Еконт" ? "https://officelocator.econt.com" : "https://services.speedy.bg";
    function handleMessage(event: MessageEvent) {
      if (event.source !== iframeRef.current?.contentWindow) return;
      const validOrigin = event.origin === allowedOrigin ||
        (courier === "Speedy" && event.origin.endsWith(".speedy.bg"));
      if (!validOrigin) return;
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
      ) : (
        <p className="text-sm text-gray-500">Маркирай офис и натисни „Избери офис“ в картата на куриера.</p>
      )}
    </section>
  );
}
