"use client";
import { useEffect } from "react";

export function RetireServiceWorker() {
  useEffect(() => {
    // The old Vite worker cached arbitrary GET responses. Retire only that
    // registration so Next page data, previews and account data stay private.
    if (!("serviceWorker" in navigator)) return;
    void navigator.serviceWorker.getRegistrations().then(async registrations => {
      for (const registration of registrations) {
        const script = registration.active?.scriptURL;
        if (script && new URL(script).origin === location.origin && new URL(script).pathname === "/sw.js") {
          await registration.update().catch(() => {});
          await registration.unregister();
        }
      }
      if ("caches" in window) {
        const keys = await caches.keys();
        await Promise.all(keys.filter(key => key.startsWith("gathos-landing-")).map(key => caches.delete(key)));
      }
    }).catch(() => {});
  }, []);
  return null;
}
