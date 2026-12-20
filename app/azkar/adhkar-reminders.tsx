"use client";

import { useEffect, useState } from "react";
import { useAppSetting } from "@/lib/app-settings";

function applicationKey(value: string) {
  const padded = (value + "=".repeat((4 - value.length % 4) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(padded), (character) => character.charCodeAt(0)).buffer;
}

async function requestJson(method: "POST" | "DELETE", body: object) {
  const response = await fetch("/api/adhkar-alerts", {
    method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  const result: unknown = await response.json();
  if (!response.ok) {
    const message = typeof result === "object" && result !== null && "error" in result && typeof result.error === "string" ? result.error : "Could not update reminders.";
    throw new Error(message);
  }
  return result;
}

export default function AdhkarReminders() {
  const [language] = useAppSetting("language");
  const arabic = language === "ar";
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    async function check() {
      try {
        if (!window.isSecureContext || !("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
          throw new Error(arabic ? "الإشعارات غير مدعومة في هذا المتصفح." : "Push notifications are not supported in this browser.");
        }
        const registration = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
        const subscription = await registration.pushManager.getSubscription();
        if (!subscription) {
          if (active) setEnabled(false);
          return;
        }
        const status = await requestJson("POST", { action: "status", endpoint: subscription.endpoint });
        if (typeof status !== "object" || status === null || !("enabled" in status) || typeof status.enabled !== "boolean") {
          throw new Error("Unexpected reminder status.");
        }
        if (status.enabled) {
          await requestJson("POST", { subscription: subscription.toJSON(), timezone: Intl.DateTimeFormat().resolvedOptions().timeZone, language });
        }
        if (active) setEnabled(status.enabled);
      } catch (reason) {
        console.error("Could not check adhkar reminders.", reason);
        if (active) setError(arabic ? "تعذّر فحص إعدادات تذكير الأذكار." : "Could not check adhkar reminder settings.");
      } finally {
        if (active) setBusy(false);
      }
    }
    void check();
    return () => { active = false; };
  }, [arabic, language]);

  async function toggle() {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      if (!window.isSecureContext || !("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        throw new Error(arabic ? "الإشعارات غير مدعومة في هذا المتصفح." : "Push notifications are not supported in this browser.");
      }
      if (!enabled) {
        if (/iPhone|iPad|iPod/i.test(navigator.userAgent) && !window.matchMedia("(display-mode: standalone)").matches) {
          throw new Error(arabic ? "أضف الموقع إلى الشاشة الرئيسية لتفعيل الإشعارات." : "Add this site to your Home Screen to enable push notifications.");
        }
        if (Notification.permission === "denied") throw new Error(arabic ? "إذن الإشعارات محظور في إعدادات المتصفح." : "Notifications are blocked in browser settings.");
        const permission = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
        if (permission !== "granted") throw new Error(arabic ? "لم يتم منح إذن الإشعارات." : "Notification permission was not granted.");
      }
      const registration = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
      let subscription = await registration.pushManager.getSubscription();
      if (enabled) {
        if (!subscription) throw new Error(arabic ? "اشتراك الإشعارات غير موجود." : "The notification subscription is missing.");
        const result = await requestJson("DELETE", { endpoint: subscription.endpoint });
        if (!(typeof result === "object" && result !== null && "subscriptionInUse" in result && result.subscriptionInUse === true)) await subscription.unsubscribe();
        setEnabled(false);
        setMessage(arabic ? "توقفت تذكيرات الأذكار." : "Adhkar reminders are disabled.");
        return;
      }
      const keyResponse = await fetch("/api/prayer-alerts/vapid-key");
      const key: unknown = await keyResponse.json();
      if (!keyResponse.ok || typeof key !== "object" || key === null || !("publicKey" in key) || typeof key.publicKey !== "string") {
        throw new Error(arabic ? "خدمة الإشعارات غير مهيأة على الخادم." : "The notification service is not configured.");
      }
      subscription ??= await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: applicationKey(key.publicKey) });
      await requestJson("POST", { subscription: subscription.toJSON(), timezone: Intl.DateTimeFormat().resolvedOptions().timeZone, language });
      setEnabled(true);
      setMessage(arabic ? "تم تفعيل تذكيري الصباح والمساء." : "Morning and evening reminders are enabled.");
    } catch (reason) {
      console.error("Could not update adhkar reminders.", reason);
      setError(reason instanceof Error ? reason.message : (arabic ? "تعذّر تحديث التذكيرات." : "Could not update reminders."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="adhkar-reminder-panel" dir={arabic ? "rtl" : "ltr"} lang={language}>
      <div>
        <h2>{arabic ? "تذكيرات الأذكار" : "Adhkar reminders"}</h2>
        <p>{arabic ? "تذكيران اختياريان يوميًا في ٧ صباحًا و٦ مساءً حسب المنطقة الزمنية لهذا الجهاز، حتى عند إغلاق الصفحة. قد تتأخر الإشعارات بحسب المتصفح والجهاز." : "Optional daily reminders at 7:00 AM and 6:00 PM in this device’s time zone, even when the page is closed. Delivery may be delayed by your browser or device."}</p>
        <p>{arabic ? "عند السفر، افتح هذه الصفحة لتحديث المنطقة الزمنية. على iPhone وiPad أضف الموقع إلى الشاشة الرئيسية." : "After changing time zones, open this page to update the schedule. On iPhone and iPad, add the site to your Home Screen."}</p>
        <p>{arabic ? "عند التفعيل، يُحفظ اشتراك الإشعارات والمنطقة الزمنية واللغة على الخادم حتى توقف التذكيرات." : "When enabled, your push subscription, time zone and language are stored on the server until you disable reminders."}</p>
      </div>
      <button type="button" disabled={busy} onClick={() => void toggle()} aria-pressed={enabled}>
        {busy ? (arabic ? "جارٍ التحقق…" : "Checking…") : enabled ? (arabic ? "إيقاف التذكيرات" : "Disable reminders") : (arabic ? "تفعيل التذكيرات" : "Enable reminders")}
      </button>
      {message && <p role="status">{message}</p>}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
