"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";

export function trackAnalyticsEvent(eventType: "add_to_cart" | "checkout_start", productId?: number) {
  if (typeof window === "undefined") return;
  fetch("/api/analytics/track", {
    method:"POST", headers:{"Content-Type":"application/json"},
    body:JSON.stringify({eventType,path:window.location.pathname,productId}),
    keepalive:true,
  }).catch(()=>{});
}

export default function VisitorTracker() {
  const pathname = usePathname();
  useEffect(() => {
    if (!pathname || pathname.startsWith("/admin") || pathname.startsWith("/api")) return;
    fetch("/api/analytics/track", {
      method:"POST", headers:{"Content-Type":"application/json"},
      body:JSON.stringify({eventType:"page_view",path:pathname,referrer:document.referrer,userAgent:navigator.userAgent}),
      keepalive:true,
    }).catch(()=>{});
  }, [pathname]);
  return null;
}
