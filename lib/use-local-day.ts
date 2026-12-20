"use client";

import { useSyncExternalStore } from "react";
import { getLocalDateKey } from "./reading-plan";

function subscribe(callback: () => void) {
  const timer = window.setInterval(callback, 30_000);
  window.addEventListener("focus", callback);
  document.addEventListener("visibilitychange", callback);
  return () => {
    window.clearInterval(timer);
    window.removeEventListener("focus", callback);
    document.removeEventListener("visibilitychange", callback);
  };
}

export function useLocalDay() {
  return useSyncExternalStore(subscribe, () => getLocalDateKey(new Date()), () => "");
}
