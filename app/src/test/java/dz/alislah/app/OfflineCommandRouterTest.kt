package dz.alislah.app

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class OfflineCommandRouterTest {
    @Test fun opensOnlyIslamicSectionsOffline() {
        assertEquals("prayer", OfflineCommandRouter.parse("افتح صفحة الصلاة")?.value)
        assertEquals("qibla", OfflineCommandRouter.parse("افتح القبلة")?.value)
        assertEquals("adhkar", OfflineCommandRouter.parse("افتح صفحة الأذكار")?.value)
        assertEquals("worship", OfflineCommandRouter.parse("افتح العبادات")?.value)
        assertEquals("calendar", OfflineCommandRouter.parse("افتح التقويم الهجري")?.value)
        assertEquals("zakat", OfflineCommandRouter.parse("افتح حاسبة الزكاة")?.value)
        assertEquals("zakat", OfflineCommandRouter.parse("افتح زكاة الفطر")?.value)
        assertNull(OfflineCommandRouter.parse("افتح المهام"))
        assertNull(OfflineCommandRouter.parse("افتح صفحة الأسرة"))
    }

    @Test fun readsZadAndRunsDeviceActionsOffline() {
        assertEquals(OfflineCommandRouter.Type.READ_ZAD, OfflineCommandRouter.parse("اقرأ زادك اليوم")?.type)
        assertEquals(OfflineCommandRouter.Type.MOVE_BUBBLE_LEFT, OfflineCommandRouter.parse("انقل الفقاعة الرئيسية إلى الحافة اليسرى")?.type)
        assertEquals(OfflineCommandRouter.Type.STOP_ADHAN, OfflineCommandRouter.parse("أغلق الأذان")?.type)
        assertEquals(OfflineCommandRouter.Type.STOP_ASSISTANT, OfflineCommandRouter.parse("أوقف صوت المساعد")?.type)
    }
}
