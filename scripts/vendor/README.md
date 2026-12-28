# Vendored KFGQPC Warsh text data

The file `warshData_v10.json` is the pinned input used by `scripts/build-warsh-letter-map.js` to generate the Warsh page/line/ayah/word/letter index.

- Upstream repository: https://github.com/thetruetruth/quran-data-kfgqpc
- Upstream revision: `281dbbe8eed1370daa5a023b6cd81655cbfd6473`
- Upstream path: `warsh/data/warshData_v10.json`
- Retrieved Git blob: `a907429f218fbaa5df8f6b54caffcfadce34e971`
- Expected verses: 6,214
- The build validates the verse count and the annotation alignment before generating the derived index.

This copy is kept under `scripts/vendor/`, not `app/src/main/assets/`, so it does not get packaged into the Android APK. The generated index is a build output. Existing Quran display code, page layout, and user data are not modified by this source pin.
