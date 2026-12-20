"use client";

import { useEffect } from "react";

function navigateToCachedPageWhenOffline(event: MouseEvent) {
  if (
    navigator.onLine ||
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  ) {
    return;
  }

  const target = event.target;
  if (!(target instanceof Element)) return;
  const link = target.closest<HTMLAnchorElement>("a[href]");
  if (!link || link.target || link.hasAttribute("download")) return;

  const destination = new URL(link.href);
  if (
    destination.origin !== window.location.origin ||
    (destination.pathname === window.location.pathname &&
      destination.search === window.location.search &&
      destination.hash)
  ) {
    return;
  }

  event.preventDefault();
  event.stopPropagation();
  window.location.assign(destination.href);
}

export default function ServiceWorkerRegister() {
  useEffect(() => {
    document.addEventListener("click", navigateToCachedPageWhenOffline, true);
    if ("serviceWorker" in navigator) {
      void navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch((error) => {
        console.error("Could not register the app service worker.", error);
      });
    }
    return () => {
      document.removeEventListener("click", navigateToCachedPageWhenOffline, true);
    };
  }, []);

  return null;
}
