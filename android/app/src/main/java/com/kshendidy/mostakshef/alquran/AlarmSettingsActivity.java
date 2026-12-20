package com.kshendidy.mostakshef.alquran;

import android.Manifest;
import android.app.Activity;
import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.text.format.DateFormat;
import android.util.Log;
import android.view.Gravity;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import java.util.Date;

public final class AlarmSettingsActivity extends Activity {
    private static final int REQUEST_NOTIFICATION = 100;
    private static final int REQUEST_LOCATION = 101;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private TextView status;
    private LocationManager locationManager;
    private LocationListener locationListener;
    private Runnable locationTimeout;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        locationManager = (LocationManager) getSystemService(LOCATION_SERVICE);
        ScrollView scroll = new ScrollView(this);
        LinearLayout content = new LinearLayout(this);
        content.setOrientation(LinearLayout.VERTICAL);
        int padding = (int) (24 * getResources().getDisplayMetrics().density);
        content.setPadding(padding, padding, padding, padding);
        content.setGravity(Gravity.CENTER_HORIZONTAL);
        scroll.addView(content);
        setContentView(scroll);

        TextView title = new TextView(this);
        title.setText(R.string.native_title);
        title.setTextSize(24);
        content.addView(title);
        TextView description = new TextView(this);
        description.setText(R.string.native_description);
        description.setTextSize(16);
        description.setPadding(0, padding, 0, padding);
        content.addView(description);
        status = new TextView(this);
        status.setTextSize(16);
        content.addView(status);
        addButton(content, R.string.open_website, () -> {
            // The browser helper requires a new task and URL when launched from another activity.
            Intent launch = new Intent(this, LauncherActivity.class)
                    .setAction(Intent.ACTION_VIEW)
                    .setData(Uri.parse(getString(R.string.launchUrl)))
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(launch);
        });
        addButton(content, R.string.enable_native_alarms, this::enableAlarms);
        addButton(content, R.string.disable_native_alarms, () -> {
            cancelLocation();
            PrayerAlarmScheduler.disable(this);
            stopService(new Intent(this, AdhanPlaybackService.class));
            status.setText(R.string.alarms_disabled);
        });
        addButton(content, R.string.test_native_adhan, this::testAdhan);
        addButton(content, R.string.stop_adhan,
                () -> stopService(new Intent(this, AdhanPlaybackService.class)));
    }

    private void addButton(LinearLayout parent, int text, Runnable action) {
        Button button = new Button(this);
        button.setText(text);
        button.setOnClickListener(view -> action.run());
        parent.addView(button, new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT));
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (status != null) {
            if (PrayerAlarmScheduler.isEnabled(this) && !PrayerAlarmScheduler.canSchedule(this)) {
                status.setText(R.string.exact_alarm_required);
            } else {
                status.setText(PrayerAlarmScheduler.isEnabled(this)
                        ? R.string.alarms_enabled : R.string.alarms_disabled);
            }
        }
    }

    private boolean ensureNotifications() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU
                && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)
                != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, REQUEST_NOTIFICATION);
            return false;
        }
        NotificationManager manager = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (!manager.areNotificationsEnabled()) {
            status.setText(R.string.notifications_required);
            Intent settings = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
                    .putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName());
            startActivity(settings);
            return false;
        }
        return true;
    }

    private void enableAlarms() {
        if (!ensureNotifications()) return;
        if (!PrayerAlarmScheduler.canSchedule(this)) {
            status.setText(R.string.exact_alarm_required);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                startActivity(new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM,
                        Uri.parse("package:" + getPackageName())));
            }
            return;
        }
        if (checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED
                && checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{Manifest.permission.ACCESS_FINE_LOCATION,
                    Manifest.permission.ACCESS_COARSE_LOCATION}, REQUEST_LOCATION);
            return;
        }
        requestLocation();
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(requestCode, permissions, results);
        if (requestCode == REQUEST_LOCATION || requestCode == REQUEST_NOTIFICATION) {
            status.setText(R.string.permission_retry);
        }
    }

    private void requestLocation() {
        cancelLocation();
        String provider;
        if (locationManager.isProviderEnabled(LocationManager.NETWORK_PROVIDER)) {
            provider = LocationManager.NETWORK_PROVIDER;
        } else if (locationManager.isProviderEnabled(LocationManager.GPS_PROVIDER)) {
            provider = LocationManager.GPS_PROVIDER;
        } else {
            status.setText(R.string.location_unavailable);
            return;
        }
        status.setText(R.string.locating);
        locationListener = new LocationListener() {
            @Override
            public void onLocationChanged(Location location) {
                cancelLocation();
                try {
                    PrayerSchedule.NextPrayer next = PrayerAlarmScheduler.enable(
                            AlarmSettingsActivity.this, location.getLatitude(), location.getLongitude());
                    String time = DateFormat.getTimeFormat(AlarmSettingsActivity.this)
                            .format(new Date(next.timeMillis));
                    String date = DateFormat.getDateFormat(AlarmSettingsActivity.this)
                            .format(new Date(next.timeMillis));
                    status.setText(getString(R.string.next_alarm, next.name, date, time));
                } catch (RuntimeException error) {
                    Log.e("PrayerAlarm", "Could not enable prayer alarms", error);
                    status.setText(R.string.alarm_schedule_error);
                }
            }
        };
        locationTimeout = () -> {
            cancelLocation();
            status.setText(R.string.location_timeout);
        };
        try {
            locationManager.requestSingleUpdate(provider, locationListener, Looper.getMainLooper());
            handler.postDelayed(locationTimeout, 30000);
        } catch (SecurityException | IllegalArgumentException error) {
            Log.e("PrayerAlarm", "Could not request location", error);
            cancelLocation();
            status.setText(R.string.location_unavailable);
        }
    }

    private void cancelLocation() {
        if (locationTimeout != null) {
            handler.removeCallbacks(locationTimeout);
            locationTimeout = null;
        }
        if (locationListener != null) {
            locationManager.removeUpdates(locationListener);
            locationListener = null;
        }
    }

    private void testAdhan() {
        if (!ensureNotifications()) return;
        Intent intent = new Intent(this, AdhanPlaybackService.class);
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                startForegroundService(intent);
            } else {
                startService(intent);
            }
        } catch (RuntimeException error) {
            Log.e("AdhanPlayback", "Could not start test playback", error);
            status.setText(R.string.alarm_playback_error);
        }
    }

    @Override
    protected void onDestroy() {
        cancelLocation();
        super.onDestroy();
    }
}
