package dz.alislah.app

import org.junit.Assert.assertEquals
import org.junit.Test

class BubbleOrbitRulesTest {
    @Test fun prayerIsPromotedAndCloseAllStaysLast() {
        val actions=listOf("ask","plan","prayer","family","closeWindows")
        assertEquals(listOf("prayer","ask","plan","family","closeWindows"), BubbleOrbitRules.order(actions, emptyMap(), true))
    }
    @Test fun usageCountsRankShortcutsStably() {
        val actions=listOf("ask","plan","prayer","closeWindows")
        assertEquals(listOf("plan","prayer","ask","closeWindows"), BubbleOrbitRules.order(actions, mapOf("plan" to 5,"prayer" to 2), false))
    }
    @Test fun countdownFormatsHoursMinutesSeconds() {
        assertEquals("01:02:03", BubbleOrbitRules.countdownText(0L, 3_723_000L))
        assertEquals("00:00:00", BubbleOrbitRules.countdownText(5_000L, 0L))
        assertEquals("--:--:--", BubbleOrbitRules.countdownText(0L, null))
    }
    @Test fun prayerRingShrinksTowardPrayerTime() {
        assertEquals(1f, BubbleOrbitRules.ringFraction(0L, 3_600_000L), 0.001f)
        assertEquals(0.5f, BubbleOrbitRules.ringFraction(0L, 1_800_000L), 0.001f)
        assertEquals(0f, BubbleOrbitRules.ringFraction(0L, 3_600_001L), 0.001f)
    }
}
