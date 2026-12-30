package dz.alislah.app

import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.graphics.drawable.Icon
import android.media.AudioAttributes
import android.net.Uri
import android.os.Build
import android.provider.Settings
import org.json.JSONArray
import org.json.JSONObject
import java.util.concurrent.Executors

/** Annual prayer plan stored locally; Android alarms are kept in a rolling queue. */
object PrayerScheduler {
    const val ACTION_PRAYER = "dz.alislah.app.ACTION_PRAYER_ALARM"
    const val CHANNEL_REMIND = "noor_prayer_reminders"
    const val CHANNEL_ADHAN_ALERT = "alislah_adhan_alert"
    private const val PREFS = "noor_prayer"
    private const val KEY_ITEMS = "items"       // currently armed alarms
    private const val KEY_PLAN = "annual_plan"   // complete upcoming plan
    private const val MAX_ACTIVE = 180           // safe rolling batch; replenished on every event
    private val workQueue = Executors.newSingleThreadExecutor()
    private val KINDS = setOf("adhan", "before", "after")

    // Cached sorted index: the home countdown asks for the next prayer repeatedly.
    private class AdhanIndex(val at: LongArray, val names: Array<String>)
    @Volatile private var adhanIndex: AdhanIndex? = null

    private fun buildAdhanIndex(context: Context): AdhanIndex {
        val plan = load(context, KEY_PLAN)
        val byTime = HashMap<Long, String>()
        for (i in 0 until plan.length()) {
            val item = plan.optJSONObject(i) ?: continue
            if (item.optString("k") != "adhan") continue
            val at = item.optLong("at", 0L)
            if (at > 0L && !byTime.containsKey(at)) byTime[at] = item.optString("n", "")
        }
        val times = byTime.keys.sorted()
        return AdhanIndex(LongArray(times.size) { times[it] }, Array(times.size) { byTime[times[it]] ?: "" })
    }

    private fun prefs(context: Context) = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
    private fun load(context: Context, key: String): JSONArray =
        try { JSONArray(prefs(context).getString(key, "[]") ?: "[]") } catch (_: Exception) { JSONArray() }
    private fun store(context: Context, key: String, items: JSONArray) {
        if (key == KEY_PLAN) adhanIndex = null
        prefs(context).edit().putString(key, items.toString()).apply()
    }
    private fun pendingFor(context: Context, kind: String, name: String, at: Long, flags: Int, followup: Boolean = true): PendingIntent? {
        val intent = Intent(context, PrayerAlarmReceiver::class.java).apply {
            action = ACTION_PRAYER; putExtra("k", kind); putExtra("n", name); putExtra("at", at); putExtra("q", followup)
        }
        val code = ("p|" + kind + "|" + at).hashCode() and 0x7fffffff
        return PendingIntent.getBroadcast(context, code, intent, flags or PendingIntent.FLAG_IMMUTABLE)
    }
    private fun scheduleOne(context: Context, item: JSONObject) {
        val kind = item.optString("k"); val name = item.optString("n"); val at = item.optLong("at")
        if (kind !in KINDS || at <= System.currentTimeMillis()) return
        val am = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val pi = pendingFor(context, kind, name, at, PendingIntent.FLAG_UPDATE_CURRENT, item.optBoolean("q", true)) ?: return
        try {
            if (kind == "adhan") {
                val show = PendingIntent.getActivity(context, 7300, Intent(context, MainActivity::class.java),
                    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
                am.setAlarmClock(AlarmManager.AlarmClockInfo(at, show), pi)
            } else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi)
        } catch (_: Exception) { }
    }
    private fun cancelActive(context: Context) {
        val am = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val active = load(context, KEY_ITEMS)
        for (i in 0 until active.length()) {
            val o = active.optJSONObject(i) ?: continue
            try {
                val pi = pendingFor(context, o.optString("k"), o.optString("n"), o.optLong("at"), PendingIntent.FLAG_NO_CREATE)
                if (pi != null) { am.cancel(pi); pi.cancel() }
            } catch (_: Exception) { }
        }
        store(context, KEY_ITEMS, JSONArray())
    }

    /** Parse and arm the annual plan on a dedicated worker; never block WebView rendering. */
    fun sync(context: Context, itemsJson: String, enabled: Boolean) {
        val app = context.applicationContext
        val input = itemsJson.take(700000)
        workQueue.execute {
            if (!enabled) {
                cancelActive(app)
                store(app, KEY_PLAN, JSONArray())
                return@execute
            }
            val parsed = try { JSONArray(input) } catch (_: Exception) { return@execute }
            val now = System.currentTimeMillis()
            val list = ArrayList<JSONObject>()
            for (i in 0 until minOf(parsed.length(), 6000)) {
                val o = parsed.optJSONObject(i) ?: continue
                val k = o.optString("k"); val at = o.optLong("at", 0L)
                if (k !in KINDS || at <= now) continue
                list.add(JSONObject().put("k", k).put("n", o.optString("n").take(30)).put("at", at).put("q", o.optBoolean("q", true)))
            }
            list.sortBy { it.optLong("at") }
            val plan = JSONArray(); list.forEach { plan.put(it) }
            store(app, KEY_PLAN, plan)
            refillNow(app)
        }
    }

    /** Re-arm the next batch on the worker thread without discarding the annual plan. */
    private fun refillNow(context: Context) {
        cancelActive(context)
        val plan = load(context, KEY_PLAN)
        val now = System.currentTimeMillis()
        val future = ArrayList<JSONObject>()
        for (i in 0 until plan.length()) {
            val o = plan.optJSONObject(i) ?: continue
            if (o.optLong("at", 0L) > now && o.optString("k") in KINDS) future.add(o)
        }
        future.sortBy { it.optLong("at") }
        val active = JSONArray()
        for (item in future.take(MAX_ACTIVE)) { active.put(item); scheduleOne(context, item) }
        store(context, KEY_ITEMS, active)
    }

    fun refill(context: Context) {
        val app = context.applicationContext
        workQueue.execute { refillNow(app) }
    }

    fun rescheduleAll(context: Context) = refill(context)
    fun markFired(context: Context, kind: String, at: Long) {
        val app = context.applicationContext
        workQueue.execute {
            val plan = load(app, KEY_PLAN)
            val keep = JSONArray()
            for (i in 0 until plan.length()) {
                val item = plan.optJSONObject(i) ?: continue
                if (item.optString("k") == kind && item.optLong("at") == at) continue
                keep.put(item)
            }
            store(app, KEY_PLAN, keep)
            refillNow(app)
        }
    }
    /** Earliest upcoming adhan from the locally saved annual plan (used by the home widget). */
    fun nextAdhan(context: Context): Pair<String, Long>? {
        val now = System.currentTimeMillis()
        val index = adhanIndex ?: buildAdhanIndex(context).also { adhanIndex = it }
        var lo = 0
        var hi = index.at.size
        while (lo < hi) {
            val mid = (lo + hi) ushr 1
            if (index.at[mid] > now) hi = mid else lo = mid + 1
        }
        if (lo >= index.at.size) return null
        val name = index.names[lo]
        return if (name.isNotBlank()) Pair(name, index.at[lo]) else null
    }

    fun playAdhan(context: Context, name: String) {
        val i = Intent(context, PrayerVoiceService::class.java).putExtra(PrayerVoiceService.EXTRA_NAME, name)
        try { context.startForegroundService(i) } catch (_: Exception) { postAdhanFallback(context, name) }
    }
    private fun ensureChannel(context: Context, id: String, name: String, importance: Int, adhanSound: Boolean) {
        val nm = context.getSystemService(NotificationManager::class.java)
        if (nm.getNotificationChannel(id) != null) return
        val ch = NotificationChannel(id, name, importance)
        if (adhanSound) {
            val attrs = AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build()
            ch.setSound(Uri.parse("android.resource://" + context.packageName + "/" + R.raw.adhan), attrs)
        }
        nm.createNotificationChannel(ch)
    }
    private fun notifyEvent(context: Context, channel: String, title: String, text: String) {
        val open = Intent(context, MainActivity::class.java).apply { flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP; putExtra("openTab", "prayer") }
        val pi = PendingIntent.getActivity(context, 7401, open, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        val n = Notification.Builder(context, channel).setSmallIcon(android.R.drawable.ic_dialog_info).setContentTitle(title)
            .setContentText(text).setStyle(Notification.BigTextStyle().bigText(text)).setContentIntent(pi).setAutoCancel(true).build()
        try { context.getSystemService(NotificationManager::class.java).notify((channel + title).hashCode() and 0x7fffffff, n) } catch (_: SecurityException) { }
    }
    fun postAdhanFallback(context: Context, name: String) {
        ensureChannel(context, CHANNEL_ADHAN_ALERT, "تنبيه الأذان", NotificationManager.IMPORTANCE_HIGH, true)
        notifyEvent(context, CHANNEL_ADHAN_ALERT, "حان وقت صلاة $name", "حيّ على الصلاة")
    }
    fun nextPrayerReminderText(context: Context): String {
        // Quran quotations and hadiths with established references. Rotate without repeats until the pool is exhausted.
        val reminders = listOf(
            "v_nisa103" to "﴿إِنَّ الصَّلَاةَ كَانَتْ عَلَى الْمُؤْمِنِينَ كِتَابًا مَوْقُوتًا﴾ — النساء: 103",
            "v_baqara238" to "﴿حَافِظُوا عَلَى الصَّلَوَاتِ وَالصَّلَاةِ الْوُسْطَىٰ﴾ — البقرة: 238",
            "v_ankabut45" to "﴿وَأَقِمِ الصَّلَاةَ إِنَّ الصَّلَاةَ تَنْهَىٰ عَنِ الْفَحْشَاءِ وَالْمُنْكَرِ﴾ — العنكبوت: 45",
            "v_baqara45" to "﴿وَاسْتَعِينُوا بِالصَّبْرِ وَالصَّلَاةِ﴾ — البقرة: 45",
            "h_muslim223" to "قال رسول الله ﷺ: «الصلاة نور» — صحيح مسلم (223)",
            "h_bukhari527" to "سُئل النبي ﷺ: أي العمل أحب إلى الله؟ قال: «الصلاة على وقتها» — صحيح البخاري (527)، وصحيح مسلم (85)",
            "h_muslim482" to "قال رسول الله ﷺ: «أقرب ما يكون العبد من ربه وهو ساجد، فأكثروا الدعاء» — صحيح مسلم (482)",
            "h_bukhari843" to "قال رسول الله ﷺ: «من سبح الله في دبر كل صلاة ثلاثًا وثلاثين...» — صحيح البخاري (843)"
        )
        val p = prefs(context)
        val used = (p.getStringSet("reminder_used", emptySet<String>()) ?: emptySet<String>()).toMutableSet()
        if (used.size >= reminders.size) used.clear()
        val available = reminders.filter { it.first !in used }
        val item = available[((System.currentTimeMillis() / 1000L) % available.size).toInt()]
        used.add(item.first)
        p.edit().putStringSet("reminder_used", used).apply()
        return item.second
    }

    private fun showFloatingReminder(context: Context, title: String, text: String) {
        FloatingBubbleService.showPrayerReminder(context, title, text)
    }

    fun postBefore(context: Context, name: String) {
        ensureChannel(context, CHANNEL_REMIND, "تذكيرات الصلاة", NotificationManager.IMPORTANCE_DEFAULT, false)
        val title = "تذكير قبل أذان $name"
        val verse = nextPrayerReminderText(context)
        val body = "تهيئي للصلاة 🌿\n$verse"
        showFloatingReminder(context, title, body)
        notifyEvent(context, CHANNEL_REMIND, "اقترب وقت صلاة $name", body)
    }
    private fun prayerResponseAction(context: Context, name: String, done: Boolean, label: String): Notification.Action {
        val response = Intent(context, PrayerResponseReceiver::class.java).apply {
            action = PrayerResponseReceiver.ACTION_RESPONSE
            putExtra(PrayerResponseReceiver.EXTRA_NAME, name.take(20))
            putExtra(PrayerResponseReceiver.EXTRA_DONE, done)
        }
        val requestCode = ("prayer-response|" + name + "|" + done).hashCode() and 0x7fffffff
        val pi = PendingIntent.getBroadcast(context, requestCode, response,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        val icon = if (done) android.R.drawable.checkbox_on_background else android.R.drawable.ic_menu_info_details
        return Notification.Action.Builder(Icon.createWithResource(context, icon), label, pi).build()
    }

    private fun notifyPrayerFollowup(context: Context, title: String, text: String, name: String) {
        val open = Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP
            putExtra("openTab", "prayer")
        }
        val pi = PendingIntent.getActivity(context, 7402, open,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        val notification = Notification.Builder(context, CHANNEL_REMIND)
            .setSmallIcon(android.R.drawable.ic_dialog_info)
            .setContentTitle(title)
            .setContentText(text)
            .setStyle(Notification.BigTextStyle().bigText(text))
            .setContentIntent(pi)
            .addAction(prayerResponseAction(context, name, true, "نعم، صليت"))
            .addAction(prayerResponseAction(context, name, false, "ليس بعد"))
            .setAutoCancel(true)
            .build()
        try {
            context.getSystemService(NotificationManager::class.java)
                .notify((CHANNEL_REMIND + title).hashCode() and 0x7fffffff, notification)
        } catch (_: SecurityException) { }
    }

    fun postAfter(context: Context, name: String, askFollowup: Boolean = true) {
        ensureChannel(context, CHANNEL_REMIND, "تذكيرات الصلاة", NotificationManager.IMPORTANCE_DEFAULT, false)
        val follow = if (askFollowup) "\nهل أديت الصلاة؟ اختاري إجابتك من الإشعار." else "\nتذكّري تسجيل إنجاز الصلاة في نور."
        val title = "تذكير بعد صلاة $name"
        val body = nextPrayerReminderText(context) + follow
        showFloatingReminder(context, title, body)
        if (askFollowup) notifyPrayerFollowup(context, title, body, name)
        else notifyEvent(context, CHANNEL_REMIND, title, body)
    }
}
