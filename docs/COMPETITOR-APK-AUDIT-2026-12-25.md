# NOOR — comparative APK engineering audit (2026-12-25)

## Scope and evidence

Inspected the three user-provided packages at archive/resource level and compared their shipped assets and reader architecture with the current NOOR 1.4.5 source.

- `quran-android-3-6-5.apk` — native Android/Kotlin application resources; includes Uthmanic Hafs fonts, title fonts, and a 3.46 MB SQLite `word_alignment` database.
- `1-0-9.apk` — Cordova/WebView Quran application; includes 604 WebP Mushaf pages, Quran/tafsir/surah JSON, an `ayapage.json` coordinate index, and a reader supporting book and continuous-scroll modes.
- `mawaqit-4-1-1.xapk` — Flutter application split into base and ABI/density APKs; includes dedicated Hafs/Warsh fonts, surah-name and Bismillah fonts, a surah-frame asset, light/dark Quran page samples, Lottie/Rive onboarding assets, azkar data, and a separate Quran listening package.

This is an archive/resource and source-structure audit, not a claim that every competitor screen was executed on a device. Proprietary fonts, page scans, icons, and audio were not copied into NOOR.

## Comparative findings

| Area | Quran Android 3.6.5 | App 1.0.9 | Mawaqit 4.1.1 | NOOR direction |
|---|---|---|---|---|
| Quran page presentation | Native app resources and Uthmanic fonts | Fixed Mushaf page images | Dedicated Quran fonts and ornamental page assets | Preserve exact page geometry with a validated page model; improve the current text compositor without stretching spaces |
| Ayah/word targeting | Word-to-glyph alignment database | Ayah-to-page line and pixel rectangles | Separate Quran listening package | Add stable word/glyph identity and timed word highlighting only when timing data is available |
| Navigation | Native Android interaction patterns | Book flip and continuous scroll | Flutter component-based UI | Offer page mode and continuous reading with a persistent location indicator |
| Performance | Native assets and baseline profile | LRU image cache, adjacent-page preload, five-wrapper virtual scroll pool, IntersectionObserver | Flutter assets and split APK delivery | Keep memory bounded; preload only nearby pages; avoid rebuilding unaffected page content |
| Typography | Multiple Uthmanic fonts and title fonts | Raster page consistency | Separate Hafs/Warsh fonts, surah title and Bismillah fonts | Keep edition-specific fonts/data isolated; provide a readable non-Mushaf UI font |
| Appearance | Native theming resources | Fixed scan appearance | Light/dark backgrounds and page samples | Paper/white/green/night themes with contrast-safe selection and remembered settings |
| Learning/listening | Word alignment foundation | Tafsir, audio controls, context menu, auto-scroll | Dedicated reciter/listening component | One ayah action sheet for tafsir, translation, repeat, bookmarks, notes and playback |
| Distribution | Standard Android package | Cordova package with embedded page assets | Android App Bundle style split packages | Keep NOOR's single installable APK small; download optional Quran editions on demand |

## Engineering lessons adopted

1. **Page geometry is data, not a visual guess.** The second app's ayah coordinate index shows why page/line/ayah relationships must be explicit. NOOR's current KFGQPC line metadata and measured-word compositor remain the text-rendering path; any future coordinate overlays must be tied to the exact edition/page source and validated before use.
2. **Do not justify spaces to force a full line.** Preserve Arabic word shaping and natural inter-word spacing. Fit the font to the page width, balance words within the source line spans, and keep words indivisible.
3. **Bounded loading wins over rendering all 604 pages.** Use a small nearby-page window, decode/preload adjacent pages, and release old resources.
4. **Audio highlighting needs real alignment and timing.** The native app's database maps audio word numbers to glyph word numbers, but by itself it does not provide timestamps. Do not simulate word-by-word karaoke without verified timing.
5. **Edition isolation is mandatory.** Hafs and Warsh must keep independent text, fonts, bookmarks, resume position, and recitation compatibility.
6. **Settings should be discoverable before a large download.** Appearance, sound, and Tajweed preferences should remain accessible; reading navigation can clearly explain that a Quran edition must first be downloaded.

## NOOR gaps and next engineering priorities

### P0 — correctness and usability
- Keep all seven Quran settings tabs usable, keyboard accessible, and scrollable on narrow Android screens.
- Make pre-download settings discoverable instead of disabling every tab.
- Verify opening-page ornament and centering on real device sizes; keep the Fatiha and first Baqarah page distinct.
- Validate every page's first/last ayah and line metadata for both editions; never silently drop a word when metadata is missing.
- Keep QTE, supplied-file colors, and Dar al-Ma'arifah reference mode separate; do not claim unverified location coverage.

### P1 — reader experience
- Add page-flip and continuous-scroll modes with saved preference and restored reading position.
- Add nearby-page preloading and bounded cache for page assets.
- Add precise ayah hit-testing and selection, contextual actions, and a stable bottom toolbar.
- Improve surah index, juz/hizb navigation, search results, bookmarks, notes, khatma and spaced revision into one consistent interaction model.
- Add audio queue controls (repeat, speed, reciter, stop/resume) and only add word-follow highlighting when timestamp alignment is supplied.

### P2 — finish and performance
- Add responsive typography tests at narrow, normal, and landscape widths.
- Test Arabic shaping, diacritics clipping, basmala/title spacing, and first/last line overflow.
- Measure cold start, page navigation, memory use and APK size on Android 8.1-class hardware.
- Keep optional heavy data (audio, tafsir and alternate Quran editions) downloadable, with progress, retry, checksum and delete controls.
- Use accessible contrast, touch targets, reduced-motion behavior, and persistent settings.

## Change made in 1.4.6

The settings navigation previously forced users back to the Downloads tab and disabled all other tabs until a Quran edition was downloaded. This prevented users from exploring appearance, Tajweed and audio settings first. The settings now remain selectable; the reading panel explains the download prerequisite and clears that notice once an edition is available.

## Change made in 1.4.7

The reader now checks the real rendered bounding boxes of indivisible Arabic words after page layout. If Android WebView's actual Arabic shaping exceeds the available text width, it reduces only that page's rendered font size and records whether the viewport still overflows. The user's saved font preference and the ordered, naturally spaced word stream remain unchanged. This is a geometry guard, not a substitute for visual verification on physical devices.

## Change made in 1.4.8

The reader shell now uses a single vertical flex layout on Android WebView: the heading remains at the top, the reading surface takes the available middle space, and the seven-action Quran toolbar remains the final bottom-row item in normal layout flow. This removes older conflicting fixed/absolute positioning overrides. The compact landscape case also has a dedicated dock height. This change is covered by a CSS contract test; device-specific visual confirmation is still required.

## Explicit limitations

- No competitor APK was executed in an Android emulator/device during this audit.
- No proprietary page images, fonts, audio or app code were copied.
- The audit does not certify NOOR as better than every competitor. That requires repeatable visual, functional and performance tests on actual devices and the same Quran editions.
