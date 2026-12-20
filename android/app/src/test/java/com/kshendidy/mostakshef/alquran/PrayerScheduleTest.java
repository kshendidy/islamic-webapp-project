package com.kshendidy.mostakshef.alquran;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

import java.time.Instant;
import java.util.TimeZone;

public class PrayerScheduleTest {
    private static final TimeZone CAIRO = TimeZone.getTimeZone("Africa/Cairo");
    private static final double LATITUDE = 30.0444;
    private static final double LONGITUDE = 31.2357;

    @Test
    public void selectsSameFajrAsWebsiteAndAdvancesAfterIt() {
        long beforeFajr = Instant.parse("2026-12-10T03:00:00Z").toEpochMilli();
        long websiteFajr = Instant.parse("2026-12-10T03:15:00Z").toEpochMilli();
        PrayerSchedule.NextPrayer fajr = PrayerSchedule.next(LATITUDE, LONGITUDE, beforeFajr, CAIRO);
        assertEquals("Fajr", fajr.name);
        assertTrue(Math.abs(fajr.timeMillis - websiteFajr) <= 60000);

        PrayerSchedule.NextPrayer next = PrayerSchedule.next(
                LATITUDE, LONGITUDE, fajr.timeMillis, CAIRO);
        assertEquals("Dhuhr", next.name);
        assertTrue(next.timeMillis > fajr.timeMillis);
    }

    @Test
    public void afterIshaSchedulesTheFollowingMorning() {
        long afterIsha = Instant.parse("2026-12-10T18:00:00Z").toEpochMilli();
        PrayerSchedule.NextPrayer next = PrayerSchedule.next(LATITUDE, LONGITUDE, afterIsha, CAIRO);
        assertEquals("Fajr", next.name);
        assertTrue(next.timeMillis > Instant.parse("2026-12-11T00:00:00Z").toEpochMilli());
        assertTrue(next.timeMillis < Instant.parse("2026-12-11T06:00:00Z").toEpochMilli());
    }

    @Test
    public void dailyScheduleMatchesWebsiteCalculation() {
        String[] prayers = { "Fajr", "Dhuhr", "Asr", "Maghrib", "Isha" };
        String[] websiteTimes = {
                "2026-12-10T03:15:00Z", "2026-12-10T09:49:00Z",
                "2026-12-10T12:37:00Z", "2026-12-10T14:55:00Z",
                "2026-12-10T16:16:00Z"
        };
        long after = Instant.parse("2026-12-10T00:00:00Z").toEpochMilli();
        for (int i = 0; i < prayers.length; i++) {
            PrayerSchedule.NextPrayer next = PrayerSchedule.next(LATITUDE, LONGITUDE, after, CAIRO);
            assertEquals(prayers[i], next.name);
            assertTrue(Math.abs(next.timeMillis - Instant.parse(websiteTimes[i]).toEpochMilli()) <= 60000);
            after = next.timeMillis;
        }
    }

    @Test(expected = IllegalArgumentException.class)
    public void rejectsInvalidLocation() {
        PrayerSchedule.next(100, LONGITUDE, 0, CAIRO);
    }
}
