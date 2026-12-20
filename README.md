This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

The Explore & Learn hub provides selected Quran themes, sourced supplications, a starter vocabulary and family activities, plus links to existing stories and verse notes. Selected name reflections are accompanied by an optional online list from AlAdhan. The zakat calculator is an advisory estimate using a user-entered nisab and lunar-year confirmation; it does not determine religious rulings. Good-deed goals are stored only in the current browser and can be lost when its data is cleared.

Explore & Learn also includes an interactive tajweed guide, listening journeys, a vocabulary garden, a sourced timeline and downloadable verse cards. Tajweed colouring uses the [Quran.ws / Quranpedia rules](https://github.com/quran-ws/quran-tajweed) (CC BY 4.0) with the Hafs reading; disputed and unreviewed rules are excluded, coverage is incomplete, and the guide is not a substitute for a qualified teacher. Verse text and Pickthall's English translation come from AlQuran Cloud; verse audio is streamed from EveryAyah, and the journeys use Maher Al Muaiqly's complete-surah recordings from MP3Quran. Availability depends on those services and browser audio permissions. Garden reviews stay on the device and may be lost when browser data is cleared. Cards are rendered locally as PNGs; native file sharing depends on browser support, with download available as an alternative.

The Quran Stories library links to interactive maps for Musa, Ibrahim and Yusuf. Each stop links to Quran passages and, where a geographical identification draws on interpretation or historical reference, that source. Markers represent broad approximate areas, unspecified sites are left unmapped, and no inferred travel routes or historical borders are shown. The simplified land geometry is derived from [Natural Earth](https://www.naturalearthdata.com/), a public-domain map dataset; no map service or location permission is required.

On desktop, the navigation can be scrolled with its scrollbar, dragged with a mouse, or focused and scrolled with the left and right arrow keys.

The visual system uses Midnight Sanctuary by default; the navigation theme toggle switches to Parchment & Gold and retains the existing device preference. Design tokens, surfaces, controls, reader and motion are separated into CSS cascade layers. Scroll progress uses CSS scroll timelines where supported and a JavaScript fallback elsewhere; scrollbar styling varies by browser. Reduced-motion preferences disable decorative animation. Individual-ayah playback highlights the playing verse; continuous recitations do not supply timing data for verse or word synchronization.

Horizontal Mushaf pages use the small viewport height to avoid repagination when mobile browser controls appear or disappear; older browsers fall back to `vh`. Rotation and actual viewport resizing can still repaginate the text.

The Islamic calendar uses the browser's calculated Umm al-Qura calendar; local moon sightings may differ. Reader text size, high contrast and distraction-free mode are stored on the device. Optional adhkar push reminders run at 7:00 AM and 6:00 PM in the time zone saved when the Adhkar page was last opened. They use the existing VAPID, Upstash Redis and QStash prayer-alert configuration and require a supported browser with notification permission; iOS requires the installed Home Screen web app.

On the prayer-times page, enable Adhan audio for an in-page alert and sound while that page stays open. Browser prayer notifications are enabled separately and can arrive when the page is closed; their sound is controlled by the device, not the web app. Browser permissions, background throttling and device settings can affect delivery and playback.

The Ramadan companion stores fasting marks and a page goal locally by Hijri year. Its reading progress uses pages opened during calculated Umm al-Qura Ramadan dates from the existing local reading plan (which retains the most recent 365 days); local sightings may differ. The daily reflection and Quranic supplication rotate by the device's local date.

Each surah reader includes a collapsible original overview with linked Quran passages, a revelation classification from AlQuran Cloud, and a link to further background. Classifications can differ for particular surahs or verses.

The reciter selector includes additional full-surah recordings from MP3Quran, including Ahmad Al Nufais and Bader Alturki. Availability depends on the provider and an internet connection.

Syed Saeed's recordings are selected tracks from the collection linked on Surah Quran and hosted by Internet Archive. They can be excerpts or include passages from other surahs, so automatic next-surah playback is disabled for this reciter; unavailable or ambiguously labelled tracks are not substituted.

Hani Al Ali has a small selection of recordings embedded from Internet Archive. The combined Al-Fatihah/Ad-Duha recording and the Abu Ja'far reading of Adh-Dhariyat are labeled; the latter can differ from the displayed Hafs text. The archive player does not support the reader's saved position, repeat, or verse-level audio.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
