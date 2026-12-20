import "server-only";

import { sendNotification, setVapidDetails } from "web-push";
import {
  getAlertRedis, getVapidConfig, parseBrowserPushSubscription, PrayerAlertError,
  subscriptionId, webPushStatus, type BrowserPushSubscription, type PrayerLanguage,
} from "./prayer-alerts";
import { nextAdhkarReminder } from "./adhkar-schedule";

type AdhkarSubscription = {
  subscription: BrowserPushSubscription;
  timezone: string;
  language: PrayerLanguage;
  period: "morning" | "evening";
  due: number;
};

const dueSet = "adhkar-alerts:due";
const key = (id: string) => `adhkar-alerts:subscription:${id}`;

export function parseAdhkarSettings(value: unknown): Pick<AdhkarSubscription, "subscription" | "timezone" | "language"> {
  if (typeof value !== "object" || value === null || !("subscription" in value) || !("timezone" in value) || !("language" in value)) {
    throw new PrayerAlertError("Invalid adhkar reminder settings.", 400);
  }
  const subscription = parseBrowserPushSubscription(value.subscription);
  const { timezone, language } = value;
  if (typeof timezone !== "string" || timezone.length > 100 || (language !== "ar" && language !== "en")) {
    throw new PrayerAlertError("Invalid adhkar reminder settings.", 400);
  }
  try {
    new Intl.DateTimeFormat("en", { timeZone: timezone }).format();
  } catch {
    throw new PrayerAlertError("Invalid time zone.", 400);
  }
  return { subscription, timezone, language };
}

export async function saveAdhkarSubscription(settings: ReturnType<typeof parseAdhkarSettings>) {
  getVapidConfig();
  const redis = getAlertRedis();
  const id = subscriptionId(settings.subscription.endpoint);
  const next = nextAdhkarReminder(new Date(), settings.timezone);
  const stored: AdhkarSubscription = { ...settings, period: next.period, due: next.timestamp };
  await redis.eval(
    `redis.call("SET", KEYS[1], ARGV[1])
     redis.call("ZADD", KEYS[2], ARGV[2], ARGV[3])`,
    [key(id), dueSet], [JSON.stringify(stored), next.timestamp, id],
  );
}

export async function hasAdhkarSubscription(endpoint: string) {
  return Boolean(await getAlertRedis().get(key(subscriptionId(endpoint))));
}

export async function deleteAdhkarSubscription(endpoint: string) {
  const redis = getAlertRedis();
  const id = subscriptionId(endpoint);
  await redis.eval(
    `redis.call("DEL", KEYS[1])
     redis.call("ZREM", KEYS[2], ARGV[1])`,
    [key(id), dueSet], [id],
  );
}

export async function processAdhkarAlertQueue() {
  const redis = getAlertRedis();
  const lock = await redis.set("adhkar-alerts:cron-lock", "locked", { nx: true, ex: 55 });
  if (lock !== "OK") return { skipped: true, sent: 0 };
  const vapid = getVapidConfig();
  setVapidDetails(vapid.subject, vapid.publicKey, vapid.privateKey);
  const now = Math.floor(Date.now() / 1000);
  const ids = await redis.zrange<string[]>(dueSet, "-inf", now, { byScore: true, offset: 0, count: 100 });
  let sent = 0;
  for (const id of ids) {
    const stored = await redis.get<AdhkarSubscription>(key(id));
    if (!stored) {
      await redis.eval(
        `if redis.call("EXISTS", KEYS[1]) == 0 then redis.call("ZREM", KEYS[2], ARGV[1]) end`,
        [key(id), dueSet], [id],
      );
      continue;
    }
    if (stored.due > now) continue;
    if (now - stored.due <= 600) {
      const morning = stored.period === "morning";
      const title = stored.language === "ar"
        ? (morning ? "أذكار الصباح" : "أذكار المساء")
        : (morning ? "Morning adhkar" : "Evening adhkar");
      try {
        await sendNotification(stored.subscription, JSON.stringify({
          title,
          body: stored.language === "ar" ? "حان وقت الأذكار." : "Take a moment for remembrance.",
          url: `/azkar#${stored.period}-heading`,
          tag: `adhkar-${stored.period}-${stored.due}`,
        }), { TTL: 600 });
        sent += 1;
      } catch (error) {
        const status = webPushStatus(error);
        if (status === 404 || status === 410) {
          await redis.eval(
            `if redis.call("GET", KEYS[1]) == ARGV[1] then
               redis.call("DEL", KEYS[1])
               redis.call("ZREM", KEYS[2], ARGV[2])
             end`,
            [key(id), dueSet], [JSON.stringify(stored), id],
          );
        } else {
          console.error("Adhkar push delivery failed.", { status, subscriptionId: id });
        }
        continue;
      }
    }
    const next = nextAdhkarReminder(new Date(now * 1000), stored.timezone);
    await redis.eval(
      `if redis.call("GET", KEYS[1]) == ARGV[1] then
         redis.call("SET", KEYS[1], ARGV[2])
         redis.call("ZADD", KEYS[2], ARGV[3], ARGV[4])
       end`,
      [key(id), dueSet],
      [JSON.stringify(stored), JSON.stringify({ ...stored, due: next.timestamp, period: next.period }), next.timestamp, id],
    );
  }
  return { skipped: false, sent, processed: ids.length };
}
