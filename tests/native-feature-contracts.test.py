from pathlib import Path
root = Path(__file__).resolve().parents[1]
manifest = (root / 'app/src/main/AndroidManifest.xml').read_text(encoding='utf-8')
scheduler = (root / 'app/src/main/java/dz/alislah/app/PrayerScheduler.kt').read_text(encoding='utf-8')
receiver = (root / 'app/src/main/java/dz/alislah/app/PrayerResponseReceiver.kt').read_text(encoding='utf-8')
activity = (root / 'app/src/main/java/dz/alislah/app/MainActivity.kt').read_text(encoding='utf-8')
prayer = (root / 'app/src/main/assets/js/prayer.js').read_text(encoding='utf-8')
bubble = (root / 'app/src/main/java/dz/alislah/app/FloatingBubbleService.kt').read_text(encoding='utf-8')
main = (root / 'app/src/main/assets/js/main.js').read_text(encoding='utf-8')
checks = {
    'prayer response receiver registered and non-exported': '.PrayerResponseReceiver' in manifest and 'android:exported="false"' in manifest,
    'post-prayer notification offers both answers': 'نعم، صليت' in scheduler and 'ليس بعد' in scheduler,
    'prayer responses are stored by an explicit receiver': 'ACTION_RESPONSE' in receiver and 'EXTRA_DONE' in receiver and 'putExtra(PrayerResponseReceiver.EXTRA_DONE, done)' in scheduler,
    'native bridge consumes queued prayer answers': 'consumePrayerResponsesJson' in activity,
    'web prayer log accepts native responses idempotently': 'ALI_PRAYER_RECORD_NATIVE' in prayer and 'consumeNativePrayerResponses' in prayer,
    'adhan mute bubble adapts to top and bottom edges': 'bottomDocked' in bubble and 'edge == "top"' in bubble,
    'floating orbit excludes legacy task actions from visible service shortcuts': 'val baseActions' in bubble and 'val usage' in bubble and all(x not in bubble[bubble.find('val baseActions'):bubble.find('val usage')] for x in ['\"quickComplete\"', '\"quickPostpone\"', '\"task\"']),
    'task picker completes or postpones real records locally': '__alislahShowQuickTaskAction' in main and 'completeTask(current,true)' in main and 'findPostponeSlot' in main,
    'new task planner is included': (root / 'app/src/main/assets/js/task-planner.js').is_file(),
    'automatic prayer location has a manual wilaya fallback': 'prayerUseCurrentLocation' in prayer and 'navigator.geolocation.getCurrentPosition' in prayer and 'prayerWilaya' in prayer,
    'automatic location chooses nearest known wilaya and persists coordinates': 'distanceKm(' in prayer and 'persist(c);fillControls();render();scheduleSync()' in prayer,
    'Android WebView requests runtime location permission': 'onGeolocationPermissionsShowPrompt' in activity and 'GEOLOCATION_PERMISSION_REQUEST' in activity and 'setGeolocationEnabled(true)' in activity,
    'WebView geolocation is restricted to bundled NOOR assets': 'file:///android_asset' in activity and 'callback?.invoke(safeOrigin, false, false)' in activity,
    'Android declares coarse and fine location permissions': 'android.permission.ACCESS_COARSE_LOCATION' in manifest and 'android.permission.ACCESS_FINE_LOCATION' in manifest,
}
failed=[]
for name, ok in checks.items():
    print(('PASS' if ok else 'FAIL') + ': ' + name)
    if not ok: failed.append(name)
if failed: raise SystemExit('Feature contract check failed: ' + ', '.join(failed))
