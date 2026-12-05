package dz.alislah.app

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

class PrayerAlarmReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action != PrayerScheduler.ACTION_PRAYER) return
        val kind = intent.getStringExtra("k") ?: return
        val name = (intent.getStringExtra("n") ?: "").take(30)
        val at = intent.getLongExtra("at", 0L)
        PrayerScheduler.markFired(context, kind, at)
        // Keep the optional live countdown pointed at the next prayer even when the bubble service is stopped.
        LiveCountdown.refresh(context)
        // Ignore alarms delivered very late (for example right after the phone was off).
        if (at > 0L && System.currentTimeMillis() - at > 10 * 60 * 1000L) return
        when (kind) {
            "adhan" -> PrayerScheduler.playAdhan(context, name)
            "before" -> PrayerScheduler.postBefore(context, name)
            "after" -> PrayerScheduler.postAfter(context, name, intent.getBooleanExtra("q", true))
        }
    }
}
