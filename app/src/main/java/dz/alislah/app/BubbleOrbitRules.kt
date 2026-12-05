package dz.alislah.app

/** Stable adaptive ordering for the existing ALISLAH orbit; keeps the close-all action last. */
object BubbleOrbitRules {
    private const val HOUR_MS = 60L * 60L * 1000L
    private const val FIFTEEN_MINUTES_MS = 15L * 60L * 1000L

    fun ringFraction(nowMs: Long, nextPrayerMs: Long?): Float {
        if (nextPrayerMs == null) return 0f
        val remaining = nextPrayerMs - nowMs
        if (remaining <= 0L || remaining > HOUR_MS) return 0f
        return (remaining.toFloat() / HOUR_MS).coerceIn(0f, 1f)
    }

    fun countdownText(nowMs: Long, targetMs: Long?): String {
        if (targetMs == null) return "--:--:--"
        val seconds = ((targetMs - nowMs).coerceAtLeast(0L) / 1000L)
        return String.format(java.util.Locale.US, "%02d:%02d:%02d", seconds / 3600L, (seconds % 3600L) / 60L, seconds % 60L)
    }

    fun prayerSoon(nowMs: Long, nextPrayerMs: Long?): Boolean =
        nextPrayerMs != null && nextPrayerMs - nowMs in 1L..FIFTEEN_MINUTES_MS

    fun order(actions: List<String>, usage: Map<String, Int>, prayerSoon: Boolean): List<String> {
        val close = actions.filter { it == "closeWindows" }
        val body = actions.filterNot { it == "closeWindows" || (prayerSoon && it == "prayer") }
        val ranked = body.withIndex().sortedWith(
            compareByDescending<IndexedValue<String>> { usage[it.value] ?: 0 }
                .thenBy { it.index }
        ).map { it.value }
        return (if (prayerSoon && "prayer" in actions) listOf("prayer") else emptyList()) + ranked + close
    }
}
