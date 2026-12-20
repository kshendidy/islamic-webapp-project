package com.kshendidy.mostakshef.alquran;

import com.batoulapps.adhan.CalculationMethod;
import com.batoulapps.adhan.CalculationParameters;
import com.batoulapps.adhan.Coordinates;
import com.batoulapps.adhan.Madhab;
import com.batoulapps.adhan.PrayerTimes;
import com.batoulapps.adhan.data.DateComponents;

import java.util.Calendar;
import java.util.Date;
import java.util.TimeZone;

final class PrayerSchedule {
    static final class NextPrayer {
        final String name;
        final long timeMillis;

        NextPrayer(String name, long timeMillis) {
            this.name = name;
            this.timeMillis = timeMillis;
        }
    }

    static NextPrayer next(double latitude, double longitude, long after, TimeZone zone) {
        if (!Double.isFinite(latitude) || !Double.isFinite(longitude)
                || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) {
            throw new IllegalArgumentException("Invalid prayer location");
        }

        Calendar day = Calendar.getInstance(zone);
        day.setTimeInMillis(after);
        day.set(Calendar.HOUR_OF_DAY, 12);
        day.set(Calendar.MINUTE, 0);
        day.set(Calendar.SECOND, 0);
        day.set(Calendar.MILLISECOND, 0);
        Coordinates coordinates = new Coordinates(latitude, longitude);
        CalculationParameters parameters = CalculationMethod.MUSLIM_WORLD_LEAGUE.getParameters();
        parameters.madhab = Madhab.SHAFI;
        NextPrayer next = null;
        for (int offset = 0; offset < 3; offset++) {
            PrayerTimes times = new PrayerTimes(coordinates,
                    new DateComponents(day.get(Calendar.YEAR), day.get(Calendar.MONTH) + 1,
                            day.get(Calendar.DAY_OF_MONTH)), parameters);
            Date[] values = { times.fajr, times.dhuhr, times.asr, times.maghrib, times.isha };
            String[] names = { "Fajr", "Dhuhr", "Asr", "Maghrib", "Isha" };
            for (int i = 0; i < values.length; i++) {
                if (values[i] == null) {
                    throw new IllegalStateException("Prayer times unavailable for this location");
                }
                // The library rounds to minutes but retains the current millisecond.
                long candidate = Math.floorDiv(values[i].getTime(), 60000L) * 60000L;
                if (candidate > after && (next == null || candidate < next.timeMillis)) {
                    next = new NextPrayer(names[i], candidate);
                }
            }
            day.add(Calendar.DAY_OF_MONTH, 1);
        }
        if (next == null) {
            throw new IllegalStateException("No upcoming prayer time was found");
        }
        return next;
    }
}
