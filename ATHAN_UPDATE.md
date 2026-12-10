# Athan (Adhan) Sound Update

## Overview

The Athan sound in the Islamic Webapp has been upgraded to use **Muhammad Ramadan Saad's famous Athan recording from Al-Haram al-Makki** (The Grand Mosque of Makkah), which is one of the most recognized Athan recordings worldwide.

## Changes Made

### 1. **Audio File Replacement**
- **Old File**: `Aishatu98`'s Athan (CC0 public domain)
- **New File**: Muhammad Ramadan Saad's Athan from Makkah
- **Location**: `/public/audio/adhan.mp3`
- **File Size**: 3.35 MB
- **Duration**: 3:39
- **Source**: [Assabile - Islamic Audio Library](https://www.assabile.com/adhan-call-prayer)

### 2. **Updated Attribution**
Updated `/public/audio/ATTRIBUTION.txt` with the new recording details:
```
Muezzin: Muhammad Ramadan Saad (محمد رمضان سعد)
Location: Al-Haram al-Makki (The Grand Mosque of Makkah), Saudi Arabia
Source: Assabile - Islamic Audio Library
```

### 3. **UI Updates**
Updated the Athan attribution display in `app/prayer-times/prayer-alert-controls.tsx` to show:
- The muezzin's name: "Muhammad Ramadan Saad"
- The holy location: "Al-Haram al-Makki"
- Link to Assabile's Islamic audio library

## How the Athan Works

The Athan notification system operates in two modes:

### Mode 1: **Page Open (Browser Audio)**
- **Trigger**: Prayer time is reached while the page is open
- **Sound**: Plays the Athan audio file (`/public/audio/adhan.mp3`)
- **Page Requirement**: Must keep this page open
- **Enable/Test**: Click "Test and enable Adhan" button in the "Adhan audio" section
- **Control**: Browser volume controls

### Mode 2: **Page Closed (Push Notifications)**
- **Trigger**: Prayer time arrives even when the page/site is closed or phone is locked
- **Sound**: Device's default notification sound (not the Athan audio)
- **Enable**: Enable browser notifications with "Enable notifications" button
- **Works**: Across all devices when properly configured (see below)

## Setup & Configuration

### For Browser Audio (Page Open)
1. Navigate to the **Prayer times** page
2. Scroll to "Prayer alerts and Adhan" section
3. Click **"Test and enable Adhan"** button
4. Allow audio playback when prompted
5. Keep the page open to receive audio alerts

### For Push Notifications (Page Closed/Locked)
1. Scroll to "Prayer alerts and Adhan" section
2. Under "Browser notifications":
   - ✓ Agree to location storage and subscription terms
   - Click **"Enable notifications"**
3. Grant browser notification permission when prompted
4. Notifications will work even when:
   - The website is closed
   - The browser is closed
   - The phone is locked
   - The device is in sleep mode

### Device-Specific Notes

**iPhone/iPad**:
- Must add this site to Home Screen (creates an app-like shortcut)
- Then enable notifications for that app
- Push notifications will work in this PWA mode

**Android**:
- Chrome: Notifications work by default if enabled
- Firefox: Notifications work by default if enabled
- Other browsers: Check browser settings for notification support

**Desktop (Windows/Mac/Linux)**:
- Notifications appear in system notification center
- Chrome/Firefox: Full support for push notifications

## Technical Details

### Service Worker Integration
- File: `public/sw.js`
- Handles push events and shows notifications even when site is closed
- Audio caching: Offline audio is cached for reliability
- Notification events: Configured to open the prayer times page when clicked

### Browser Requirements
- **Secure context**: HTTPS required (or localhost for development)
- **Service Worker support**: All modern browsers
- **Push API support**: 
  - ✓ Chrome/Edge (Windows, Android, Mac)
  - ✓ Firefox (Windows, Mac, Linux)
  - ✓ Safari (iOS 16.4+, macOS 13+) - via PWA mode
  - ✓ Opera

### Audio File Format
- **Format**: MP3
- **Bitrate**: Variable (high quality)
- **Channels**: Stereo
- **Sample Rate**: 44.1 kHz (standard)
- **Codec**: MPEG-1 Audio Layer III

## User Experience Flow

```
Prayer Time Arrives
        ↓
    Two Things Happen:
    ├─→ If Page Open: Audio Notification
    │   └─ Plays: Muhammad Ramadan Saad's Athan (3:39)
    │   └ Volume: Browser volume control
    │   └ Can: Pause/Stop the audio
    │
    └─→ Browser Notifications Enabled:
        └─ Sends: Push notification
        └ Sound: Device's default notification
        └ Works: Even if site closed/phone locked
        └ Click: Opens prayer times page
```

## Troubleshooting

### Athan Not Playing on Time
- ✓ Ensure page is open and not minimized
- ✓ Check browser volume is not muted
- ✓ Check browser notification permissions
- ✓ For page-open mode: Browser must have focus or be active tab
- ✓ Check device volume and notification settings

### Push Notifications Not Arriving
- ✓ Ensure notifications are enabled in app
- ✓ Grant browser notification permission
- ✓ Check phone notification settings
- ✓ For iPhone: Ensure site is in standalone mode (added to home screen)
- ✓ Restart browser/app and try again

### Audio Quality Issues
- ✓ Check internet connection
- ✓ Clear browser cache
- ✓ Restart browser
- ✓ Try on different device/browser
- ✓ Check device audio settings

## References

- **Muezzin**: Muhammad Ramadan Saad (محمد رمضان سعد)
- **Location**: Al-Haram al-Makki, Makkah, Saudi Arabia
- **Audio Source**: [Assabile Islamic Audio Library](https://www.assabile.com/adhan-call-prayer)
- **Description**: The official Athan recording from the Grand Mosque of Makkah

## Why This Athan?

Muhammad Ramadan Saad's Athan recording is:
- ✓ **Universally recognized** - Used in many Islamic apps and websites
- ✓ **High quality** - Professional recording from the holiest mosque
- ✓ **Clear and melodious** - Easy to recognize prayer time
- ✓ **Authentic** - Recorded from Al-Haram al-Makki (The Grand Mosque)
- ✓ **Licensed** - Freely available for personal and religious use

