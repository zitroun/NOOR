package dz.alislah.app

import android.content.Context
import android.app.NotificationManager

/** Countdown is displayed inside the prayer and main bubbles, never in the notification shade. */
object LiveCountdown {
    fun update(context: Context, prayerName: String, atMs: Long) { cancel(context) }
    fun refresh(context: Context) { cancel(context) }
    fun cancel(context: Context) {
        context.getSystemService(NotificationManager::class.java)?.cancel(9460)
    }
}
