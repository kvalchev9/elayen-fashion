"use client";

import { useEffect } from "react";

export default function MarkOrdersRead() {
  useEffect(() => {
    fetch("/api/admin/orders/notifications", {
      method: "POST",
      cache: "no-store",
    }).catch(() => {
      // The next visit can retry marking orders as read.
    });
  }, []);

  return null;
}
