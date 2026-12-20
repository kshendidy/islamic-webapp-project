# Android prayer alarms

The Android app opens the existing Quran Explorer website and provides a native
alarm setup screen. Enable the alarms, grant location and notification access,
and allow exact alarms when Android requests it. Use **Test Adhan** to check
playback and **Open Quran Explorer** to use the website. Disable the website's
push alerts separately to avoid duplicate notifications.

The app stores the selected location on the device and schedules prayer times
using the Muslim World League method and Shafi Asr, matching the website's
default calculation. Update the location after travelling. Disabling native
alarms removes the stored location. The location is excluded from Android
backup and device transfer.

The full recording is played by a foreground media service and can be stopped
from its notification. The device must be powered on; notification settings,
audio focus, battery restrictions, force-stopping the app, and Android's alarm
policies can affect delivery. Alarms are rescheduled after reboot and clock or
time-zone changes. The device time zone must match the selected location.

The bundled recording is Muhammad Ramadan Saad's Adhan from
[Assabile](https://www.assabile.com/adhan-call-prayer/makkah), used with
permission confirmed by the project owner. Prayer times are calculated with
[Adhan Java](https://github.com/batoulapps/adhan-kotlin/tree/java).

Build and run the focused tests with an installed Android SDK and Java 17:

```powershell
cd android
.\gradlew.bat :app:testDebugUnitTest :app:assembleDebug
node --test version.test.mjs
```

Keep the TWA manifest's version fields, Gradle version, and website APK link
in sync when releasing an Android update.

The resulting `app\build\outputs\apk\debug\app-debug.apk` is signed with the
local Android debug key. It is for testing, not Play Store distribution; an
existing installation signed with another key cannot be updated with it.
Trusted Web Activity verification also requires the app signing certificate to
be authorized by the website's Digital Asset Links configuration. The current
production website does not serve that configuration, so the website can open
with browser UI until it is configured.
