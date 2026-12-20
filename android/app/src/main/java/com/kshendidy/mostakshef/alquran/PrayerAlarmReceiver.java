package com.kshendidy.mostakshef.alquran;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.util.Log;

public final class PrayerAlarmReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        if (!PrayerAlarmScheduler.isEnabled(context)) return;
        try {
            PrayerAlarmScheduler.reschedule(context);
        } catch (RuntimeException error) {
            Log.e("PrayerAlarm", "Could not schedule the next prayer", error);
            AdhanPlaybackService.showSchedulingError(context);
        }
        long scheduled = intent.getLongExtra(PrayerAlarmScheduler.EXTRA_TIME, 0);
        long delay = System.currentTimeMillis() - scheduled;
        if (scheduled <= 0 || delay < -60000 || delay > 15 * 60 * 1000L) {
            Log.e("PrayerAlarm", "Prayer alarm arrived outside its playback window");
            AdhanPlaybackService.showMissedAlarm(context);
            return;
        }
        Intent playback = new Intent(context, AdhanPlaybackService.class)
                .putExtra(PrayerAlarmScheduler.EXTRA_PRAYER,
                        intent.getStringExtra(PrayerAlarmScheduler.EXTRA_PRAYER));
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                context.startForegroundService(playback);
            } else {
                context.startService(playback);
            }
        } catch (RuntimeException error) {
            Log.e("PrayerAlarm", "Could not start Adhan playback", error);
            AdhanPlaybackService.showPlaybackError(context);
        }
    }
}
