package com.kshendidy.mostakshef.alquran;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import java.util.TimeZone;

final class PrayerAlarmScheduler {
    private static final String PREFERENCES = "native_prayer_alarms";
    private static final String ENABLED = "enabled";
    private static final String LATITUDE = "latitude";
    private static final String LONGITUDE = "longitude";
    static final String EXTRA_PRAYER = "prayer";
    static final String EXTRA_TIME = "scheduled_time";

    private static SharedPreferences preferences(Context context) {
        return context.getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE);
    }

    static boolean isEnabled(Context context) {
        return preferences(context).getBoolean(ENABLED, false);
    }

    static boolean canSchedule(Context context) {
        AlarmManager manager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        return Build.VERSION.SDK_INT < Build.VERSION_CODES.S || manager.canScheduleExactAlarms();
    }

    static PrayerSchedule.NextPrayer enable(Context context, double latitude, double longitude) {
        PrayerSchedule.NextPrayer next = PrayerSchedule.next(
                latitude, longitude, System.currentTimeMillis(), TimeZone.getDefault());
        if (!canSchedule(context)) throw new IllegalStateException("Exact alarm access is required");
        preferences(context).edit()
                .putBoolean(ENABLED, true)
                .putString(LATITUDE, Double.toString(latitude))
                .putString(LONGITUDE, Double.toString(longitude))
                .apply();
        try {
            setAlarm(context, next);
        } catch (RuntimeException error) {
            preferences(context).edit().remove(ENABLED).remove(LATITUDE).remove(LONGITUDE).apply();
            throw error;
        }
        return next;
    }

    static PrayerSchedule.NextPrayer reschedule(Context context) {
        SharedPreferences saved = preferences(context);
        if (!saved.getBoolean(ENABLED, false)) return null;
        if (!canSchedule(context)) throw new IllegalStateException("Exact alarm access is required");
        String latitude = saved.getString(LATITUDE, null);
        String longitude = saved.getString(LONGITUDE, null);
        if (latitude == null || longitude == null) {
            throw new IllegalStateException("Saved prayer location is missing");
        }
        PrayerSchedule.NextPrayer next = PrayerSchedule.next(
                Double.parseDouble(latitude), Double.parseDouble(longitude),
                System.currentTimeMillis(), TimeZone.getDefault());
        setAlarm(context, next);
        return next;
    }

    private static void setAlarm(Context context, PrayerSchedule.NextPrayer next) {
        Intent intent = new Intent(context, PrayerAlarmReceiver.class)
                .putExtra(EXTRA_PRAYER, next.name)
                .putExtra(EXTRA_TIME, next.timeMillis);
        PendingIntent pending = PendingIntent.getBroadcast(context, 0, intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        AlarmManager manager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        manager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next.timeMillis, pending);
    }

    static void disable(Context context) {
        preferences(context).edit().remove(ENABLED).remove(LATITUDE).remove(LONGITUDE).apply();
        PendingIntent pending = PendingIntent.getBroadcast(context, 0,
                new Intent(context, PrayerAlarmReceiver.class),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        ((AlarmManager) context.getSystemService(Context.ALARM_SERVICE)).cancel(pending);
        pending.cancel();
    }
}
