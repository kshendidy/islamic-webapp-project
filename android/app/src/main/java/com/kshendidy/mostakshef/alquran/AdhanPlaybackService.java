package com.kshendidy.mostakshef.alquran;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.res.AssetFileDescriptor;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;
import android.util.Log;

import java.io.IOException;

public final class AdhanPlaybackService extends Service {
    private static final String PLAYBACK_CHANNEL = "adhan_playback";
    private static final String ERROR_CHANNEL = "prayer_alarm_errors";
    private static final String STOP = "com.kshendidy.mostakshef.alquran.STOP_ADHAN";
    private static final int PLAYBACK_NOTIFICATION = 401;
    private static final int ERROR_NOTIFICATION = 402;
    private MediaPlayer player;
    private AudioManager audioManager;
    private boolean hasAudioFocus;
    private final AudioManager.OnAudioFocusChangeListener focusListener = change -> {
        if (change == AudioManager.AUDIOFOCUS_LOSS
                || change == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT) {
            stopSelf();
        }
    };

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && STOP.equals(intent.getAction())) {
            stopSelf();
            return START_NOT_STICKY;
        }
        createChannels(this);
        startForeground(PLAYBACK_NOTIFICATION, playbackNotification());
        releasePlayer();
        audioManager = (AudioManager) getSystemService(AUDIO_SERVICE);
        if (audioManager.requestAudioFocus(focusListener, AudioManager.STREAM_ALARM,
                AudioManager.AUDIOFOCUS_GAIN_TRANSIENT) != AudioManager.AUDIOFOCUS_REQUEST_GRANTED) {
            Log.e("AdhanPlayback", "Audio focus was denied");
            showPlaybackError(this);
            stopSelf();
            return START_NOT_STICKY;
        }
        hasAudioFocus = true;
        try (AssetFileDescriptor audio = getResources().openRawResourceFd(R.raw.adhan_makkah)) {
            if (audio == null) throw new IOException("Adhan audio resource is unavailable");
            player = new MediaPlayer();
            player.setAudioAttributes(new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_ALARM)
                    .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                    .build());
            player.setWakeMode(this, PowerManager.PARTIAL_WAKE_LOCK);
            player.setDataSource(audio.getFileDescriptor(), audio.getStartOffset(), audio.getLength());
            player.setOnPreparedListener(MediaPlayer::start);
            player.setOnCompletionListener(ignored -> stopSelf());
            player.setOnErrorListener((ignored, what, extra) -> {
                Log.e("AdhanPlayback", "Playback failed: " + what + ", " + extra);
                showPlaybackError(this);
                stopSelf();
                return true;
            });
            player.prepareAsync();
        } catch (IOException | RuntimeException error) {
            Log.e("AdhanPlayback", "Could not prepare Adhan", error);
            showPlaybackError(this);
            stopSelf();
        }
        return START_NOT_STICKY;
    }

    @Override
    public void onDestroy() {
        releasePlayer();
        super.onDestroy();
    }

    private void releasePlayer() {
        if (player != null) {
            player.release();
            player = null;
        }
        if (hasAudioFocus && audioManager != null) {
            audioManager.abandonAudioFocus(focusListener);
            hasAudioFocus = false;
        }
    }

    private Notification playbackNotification() {
        PendingIntent settings = PendingIntent.getActivity(this, 0,
                new Intent(this, AlarmSettingsActivity.class),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        PendingIntent stop = PendingIntent.getService(this, 1,
                new Intent(this, AdhanPlaybackService.class).setAction(STOP),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder builder = notificationBuilder(this, PLAYBACK_CHANNEL)
                .setSmallIcon(R.drawable.ic_notification_icon)
                .setContentTitle(getString(R.string.adhan_playing))
                .setContentText(getString(R.string.adhan_playing_detail))
                .setContentIntent(settings)
                .setOngoing(true)
                .addAction(android.R.drawable.ic_media_pause, getString(R.string.stop_adhan), stop);
        return builder.build();
    }

    static void showSchedulingError(Context context) {
        showError(context, R.string.alarm_schedule_error);
    }

    static void showPlaybackError(Context context) {
        showError(context, R.string.alarm_playback_error);
    }

    static void showMissedAlarm(Context context) {
        showError(context, R.string.alarm_missed);
    }

    private static void showError(Context context, int message) {
        createChannels(context);
        PendingIntent settings = PendingIntent.getActivity(context, 0,
                new Intent(context, AlarmSettingsActivity.class),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification notification = notificationBuilder(context, ERROR_CHANNEL)
                .setSmallIcon(R.drawable.ic_notification_icon)
                .setContentTitle(context.getString(R.string.alarm_error_title))
                .setContentText(context.getString(message))
                .setStyle(new Notification.BigTextStyle().bigText(context.getString(message)))
                .setContentIntent(settings)
                .setAutoCancel(true)
                .build();
        ((NotificationManager) context.getSystemService(NOTIFICATION_SERVICE))
                .notify(ERROR_NOTIFICATION, notification);
    }

    private static Notification.Builder notificationBuilder(Context context, String channel) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            return new Notification.Builder(context, channel);
        }
        return new Notification.Builder(context).setPriority(Notification.PRIORITY_LOW).setSound(null);
    }

    private static void createChannels(Context context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager manager = (NotificationManager) context.getSystemService(NOTIFICATION_SERVICE);
        NotificationChannel playback = new NotificationChannel(PLAYBACK_CHANNEL,
                context.getString(R.string.playback_channel), NotificationManager.IMPORTANCE_LOW);
        playback.setSound(null, null);
        manager.createNotificationChannel(playback);
        manager.createNotificationChannel(new NotificationChannel(ERROR_CHANNEL,
                context.getString(R.string.error_channel), NotificationManager.IMPORTANCE_DEFAULT));
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
