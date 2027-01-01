package dz.alislah.app

import android.app.Notification
import android.app.AppOpsManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Intent
import android.content.Context
import android.content.res.ColorStateList
import android.media.AudioAttributes
import android.graphics.Color
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.drawable.BitmapDrawable
import android.graphics.PixelFormat
import android.graphics.RectF
import android.graphics.Rect
import android.graphics.Typeface
import android.os.Build
import android.os.IBinder
import android.os.Handler
import android.os.Looper
import android.os.Bundle
import android.provider.Settings
import android.view.Gravity
import android.view.Surface
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup
import android.content.res.Configuration
import android.webkit.WebChromeClient
import android.webkit.PermissionRequest
import android.Manifest
import android.content.pm.PackageManager
import android.webkit.WebView
import android.webkit.WebViewClient
import android.webkit.JavascriptInterface
import android.widget.LinearLayout
import android.widget.FrameLayout
import android.view.WindowManager
import android.util.DisplayMetrics
import android.widget.TextView
import android.widget.ImageView
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import java.util.Locale

class FloatingBubbleService : Service() {
    private lateinit var windowManager: WindowManager
    private var bubble: View? = null
    private var params: WindowManager.LayoutParams? = null
    private var bubbleAutoHiddenOrigin: Pair<Int, Int>? = null
    private var startX = 0
    private var startY = 0
    private var touchX = 0f
    private var touchY = 0f
    private var dragged = false
    private var downAt = 0L
    private var lastTapAt = 0L
    private var pendingMainTap: Runnable? = null
    private var mainLongPressRunnable: Runnable? = null
    private var mainLongPressTriggered = false
    private var longPressTriggeredAction = ""
    private var speakingTapConsumed = false
    private var lastBubbleScreenWidth = 0
    private var lastBubbleScreenHeight = 0
    private var lastDisplayRotation = Surface.ROTATION_0
    private var lastConfigOrientation = Configuration.ORIENTATION_UNDEFINED
    // Keep independent anchor positions for portrait and landscape. Returning to an
    // orientation restores its saved edge/position instead of reusing rotated pixels.
    private var portraitAnchorXRatio: Float? = null
    private var portraitAnchorYRatio: Float? = null
    private var landscapeAnchorXRatio: Float? = null
    private var landscapeAnchorYRatio: Float? = null
    private var orbitRotation = 0.0
    private var closeButton: TextView? = null
    private var closeParams: WindowManager.LayoutParams? = null
    private var quickMenu: View? = null
    private var quickMenuRefreshGeneration = 0
    private var quickMenuParams: WindowManager.LayoutParams? = null
    private val bubbleIconCache = HashMap<String, Bitmap>()
    private var activeSideIconStyle = 0
    private var bubbleHint: BubbleHint? = null
    private data class MiniOverlayWindow(
        val id: String,
        val command: String,
        val root: LinearLayout,
        val params: WindowManager.LayoutParams,
        val web: WebView,
        val footer: LinearLayout,
        var expanded: Boolean,
        var pinned: Boolean,
        var minimized: Boolean,
        var pageReady: Boolean = false
    )
    private val miniWindows = LinkedHashMap<String, MiniOverlayWindow>()
    // One warm WebView is prepared while the floating bubble is idle. The most recently
    // closed, fully loaded window is retained so reopening the same service is immediate.
    private var prewarmedMiniWebView: WebView? = null
    @Volatile private var bubbleIconWarmupRunning = false
    private var bubbleIconWarmupScheduleToken = 0
    private var prewarmedMiniWebViewReady = false
    private var prewarmedMiniWebViewLoading = false
    private var prewarmedMiniWebViewFailed = false
    private var prewarmedMiniWindowKey: String? = null
    private var cachedMiniWindow: MiniOverlayWindow? = null
    private var miniWindowsRestored = false
    private var activeMiniAssistantWebView: WebView? = null
    private var activeMiniAssistantWindowKey: String? = null
    private var activeMiniAssistantReady = false
    private var tts: TextToSpeech? = null
    private var assistantRecognizer: SpeechRecognizer? = null
    private var quickAsk: QuickAsk? = null
    private var quickAskRecognizer: SpeechRecognizer? = null
    private var quickAskVoiceOk: ((String) -> Unit)? = null
    private var quickAskVoiceFail: ((String) -> Unit)? = null
    private var quickAskVoicePending = false
    private var bubbleHiddenByFullscreen = false
    @Volatile private var foregroundQueryRunning = false
    private val fullscreenCheck = object : Runnable {
        override fun run() {
            try {
                val hideAnyFullscreen = prefs().getBoolean("bubbleHideFullscreenEnabled", false)
                val a11yFullscreen = hideAnyFullscreen && AccessibilityChecks.isEnabled(this@FloatingBubbleService) &&
                    FullscreenState.active && FullscreenState.pkg != packageName
                if (a11yFullscreen) {
                    setBubbleHiddenByFullscreen(true)
                } else {
                    val enabled = prefs().getBoolean("bubbleHideGamesEnabled", false)
                    val allowed = hasUsageStatsPermission()
                    if (!enabled || !allowed) setBubbleHiddenByFullscreen(false)
                    else {
                        // UsageStats is a binder call plus an event scan; never run it on the UI thread.
                        if (!foregroundQueryRunning) {
                            foregroundQueryRunning = true
                            Thread {
                                var hide: Boolean? = null
                                try {
                                    val foreground = ForegroundTracker.currentPackage(this@FloatingBubbleService)
                                    if (foreground != null) {
                                        hide = FullscreenRules.shouldHide(true, foreground, packageName,
                                            ForegroundTracker.isGameOrVideo(this@FloatingBubbleService, foreground))
                                    }
                                } catch (_: Exception) { }
                                handler.post {
                                    foregroundQueryRunning = false
                                    val result = hide
                                    if (result != null && !serviceDestroying) setBubbleHiddenByFullscreen(result)
                                }
                            }.start()
                        }
                    }
                }
                updateLivePrayerCountdown()
                updatePrayerRing()
            } catch (_: Exception) { setBubbleHiddenByFullscreen(false) }
            handler.postDelayed(this, 2500L)
        }
    }
    private var assistantListening = false
    private var lastSpokenReply = ""
    private var networkArabicVoice: android.speech.tts.Voice? = null
    private var localArabicVoice: android.speech.tts.Voice? = null
    private var pendingFallbackText = ""
    private var fallbackAttempted = false
    private var ttsReady = false
    @Volatile private var assistantSpeaking = false
    private val pollReply = object : Runnable { override fun run() { speakLatestReply(); if (assistantPanel != null) handler.postDelayed(this, 1800L) } }
    private var assistantPanel: View? = null
    private var assistantPanelPinned = false
    private var assistantWebView: WebView? = null
    private var activeOverlayCommand: String? = null
    private var overlayPageReady = false
    private val pendingOverlayScripts = ArrayDeque<String>()
    private var adhanPlaying = false
    private var adhanMuteBubble: TextView? = null
    private var adhanMuteParams: WindowManager.LayoutParams? = null
    private var assistantStopBubble: TextView? = null
    private var assistantStopParams: WindowManager.LayoutParams? = null
    @Volatile private var autoListenAfterSpeech = false
    private var currentReminderTitle = ""
    private var currentReminderText = ""
    private var reminderCardVisible = false
    private var reminderSpeechActive = false
    private var reminderCardView: LinearLayout? = null
    private var reminderCardParams: WindowManager.LayoutParams? = null
    private var reminderArrowView: TextView? = null
    private var reminderArrowParams: WindowManager.LayoutParams? = null
    private var reminderStopView: TextView? = null
    private var reminderStopParams: WindowManager.LayoutParams? = null
    private var reminderActionBar: LinearLayout? = null
    @Volatile private var bubbleState: String = "idle"
    private val handler = Handler(Looper.getMainLooper())
    @Volatile private var serviceDestroying = false
    private val prewarmMiniOverlayRunnable = Runnable { if (!serviceDestroying) prewarmMiniOverlayWebView() }
    private var prayerOrbitBubbleView: PrayerOrbitBubbleView? = null
    private val prayerCountdownTicker = object : Runnable {
        override fun run() {
            if (bubble == null) { handler.removeCallbacks(this); return }
            updatePrayerRing()
            handler.postDelayed(this, 1000L)
        }
    }
    private val fadeBubbleWhenIdle = Runnable {
        val view = bubble
        val lp = params
        if (view != null && lp != null && quickMenu == null && !adhanPlaying && !assistantSpeaking && !reminderCardVisible) {
            val edge = (view as? MainBubbleView)?.capsuleEdge ?: "circle"
            // Edge-docked capsules slide partly beyond the display after inactivity,
            // leaving a large, tappable portion visible. The first touch restores the
            // exact saved position before gesture handling begins.
            if (edge == "left" || edge == "right" || edge == "top" || edge == "bottom") {
                if (bubbleAutoHiddenOrigin == null) {
                    bubbleAutoHiddenOrigin = Pair(lp.x, lp.y)
                    val remain = (minOf(lp.width, lp.height) * 0.62f).toInt()
                    when (edge) {
                        "left" -> lp.x -= (lp.width - remain).coerceAtLeast(0)
                        "right" -> lp.x += (lp.width - remain).coerceAtLeast(0)
                        "top" -> lp.y -= (lp.height - remain).coerceAtLeast(0)
                        "bottom" -> lp.y += (lp.height - remain).coerceAtLeast(0)
                    }
                    try { windowManager.updateViewLayout(view, lp) } catch (_: Exception) { bubbleAutoHiddenOrigin = null }
                    view.post { syncAdhanMuteBubble(); syncAssistantStopBubble(); syncReminderOverlay(lp) }
                }
            }
            view.alpha = bubbleAlpha() * 0.78f
        }
    }

    private fun restoreAutoHiddenBubble() {
        val origin = bubbleAutoHiddenOrigin ?: return
        val view = bubble ?: return
        val lp = params ?: return
        lp.x = origin.first
        lp.y = origin.second
        bubbleAutoHiddenOrigin = null
        view.alpha = bubbleAlpha()
        try { windowManager.updateViewLayout(view, lp) } catch (_: Exception) { }
        view.post { syncAdhanMuteBubble(); syncAssistantStopBubble(); syncReminderOverlay(lp) }
    }
    private val assistantNoSpeechTimeout = Runnable {
        if (assistantListening) {
            assistantListening = false
            setBubbleState("idle")
            stopAssistantRecognizer()
            overlaySpeechStatus("انتهى الاستماع بعد 3 ثوانٍ دون كلام.")
        }
    }
    private val reshowBubble = Runnable { showBubble() }

    override fun onCreate() {
        super.onCreate()
        liveInstance = this
        adhanPlaying = prefs().getBoolean("adhanPlaying", false)
        createChannel()
        tts = TextToSpeech(this) { status ->
            if (status == TextToSpeech.SUCCESS) {
                ttsReady = true
                configureAssistantVoice()
                tts?.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
                    override fun onStart(utteranceId: String?) { handler.post { setAssistantSpeaking(true) } }
                    override fun onDone(utteranceId: String?) {
                        handler.post {
                            setAssistantSpeaking(false)
                            if (reminderSpeechActive) { reminderSpeechActive = false; reminderStopView?.visibility = View.GONE }
                            if (autoListenAfterSpeech && assistantPanel != null) {
                                autoListenAfterSpeech = false
                                handler.postDelayed({ if (assistantPanel != null && !assistantListening) startAssistantListening() }, 350L)
                            }
                        }
                        fallbackAttempted = false; pendingFallbackText = ""
                    }
                    override fun onError(utteranceId: String?) { handler.post { setAssistantSpeaking(false) }; retryWithLocalArabicVoice() }
                    override fun onError(utteranceId: String?, errorCode: Int) { handler.post { setAssistantSpeaking(false) }; retryWithLocalArabicVoice() }
                })
                if (pendingFallbackText.isNotBlank()) speak(pendingFallbackText)
            }
        }
        startForeground(4107, buildNotification())
        // Background speech/playback actions may use this service while the bubble is disabled.
        // Restore the overlay only when the user explicitly enabled it.
        if (prefs().getBoolean("overlayEnabled", false) &&
            (Build.VERSION.SDK_INT < Build.VERSION_CODES.M || Settings.canDrawOverlays(this))) {
            prewarmBubbleIconCache()
            showBubble()
            // Initialize the same NOOR page engine before the first tap, not during it.
            scheduleMiniOverlayPrewarm()
        }
        handler.removeCallbacks(fullscreenCheck)
        handler.postDelayed(fullscreenCheck, 1200L)
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            ACTION_ANSWERED -> {
                handler.removeCallbacks(reshowBubble)
                // Do not tear down time-critical controls while adhan/reminder audio is active.
                if (adhanPlaying || reminderCardVisible || assistantSpeaking) {
                    hideQuickMenu()
                } else hideBubble()
            }
            ACTION_HIDE_PANEL -> hideAssistantOverlay()
            ACTION_START_ASSISTANT_LISTENING -> startAssistantListening()
            ACTION_STOP_ASSISTANT_LISTENING -> stopAssistantListening()
            ACTION_ASSISTANT_MIC_PERMISSION_RESULT -> {
                if (intent.getBooleanExtra(EXTRA_ASSISTANT_MIC_GRANTED, false)) {
                    if (quickAskVoicePending && quickAsk?.isShowing == true) {
                        quickAskVoicePending = false
                        startQuickAskVoice()
                    } else startAssistantListening()
                } else {
                    quickAskVoicePending = false
                    quickAskVoiceFail?.invoke("لم يُمنح إذن الميكروفون. يمكنك الكتابة بدلًا من ذلك.")
                    overlaySpeechStatus("لم يُمنح إذن الميكروفون. يمكنك تفعيله من إعدادات التطبيق.")
                }
            }
            ACTION_STOP_SPEECH -> stopAssistantSpeech()
            ACTION_SET_BUBBLE_STATE -> setBubbleState(intent.getStringExtra(EXTRA_BUBBLE_STATE) ?: "idle")
            ACTION_DATA_UPDATED -> refreshBubbleIndicator()
            ACTION_REFRESH_BUBBLE_CONFIG -> {
                refreshSavedBubbleIcons()
                prewarmBubbleIconCache()
                if (prefs().getBoolean("overlayEnabled", false) &&
                    (Build.VERSION.SDK_INT < Build.VERSION_CODES.M || Settings.canDrawOverlays(this)) &&
                    !prefs().getBoolean("bubbleHideGamesEnabled", false) && !prefs().getBoolean("bubbleHideFullscreenEnabled", false)) {
                    setBubbleHiddenByFullscreen(false)
                    if (bubble == null) showBubble() else refreshBubbleAppearance()
                    // The overlay may have been enabled after this service was already running.
                    // Warm the app shell on that path as well, not only from onCreate().
                    scheduleMiniOverlayPrewarm()
                }
                updateLivePrayerCountdown()
            }
            ACTION_RESTORE_AFTER_BOOT -> {
                if (prefs().getBoolean("overlayEnabled", false) &&
                    (Build.VERSION.SDK_INT < Build.VERSION_CODES.M || Settings.canDrawOverlays(this))) {
                    if (bubble == null) showBubble()
                    scheduleMiniOverlayPrewarm()
                    handler.postDelayed({
                        if (bubble == null && prefs().getBoolean("overlayEnabled", false)) showBubble()
                        val result = if (bubble != null) "bubble_shown" else "bubble_not_visible"
                        prefs().edit().putString("lastBootRestoreStatus", result)
                            .putLong("lastBootRestoreVerifiedAt", System.currentTimeMillis()).apply()
                    }, 1400L)
                } else {
                    prefs().edit().putString("lastBootRestoreStatus", "blocked_or_disabled").apply()
                    stopSelf()
                }
            }
            ACTION_SPEAK_TEST -> speak("مرحبًا بك في الإصلاح. هذا اختبار لصوت المساعد العربي.")
            ACTION_SPEAK_TEXT -> speak(intent.getStringExtra(EXTRA_SPEAK_TEXT) ?: "")
            ACTION_ADHAN_STARTED -> applyAdhanBubbleState(true)
            ACTION_ADHAN_STOPPED -> applyAdhanBubbleState(false)
            ACTION_SHOW_REMINDER -> {
                val title = intent.getStringExtra(EXTRA_REMINDER_TITLE) ?: "تذكير الصلاة"
                val body = intent.getStringExtra(EXTRA_REMINDER_TEXT) ?: ""
                if (body.isNotBlank() && ensureBubbleForTimedEvent()) showPrayerReminder(title, body, true)
            }
            ACTION_SHOW_FOR_EVENT -> {
                handler.removeCallbacks(reshowBubble)
                if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M || Settings.canDrawOverlays(this))
                    showFollowupOverlay(intent.getStringExtra(EXTRA_FOLLOWUP_TEXT).orEmpty())
            }
            ACTION_MOVE_BUBBLE_LEFT -> moveBubbleToLeftEdge()
            else -> if (prefs().getBoolean("overlayEnabled", false) && bubble == null &&
                (Build.VERSION.SDK_INT < Build.VERSION_CODES.M || Settings.canDrawOverlays(this))) showBubble()
        }
        return START_STICKY
    }

    private fun applyAdhanBubbleState(active: Boolean) {
        adhanPlaying = active
        prefs().edit().putBoolean("adhanPlaying", active).apply()
        if (active) {
            handler.removeCallbacks(fadeBubbleWhenIdle)
            applyBubbleAlpha()
            // ACTION_ANSWERED can hide the main bubble without stopping this service.
            ensureBubbleForTimedEvent()
            bubble?.invalidate()
            showAdhanMuteBubble()
        } else {
            bubble?.invalidate()
            hideAdhanMuteBubble()
            scheduleIdleBubbleFade()
        }
    }

    /** Restore the anchor after an earlier ACTION_ANSWERED hid it; timed overlays depend on it. */
    private fun ensureBubbleForTimedEvent(): Boolean {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && !Settings.canDrawOverlays(this)) return false
        val enabled = getSharedPreferences("noor_native", MODE_PRIVATE).getBoolean("overlayEnabled", false)
        if (!enabled) return false
        if (bubble == null) showBubble()
        return bubble != null
    }

    private fun hideBubble() {
        bubble?.let { try { windowManager.removeView(it) } catch (_: Exception) {} }
        bubble = null
        params = null
        hideCloseButton()
        bubbleHint?.dismiss(); bubbleHint = null
        hideQuickMenu()
        hideReminderViews()
        hideAdhanMuteBubble()
        hideAssistantStopBubble()
        closeAllMiniWindows()
    }

    private fun hideQuickMenu() {
        quickMenuRefreshGeneration++
        quickMenu?.let { try { windowManager.removeView(it) } catch (_: Exception) {} }
        quickMenu = null
        quickMenuParams = null
        prayerOrbitBubbleView = null
    }

    /**
     * Builds the same full NOOR page engine used by the main application. A single instance
     * is warmed while idle and handed to the first floating window, avoiding cold startup
     * work on the user's tap.
     */
    /**
     * Push a committed native data revision to every live floating page.
     * Each page compares revisions before applying it, so this is safe for the
     * source window too and prevents competing WebViews from silently diverging.
     */
    private fun notifyFloatingPagesDataChanged() {
        val script = "window.__alislahSync&&window.__alislahSync();"
        val targets = LinkedHashSet<WebView>()
        miniWindows.values.forEach { targets.add(it.web) }
        cachedMiniWindow?.let { targets.add(it.web) }
        prewarmedMiniWebView?.let { targets.add(it) }
        targets.forEach { web ->
            try { web.post { try { web.evaluateJavascript(script, null) } catch (_: Exception) { } } }
            catch (_: Exception) { }
        }
    }

    private fun createMiniOverlayWebView(closeAction: () -> Unit): WebView {
        return WebView(this).apply {
            setBackgroundColor(Color.rgb(243, 247, 245))
            isVerticalScrollBarEnabled = true
            isHorizontalScrollBarEnabled = false
            overScrollMode = View.OVER_SCROLL_IF_CONTENT_SCROLLS
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.databaseEnabled = true
            settings.safeBrowsingEnabled = true
            settings.mixedContentMode = android.webkit.WebSettings.MIXED_CONTENT_NEVER_ALLOW
            settings.mediaPlaybackRequiresUserGesture = false
            settings.allowFileAccess = false
            settings.allowContentAccess = false
            addJavascriptInterface(OverlayNativeBridge(this, closeAction), "AndroidUsage")
            addJavascriptInterface(object {
                @JavascriptInterface fun getAppDataJson(): String =
                    prefs().getString("noor_app_data", "{}") ?: "{}"
                @JavascriptInterface fun getEyeBreakContentCache(): String =
                    prefs().getString("eyeBreakContentCache", "{}") ?: "{}"
                @JavascriptInterface fun saveAppDataJson(json: String) {
                    if (json.length <= 2_000_000) {
                        prefs().edit().putString("noor_app_data", json).apply()
                        handler.post { refreshBubbleIndicator(); notifyFloatingPagesDataChanged() }
                    }
                }
                @JavascriptInterface fun setBubbleState(state: String) {
                    handler.post { this@FloatingBubbleService.setBubbleState(state) }
                }
                @JavascriptInterface fun saveEyeBreakContentCache(json: String) {
                    if (json.length <= 1_000_000) {
                        prefs().edit().putString("eyeBreakContentCache", json).apply()
                    }
                }
            }, "NOORStore")
            webChromeClient = object : WebChromeClient() {
                override fun onPermissionRequest(request: PermissionRequest) {
                    val hasAudio = checkSelfPermission(Manifest.permission.RECORD_AUDIO) ==
                        PackageManager.PERMISSION_GRANTED
                    if (hasAudio && request.resources.contains(PermissionRequest.RESOURCE_AUDIO_CAPTURE)) {
                        request.grant(arrayOf(PermissionRequest.RESOURCE_AUDIO_CAPTURE))
                    } else {
                        request.deny()
                    }
                }
            }
        }
    }

    private fun scheduleMiniOverlayPrewarm() {
        if (serviceDestroying) return
        handler.removeCallbacks(prewarmMiniOverlayRunnable)
        handler.postDelayed(prewarmMiniOverlayRunnable, 450L)
    }

    /** Preload the real app shell while the floating bubble is idle. */
    private fun prewarmMiniOverlayWebView() {
        if (serviceDestroying) return
        if (prewarmedMiniWebView != null || miniWindows.isNotEmpty() || cachedMiniWindow != null) return
        if (!prefs().getBoolean("overlayEnabled", false)) return
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && !Settings.canDrawOverlays(this)) return

        val web = try {
            createMiniOverlayWebView {
                prewarmedMiniWindowKey?.let { key -> closeMiniWindow(key) }
            }
        } catch (_: Exception) {
            return
        }
        prewarmedMiniWebView = web
        prewarmedMiniWebViewReady = false
        prewarmedMiniWebViewFailed = false
        prewarmedMiniWebViewLoading = true
        web.webViewClient = object : WebViewClient() {
            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                if (view === prewarmedMiniWebView) {
                    prewarmedMiniWebViewReady = true
                    prewarmedMiniWebViewLoading = false
                    prewarmedMiniWebViewFailed = false
                }
            }

            override fun onReceivedError(
                view: WebView?,
                request: android.webkit.WebResourceRequest?,
                error: android.webkit.WebResourceError?
            ) {
                super.onReceivedError(view, request, error)
                if (view === prewarmedMiniWebView && request?.isForMainFrame != false) {
                    prewarmedMiniWebViewLoading = false
                    prewarmedMiniWebViewFailed = true
                }
            }
        }
        try {
            web.loadUrl("file:///android_asset/index.html?noorOverlay=1")
        } catch (_: Exception) {
            prewarmedMiniWebViewLoading = false
            prewarmedMiniWebViewFailed = true
        }
    }

    private fun destroyMiniOverlayWebView(web: WebView) {
        try { web.stopLoading() } catch (_: Exception) { }
        try { web.loadUrl("about:blank") } catch (_: Exception) { }
        try { web.removeJavascriptInterface("AndroidUsage") } catch (_: Exception) { }
        try { web.removeJavascriptInterface("NOORStore") } catch (_: Exception) { }
        try { web.destroy() } catch (_: Exception) { }
    }

    private fun destroyMiniOverlayWindow(item: MiniOverlayWindow) {
        try { windowManager.removeView(item.root) } catch (_: Exception) { }
        destroyMiniOverlayWebView(item.web)
        if (prewarmedMiniWindowKey == item.id) prewarmedMiniWindowKey = null
    }

    private fun destroyCachedMiniWindow() {
        val cached = cachedMiniWindow ?: return
        cachedMiniWindow = null
        destroyMiniOverlayWindow(cached)
    }

    private fun destroyPrewarmedMiniOverlayWebView() {
        val web = prewarmedMiniWebView ?: return
        prewarmedMiniWebView = null
        prewarmedMiniWebViewReady = false
        prewarmedMiniWebViewLoading = false
        prewarmedMiniWebViewFailed = false
        destroyMiniOverlayWebView(web)
    }

    private fun miniWindowTitle(command: String): String = when (command) {
        "plan", "tasks" -> "المهام والخطة"
        "behavior", "analytics", "report" -> "تحليل العادات"
        "settings" -> "الإعدادات"
        "themes" -> "المظاهر"
        "backup" -> "النسخ الاحتياطي"
        "family" -> "الأسرة"
        "prayer" -> "الصلاة والأذان"
        "adhkar" -> "الأذكار"
        "quran" -> "المصحف الشريف"
        "worship", "wird", "khatma" -> "الورد والختمة"
        "calendar" -> "التقويم الهجري"
        "qibla" -> "اتجاه القبلة"
        "habits" -> "العادات"
        "voice" -> "صوت المساعد"
        "ask", "assistant" -> "المساعد الإسلامي"
        "eye" -> "راحة العين"
        "question" -> "سؤال متابعة"
        "content", "events" -> "إسلاميات ومناسبات"
        "audio", "recitation" -> "التلاوة"
        "downloads", "download" -> "التنزيلات"
        "tafsir" -> "التفسير"
        "more", "about", "miniDashboard", "testcenter" -> "خدمات نور"
        else -> "خدمات نور"
    }

    /** Opens a complete NOOR service page in its own resizable Android overlay window. */
    private fun openMiniWindow(command: String) {
        if (command == "closeWindows") { hideAssistantOverlay(); closeAllMiniWindows(); return }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && !Settings.canDrawOverlays(this)) { launchMainApp(); return }
        if (bubble == null) showBubble()
        if (bubble == null) { launchMainApp(); return }
        val key = command.take(32)
        miniWindows[key]?.let { it.root.visibility = View.VISIBLE; bringMiniWindowToFront(key); return }
        cachedMiniWindow?.let { cached ->
            if (cached.id == key) {
                cachedMiniWindow = null
                try {
                    cached.web.onResume()
                    cached.root.visibility = View.VISIBLE
                    windowManager.addView(cached.root, cached.params)
                    // Refresh the page model from the shared NOOR storage before interaction.
                    cached.web.evaluateJavascript("window.__alislahSync&&window.__alislahSync();", null)
                    miniWindows[key] = cached
                    if (cached.command == "ask" || cached.command == "voice") {
                        activeMiniAssistantWebView = cached.web
                        activeMiniAssistantWindowKey = key
                        activeMiniAssistantReady = cached.pageReady
                    }
                    bringMiniWindowToFront(key)
                    persistMiniWindowState()
                    return
                } catch (_: Exception) {
                    destroyMiniOverlayWindow(cached)
                }
            } else {
                // Keep at most one detached WebView alive to avoid memory pressure on Android 8.1.
                destroyCachedMiniWindow()
            }
        }
        if (miniWindows.size >= 4) {
            android.widget.Toast.makeText(this,"يمكن إبقاء أربع نوافذ خدمية مفتوحة معًا حفاظًا على سرعة الهاتف. أغلق نافذة غير مستخدمة أولًا.",android.widget.Toast.LENGTH_LONG).show()
            return
        }
        val d = resources.displayMetrics.density
        val screenW = resources.displayMetrics.widthPixels.coerceAtLeast(1)
        val screenH = resources.displayMetrics.heightPixels.coerceAtLeast(1)
        val maxW = (screenW-12*d).toInt().coerceAtLeast(1)
        val maxH = (screenH-24*d).toInt().coerceAtLeast(1)
        val minW = (210*d).toInt().coerceAtMost(maxW)
        val minH = (148*d).toInt().coerceAtMost(maxH)
        val quranWindow = command == "quran"
        val defaultWidth = (if(quranWindow) screenW*.97f else screenW*.88f).toInt().coerceIn(minW,maxW)
        val defaultHeight = (if(quranWindow) screenH*.96f else screenH*.82f).toInt().coerceIn(minH,maxH)

        val root = LinearLayout(this).apply {
            orientation=LinearLayout.VERTICAL
            setPadding(0,0,0,0)
            background=android.graphics.drawable.GradientDrawable().apply {
                setColor(Color.WHITE); cornerRadius=17*d
                setStroke((1*d).toInt().coerceAtLeast(1),Color.rgb(190,219,207))
            }
            elevation=30*d; clipToOutline=true; isFocusable=true; isFocusableInTouchMode=true
            setOnTouchListener { _,event ->
                if(event.actionMasked==MotionEvent.ACTION_OUTSIDE) {
                    val item=miniWindows[key]
                    if(item!=null && !item.pinned) closeMiniWindow(key)
                    true
                } else false
            }
        }
        val header=LinearLayout(this).apply {
            orientation=LinearLayout.HORIZONTAL; gravity=Gravity.CENTER_VERTICAL
            setPadding((5*d).toInt(),0,(3*d).toInt(),0)
            setBackgroundColor(Color.rgb(23,107,91))
        }
        val title=TextView(this).apply {
            text="نور · "+miniWindowTitle(command); textSize=13f
            typeface=Typeface.DEFAULT_BOLD; setTextColor(Color.WHITE)
            gravity=Gravity.CENTER_VERTICAL; maxLines=1
            ellipsize=android.text.TextUtils.TruncateAt.END
            contentDescription="اسحب من هنا لتحريك نافذة "+miniWindowTitle(command)
            layoutParams=LinearLayout.LayoutParams(0,(42*d).toInt(),1f)
        }
        fun miniButton(label:String,description:String,color:Int=Color.rgb(43,91,79),action:()->Unit):TextView =
            TextView(this).apply {
                text=label; textSize=17f; gravity=Gravity.CENTER; setTextColor(Color.WHITE)
                contentDescription=description
                background=android.graphics.drawable.GradientDrawable().apply { cornerRadius=8*d; setColor(color) }
                layoutParams=LinearLayout.LayoutParams((32*d).toInt(),(34*d).toInt()).apply { marginStart=(2*d).toInt() }
                setOnClickListener { action() }
            }

        lateinit var lp:WindowManager.LayoutParams
        val warmWeb = prewarmedMiniWebView
        val warmWasReady = prewarmedMiniWebViewReady
        val warmWasLoading = prewarmedMiniWebViewLoading
        val warmHadFailed = prewarmedMiniWebViewFailed
        val web = if (warmWeb != null) {
            prewarmedMiniWebView = null
            prewarmedMiniWebViewReady = false
            prewarmedMiniWebViewLoading = false
            prewarmedMiniWebViewFailed = false
            prewarmedMiniWindowKey = key
            warmWeb
        } else {
            createMiniOverlayWebView { closeMiniWindow(key) }
        }

        val miniPageClient = object : WebViewClient() {
            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                val target = overlayTargetFor(command)
                val script = """
                    (function(){
                      var target=__NOOR_TARGET__;
                      var requestedTarget=target;
                      document.querySelectorAll('header.top,.hero,.stats,.tabs,.top-actions,.footer,#alislahFloat,#alislahCheckin,#nativeOverlayControls').forEach(function(el){el.style.setProperty('display','none','important');});
                      var app=document.querySelector('.app');
                      if(app)app.style.cssText='width:100%;max-width:none;height:100%;min-height:0;margin:0;padding:0;overflow:hidden;';
                      document.documentElement.style.cssText='height:100%;width:100%;overflow:hidden;';
                      document.body.style.cssText='height:100%;width:100%;margin:0;padding:0;background:#f3f7f5;overflow:hidden;';
                      if(window.ALI&&typeof window.ALI.tab==='function')window.ALI.tab(target);
                      else document.querySelectorAll('.view').forEach(function(x){x.classList.toggle('active',x.id===target);});
                      var panel=document.getElementById(target);
                      if(!panel){target='more';panel=document.getElementById('more');}
                      window.__alislahOverlayTarget=target;
                      if(panel){panel.style.setProperty('display','block','important');panel.style.setProperty('height','100%','important');panel.style.setProperty('min-height','0','important');panel.style.setProperty('max-height','100%','important');panel.style.setProperty('overflow-y','auto','important');panel.style.setProperty('overflow-x','hidden','important');panel.style.setProperty('margin','0','important');panel.style.setProperty('padding','7px','important');panel.style.setProperty('box-sizing','border-box','important');}
                      if(target==='quran'){
                        var q=document.getElementById('quran'),r=document.getElementById('quranReader');
                        if(q){q.style.setProperty('height','100%','important');q.style.setProperty('min-height','0','important');q.style.setProperty('padding','0','important');q.style.setProperty('overflow','hidden','important');}
                        if(r){r.style.setProperty('height','100%','important');r.style.setProperty('min-height','0','important');r.style.setProperty('width','100%','important');r.style.setProperty('overflow','hidden','important');}
                        if(app){app.style.setProperty('height','100%','important');app.style.setProperty('min-height','0','important');}
                        // The native mini-window selects the view directly; notify the Quran reader so it loads the saved edition/page.
                        document.dispatchEvent(new CustomEvent('alislah:tab',{detail:'quran'}));
                      }
                      var chat=document.querySelector('#assistant .chat');if(chat){chat.style.setProperty('min-height','0','important');chat.style.setProperty('height','auto','important');}
                      var messages=document.getElementById('messages');if(messages){messages.style.setProperty('max-height','none','important');messages.style.setProperty('min-height','50px','important');}
                      return true;
                    })();
                """.trimIndent().replace("__NOOR_TARGET__", org.json.JSONObject.quote(target))
                val loaded = view ?: return
                loaded.evaluateJavascript(script) {
                    handler.post {
                        val item = miniWindows[key]
                        if (item != null) {
                            item.pageReady = true
                            title.text = "نور · " + miniWindowTitle(command)
                            if (command == "ask" || command == "voice") {
                                activeMiniAssistantWebView = loaded
                                activeMiniAssistantWindowKey = key
                                activeMiniAssistantReady = true
                            }
                            if (item.minimized) {
                                loaded.visibility = View.GONE
                                item.footer.visibility = View.GONE
                                lp.height = (46 * d).toInt()
                            }
                            try { windowManager.updateViewLayout(root, lp) } catch (_: Exception) { }
                        }
                    }
                }
            }

            override fun onReceivedError(
                view: WebView?,
                request: android.webkit.WebResourceRequest?,
                error: android.webkit.WebResourceError?
            ) {
                super.onReceivedError(view, request, error)
                if (request?.isForMainFrame != false) {
                    handler.post {
                        if (miniWindows.containsKey(key)) {
                            title.text = "نور · تعذر تحميل الصفحة"
                            val safePage = """<!doctype html><html lang='ar' dir='rtl'><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'><body style='margin:0;padding:22px;background:#f3f7f5;color:#173d32;font-family:Tahoma,Arial,sans-serif'><section id='more' class='view' style='display:block;background:#fff;border:1px solid #d6e5dc;border-radius:18px;padding:20px;text-align:center'><h2>تعذر تحميل الخدمة</h2><p>لم يكتمل تحميل هذه النافذة. يمكنك إعادة المحاولة أو فتح التطبيق الكامل.</p><button onclick="location.replace('file:///android_asset/index.html?noorOverlay=1')" style='min-height:44px;padding:8px 18px;border:0;border-radius:12px;background:#176b5b;color:#fff;font:inherit'>إعادة المحاولة</button></section></body></html>"""
                            try { view?.loadDataWithBaseURL("file:///android_asset/", safePage, "text/html", "UTF-8", null) } catch (_: Exception) { }
                        }
                    }
                }
            }
        }
        web.webViewClient = miniPageClient
        val footer=LinearLayout(this).apply {
            orientation=LinearLayout.HORIZONTAL; gravity=Gravity.CENTER_VERTICAL
            setPadding((7*d).toInt(),(3*d).toInt(),(7*d).toInt(),(3*d).toInt())
            setBackgroundColor(Color.rgb(239,246,242))
        }
        val refresh=miniButton("⟳","تحديث الصفحة",Color.rgb(76,107,95)) { web.reload() }
        val inApp=miniButton("↗","فتح هذه الصفحة في التطبيق الكامل",Color.rgb(23,107,91)) {
            val intent=Intent(this,MainActivity::class.java).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP)
                putExtra("openTab",overlayTargetFor(command))
            }
            try { startActivity(intent) } catch (_:Exception) {}
        }
        val resize=TextView(this).apply {
            text="⋰"; textSize=22f; gravity=Gravity.CENTER; setTextColor(Color.rgb(65,105,91))
            contentDescription="اسحب لتغيير حجم النافذة"
            layoutParams=LinearLayout.LayoutParams((42*d).toInt(),(31*d).toInt())
        }
        footer.addView(refresh,LinearLayout.LayoutParams((42*d).toInt(),(31*d).toInt()))
        footer.addView(inApp,LinearLayout.LayoutParams((42*d).toInt(),(31*d).toInt()))
        footer.addView(View(this),LinearLayout.LayoutParams(0,1,1f))
        footer.addView(resize)

        val expand=miniButton("□","توسيع النافذة",Color.rgb(57,105,91)) {
            val item=miniWindows[key] ?: return@miniButton
            if(item.minimized) {
                item.minimized=false; item.web.visibility=View.VISIBLE; item.footer.visibility=View.VISIBLE
                lp.height=prefs().getInt("miniWindow_"+key+"_restore_h",defaultHeight).coerceIn(minH,maxH)
            }
            if(!item.expanded) {
                prefs().edit().putInt("miniWindow_"+key+"_normal_w",lp.width).putInt("miniWindow_"+key+"_normal_h",lp.height).apply()
                lp.width=maxW; lp.height=maxH; item.expanded=true
            } else {
                lp.width=prefs().getInt("miniWindow_"+key+"_normal_w",defaultWidth).coerceIn(minW,maxW)
                lp.height=prefs().getInt("miniWindow_"+key+"_normal_h",defaultHeight).coerceIn(minH,maxH)
                item.expanded=false
            }
            try { windowManager.updateViewLayout(root,lp) } catch (_:Exception) {}
            persistMiniWindowState()
        }
        val toFront=miniButton("↑","إحضار النافذة إلى الأمام") { bringMiniWindowToFront(key) }
        val toBack=miniButton("↓","إرسال النافذة إلى الخلف") { sendMiniWindowToBack(key) }
        val pin=miniButton(if(prefs().getBoolean("miniWindow_"+key+"_pinned",false)) "●" else "○","تثبيت النافذة") {
            val item=miniWindows[key] ?: return@miniButton
            item.pinned=!item.pinned
            (header.getChildAt(header.childCount-2) as? TextView)?.let {
                it.contentDescription=if(item.pinned) "إلغاء تثبيت النافذة" else "تثبيت النافذة"
                it.text=if(item.pinned) "●" else "○"
            }
            persistMiniWindowState()
        }
        val minimize=miniButton("—","تصغير النافذة") {
            val item=miniWindows[key] ?: return@miniButton
            if(!item.minimized) {
                prefs().edit().putInt("miniWindow_"+key+"_restore_h",lp.height).apply()
                item.minimized=true; item.web.visibility=View.GONE; item.footer.visibility=View.GONE
                lp.height=(46*d).toInt()
            } else {
                item.minimized=false; item.web.visibility=View.VISIBLE; item.footer.visibility=View.VISIBLE
                lp.height=prefs().getInt("miniWindow_"+key+"_restore_h",defaultHeight).coerceIn(minH,maxH)
            }
            try { windowManager.updateViewLayout(root,lp) } catch (_:Exception) {}
            persistMiniWindowState()
        }
        val close = TextView(this).apply {
            text = "×"
            textSize = 24f
            gravity = Gravity.CENTER
            setTextColor(Color.WHITE)
            contentDescription = "إغلاق النافذة"
            background = android.graphics.drawable.GradientDrawable().apply {
                shape = android.graphics.drawable.GradientDrawable.OVAL
                setColor(Color.rgb(180, 45, 42))
                setStroke((1.5f * d).toInt().coerceAtLeast(1), Color.WHITE)
            }
            elevation = 8 * d
            layoutParams = LinearLayout.LayoutParams((38 * d).toInt(), (38 * d).toInt()).apply {
                marginStart = (3 * d).toInt()
                marginEnd = (3 * d).toInt()
            }
            setOnClickListener { closeMiniWindow(key) }
        }
        // Keep the close affordance at the physical top-left even in the Arabic RTL UI.
        header.layoutDirection = View.LAYOUT_DIRECTION_LTR
        header.addView(close); header.addView(title); header.addView(expand); header.addView(toFront)
        header.addView(toBack); header.addView(pin); header.addView(minimize)
        root.addView(header)
        root.addView(web,LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,0,1f))
        root.addView(footer,LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT))

        val type=if(Build.VERSION.SDK_INT>=Build.VERSION_CODES.O) WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY else @Suppress("DEPRECATION") WindowManager.LayoutParams.TYPE_PHONE
        val index=miniWindows.size
        val savedWidth=prefs().getInt("miniWindow_"+key+"_w",defaultWidth).coerceIn(minW,maxW)
        val savedHeight=prefs().getInt("miniWindow_"+key+"_h",defaultHeight).coerceIn(minH,maxH)
        val startX=prefs().getInt("miniWindow_"+key+"_x",-1)
        val startY=prefs().getInt("miniWindow_"+key+"_y",-1)
        val anchor=params
        lp=WindowManager.LayoutParams(savedWidth,savedHeight,type,
            WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL or WindowManager.LayoutParams.FLAG_WATCH_OUTSIDE_TOUCH or WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
            PixelFormat.TRANSLUCENT).apply {
            gravity=Gravity.TOP or Gravity.START
            x=if(startX>=0) startX.coerceIn(0,(screenW-savedWidth).coerceAtLeast(0))
              else ((anchor?.x ?: (screenW-savedWidth)/2)+(index*12*d).toInt()).coerceIn(0,(screenW-savedWidth).coerceAtLeast(0))
            y=if(startY>=0) startY.coerceIn(0,(screenH-savedHeight).coerceAtLeast(0))
              else ((anchor?.y ?: (screenH-savedHeight)/3)+(70*d).toInt()+(index*12*d).toInt()).coerceIn(0,(screenH-savedHeight).coerceAtLeast(0))
            softInputMode=WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE
        }
        val item=MiniOverlayWindow(
            key,command,root,lp,web,footer,
            prefs().getBoolean("miniWindow_"+key+"_expanded",false),
            prefs().getBoolean("miniWindow_"+key+"_pinned",false),
            prefs().getBoolean("miniWindow_"+key+"_minimized",false),false
        )
        try {
            // Show the native window shell on the first frame; do not keep the
            // entire window invisible while the full NOOR WebView boots.
            title.text = "نور · " + miniWindowTitle(command) + " · جارٍ الفتح"
            root.visibility=View.VISIBLE
            windowManager.addView(root,lp)
            miniWindows[key]=item
            title.setOnTouchListener(object:View.OnTouchListener {
                var downX=0f; var downY=0f; var originX=0; var originY=0
                override fun onTouch(v:View,event:MotionEvent):Boolean {
                    when(event.actionMasked) {
                        MotionEvent.ACTION_DOWN -> { downX=event.rawX; downY=event.rawY; originX=lp.x; originY=lp.y; return true }
                        MotionEvent.ACTION_MOVE -> if(!item.pinned) {
                            lp.x=(originX+event.rawX-downX).toInt().coerceIn(0,(resources.displayMetrics.widthPixels-lp.width).coerceAtLeast(0))
                            lp.y=(originY+event.rawY-downY).toInt().coerceIn(0,(resources.displayMetrics.heightPixels-lp.height).coerceAtLeast(0))
                            try { windowManager.updateViewLayout(root,lp) } catch (_:Exception) {}
                            return true
                        } else return true
                        MotionEvent.ACTION_UP -> { persistMiniWindowState(); return true }
                        MotionEvent.ACTION_CANCEL -> return true
                    }
                    return false
                }
            })
            resize.setOnTouchListener(object:View.OnTouchListener {
                var downX=0f; var downY=0f; var originW=0; var originH=0
                override fun onTouch(v:View,event:MotionEvent):Boolean {
                    when(event.actionMasked) {
                        MotionEvent.ACTION_DOWN -> { downX=event.rawX; downY=event.rawY; originW=lp.width; originH=lp.height; return true }
                        MotionEvent.ACTION_MOVE -> {
                            if(!item.minimized) {
                                lp.width=(originW+event.rawX-downX).toInt().coerceIn(minW,maxW)
                                lp.height=(originH+event.rawY-downY).toInt().coerceIn(minH,maxH)
                                lp.x=lp.x.coerceIn(0,(resources.displayMetrics.widthPixels-lp.width).coerceAtLeast(0))
                                lp.y=lp.y.coerceIn(0,(resources.displayMetrics.heightPixels-lp.height).coerceAtLeast(0))
                                try { windowManager.updateViewLayout(root,lp) } catch (_:Exception) {}
                            }
                            return true
                        }
                        MotionEvent.ACTION_UP -> { persistMiniWindowState(); return true }
                        MotionEvent.ACTION_CANCEL -> return true
                    }
                    return false
                }
            })
            if(item.minimized) { item.web.visibility=View.GONE; item.footer.visibility=View.GONE; lp.height=(46*d).toInt() }
            when {
                warmWeb != null && warmWasReady -> miniPageClient.onPageFinished(web, "file:///android_asset/index.html?noorOverlay=1")
                warmWeb != null && warmWasLoading && !warmHadFailed -> Unit // the in-flight preload will call onPageFinished
                else -> web.loadUrl("file:///android_asset/index.html?noorOverlay=1")
            }
            persistMiniWindowState()
            if(command=="ask" || command=="voice") {
                activeMiniAssistantWebView=web; activeMiniAssistantWindowKey=key; activeMiniAssistantReady=false
            }
        } catch (_:Exception) {
            miniWindows.remove(key)
            try { windowManager.removeView(root) } catch (_:Exception) {}
            try { web.destroy() } catch (_:Exception) {}
            persistMiniWindowState()
            android.widget.Toast.makeText(this,"تعذر إنشاء النافذة العائمة. تحقق من إذن الظهور فوق التطبيقات.",android.widget.Toast.LENGTH_LONG).show()
        }
    }

    private fun persistMiniWindowState() {
        val state=org.json.JSONArray()
        miniWindows.values.forEach { item ->
            state.put(org.json.JSONObject().put("command",item.command).put("expanded",item.expanded).put("pinned",item.pinned)
                .put("minimized",item.minimized).put("x",item.params.x).put("y",item.params.y)
                .put("width",item.params.width).put("height",item.params.height))
            prefs().edit().putBoolean("miniWindow_"+item.id+"_expanded",item.expanded)
                .putBoolean("miniWindow_"+item.id+"_pinned",item.pinned).putBoolean("miniWindow_"+item.id+"_minimized",item.minimized)
                .putInt("miniWindow_"+item.id+"_w",item.params.width).putInt("miniWindow_"+item.id+"_h",item.params.height)
                .putInt("miniWindow_"+item.id+"_x",item.params.x).putInt("miniWindow_"+item.id+"_y",item.params.y).apply()
        }
        prefs().edit().putString("miniWindowsOpen",state.toString()).apply()
    }

    private fun restoreMiniWindows() {
        if(miniWindowsRestored || !prefs().getBoolean("overlayEnabled",false)) return
        miniWindowsRestored=true
        val saved=try { org.json.JSONArray(prefs().getString("miniWindowsOpen","[]") ?: "[]") } catch (_:Exception) { org.json.JSONArray() }
        for(i in 0 until minOf(saved.length(),4)) {
            val command=saved.optJSONObject(i)?.optString("command","")?.take(32).orEmpty()
            if(command.isNotBlank()) openMiniWindow(command)
        }
    }

    private fun bringMiniWindowToFront(key:String) {
        val item=miniWindows[key] ?: return
        // Avoid remove/add cycles when the window is already frontmost; those cycles flash the WebView.
        if (miniWindows.keys.lastOrNull() == key) { persistMiniWindowState(); return }
        try {
            windowManager.removeView(item.root); windowManager.addView(item.root,item.params)
            miniWindows.remove(key); miniWindows[key]=item
            if(item.command=="ask" || item.command=="voice") {
                activeMiniAssistantWebView=item.web; activeMiniAssistantWindowKey=key; activeMiniAssistantReady=item.pageReady
            }
            bubble?.let { main -> params?.let { mainLp -> windowManager.removeView(main); windowManager.addView(main,mainLp) } }
            persistMiniWindowState()
        } catch (_:Exception) {}
    }

    private fun sendMiniWindowToBack(key:String) {
        val item=miniWindows[key] ?: return
        if (miniWindows.keys.firstOrNull() == key) { persistMiniWindowState(); return }
        val ordered=miniWindows.values.toList()
        try {
            ordered.forEach { try { windowManager.removeView(it.root) } catch (_:Exception) {} }
            val sequence=listOf(item)+ordered.filter { it.id!=key }
            sequence.forEach { windowManager.addView(it.root,it.params) }
            miniWindows.clear(); sequence.forEach { miniWindows[it.id]=it }
            if(activeMiniAssistantWindowKey==key) {
                val next=sequence.lastOrNull { it.command=="ask" || it.command=="voice" }
                activeMiniAssistantWebView=next?.web; activeMiniAssistantWindowKey=next?.id; activeMiniAssistantReady=next?.pageReady ?: false
            }
            bubble?.let { main -> params?.let { mainLp -> windowManager.removeView(main); windowManager.addView(main,mainLp) } }
            persistMiniWindowState()
        } catch (_:Exception) {}
    }

    private fun closeMiniWindow(key:String) {
        val item=miniWindows.remove(key) ?: return
        if(activeMiniAssistantWindowKey==key) {
            assistantListening=false; stopAssistantRecognizer()
            activeMiniAssistantWebView=null; activeMiniAssistantWindowKey=null; activeMiniAssistantReady=false
            setBubbleState("idle")
        }
        try { windowManager.removeView(item.root) } catch (_:Exception) {}
        if (item.pageReady) {
            // Retain only one detached, fully initialized window. Reopening this exact page
            // restores its live DOM, scroll position and in-page state without a reload.
            destroyCachedMiniWindow()
            // Pause timers while detached, but keep the loaded page and its state in memory.
            item.web.onPause()
            item.root.visibility = View.GONE
            cachedMiniWindow = item
        } else {
            destroyMiniOverlayWindow(item)
        }
        persistMiniWindowState()
    }

    private fun closeAllMiniWindows(clearSaved:Boolean=true) {
        miniWindows.values.toList().forEach { item -> destroyMiniOverlayWindow(item) }
        miniWindows.clear()
        destroyCachedMiniWindow()
        destroyPrewarmedMiniOverlayWebView()
        activeMiniAssistantWebView=null; activeMiniAssistantWindowKey=null; activeMiniAssistantReady=false
        if(clearSaved) prefs().edit().putString("miniWindowsOpen","[]").apply()
    }

    private fun miniWindowSummary(command: String): String {
        val data = try { org.json.JSONObject(prefs().getString("noor_app_data", "{}") ?: "{}") } catch (_: Exception) { org.json.JSONObject() }
        val tasks = data.optJSONArray("tasks") ?: org.json.JSONArray()
        val habits = data.optJSONArray("habits") ?: org.json.JSONArray()
        val family = data.optJSONObject("family") ?: org.json.JSONObject()
        val events = family.optJSONArray("events") ?: org.json.JSONArray()
        val openTasks = (0 until tasks.length()).mapNotNull { tasks.optJSONObject(it) }.filter { !it.optBoolean("done", false) }
        return when (command) {
            "plan" -> "اختر إحدى الفقاعات الإسلامية لفتح خدمتها مباشرة."
            "habits" -> "خدمات نور الإسلامية متاحة من المدار."
            "family" -> "خدمات نور الإسلامية متاحة من المدار."
            "prayer" -> "مواقيت الصلوات الخمس والأذان والتنبيهات الخاصة بها."
            "adhkar" -> "أذكار الصباح والمساء والنوم والاستيقاظ مع نصوصها ومصادرها."
            "quran" -> "المصحف الشريف: اختيار رواية حفص أو ورش وتنزيلها وقراءتها دون إنترنت."
            "worship" -> "الورد اليومي ومتابعة الختمة وقضاء الصيام."
            "calendar" -> "التاريخ الهجري والمناسبات والأيام المستحبة."
            "qibla" -> "اتجاه القبلة باستخدام حساسات الهاتف عند توفرها."
            "bubbleCustomize" -> "إعدادات الفقاعات: الحجم والشفافية واللون وإعادة اللون الافتراضي وموقع الفقاعة الرئيسية."
            "behavior" -> "المساعد الإسلامي يجيب عن الأسئلة الشرعية مع التنبيه إلى المصادر وحدود المعرفة."
            "settings" -> "إدارة الخصوصية والصوت والأذونات والنسخ الاحتياطي وإعدادات الفقاعة."
            "voice" -> "يمكنك بدء الاستماع من زر الميكروفون في النافذة الكاملة، وإيقاف الصوت بزر الإيقاف المستقل."
            "eye" -> "إدارة استراحة العين وفلتر الألوان من صفحة الإعدادات."
            "question" -> "سؤال متابعة: ما أكثر شيء يشغل وقتك الآن؟"
            "content" -> "زادك اليوم: آية وحديث وفائدة عملية محفوظة داخل التطبيق وتعمل دون إنترنت. افتحي النافذة الكاملة لقراءتها أو الاستماع إليها."
            "miniDashboard" -> "الصلاة والأذكار والقرآن والتقويم والقبلة والمساعد الإسلامي."
            "testcenter" -> "الخدمات الإسلامية في نور متاحة من الفقاعات الجانبية."
            else -> "المساعد الذكي جاهز. افتحي النافذة الكاملة للكتابة أو التحدث."
        }
    }

    /** A separate, temporary mute bubble appears beside the main bubble only while adhan is playing. */
    private fun showAdhanMuteBubble() {
        if (!adhanPlaying || bubble == null) return
        val existing = adhanMuteBubble
        if (existing != null) { syncAdhanMuteBubble(); existing.visibility = View.VISIBLE; syncAssistantStopBubble(); return }
        val d = resources.displayMetrics.density
        val size = (42*d).toInt()
        val view = TextView(this).apply {
            text = "🔇"
            textSize = 19f
            gravity = Gravity.CENTER
            contentDescription = "إيقاف الأذان"
            setTextColor(Color.WHITE)
            background = android.graphics.drawable.GradientDrawable().apply {
                shape = android.graphics.drawable.GradientDrawable.OVAL
                setColor(Color.rgb(176,48,43))
                setStroke((2*d).toInt().coerceAtLeast(1), Color.WHITE)
            }
            elevation = 24*d
            setOnClickListener { stopAdhanFromBubble() }
        }
        val lp = overlayWindowParams(size, size)
        try {
            windowManager.addView(view, lp)
            adhanMuteBubble = view
            adhanMuteParams = lp
            syncAdhanMuteBubble()
            syncAssistantStopBubble()
        } catch (_: Exception) {
            adhanMuteBubble = null
            adhanMuteParams = null
        }
    }

    private fun syncAdhanMuteBubble() {
        val view = adhanMuteBubble ?: return
        val lp = adhanMuteParams ?: return
        val main = bubble ?: return
        val d = resources.displayMetrics.density
        val (screenW, screenH) = realScreenSize()
        val location = IntArray(2)
        main.getLocationOnScreen(location)
        val centerX = location[0] + main.width/2
        val centerY = location[1] + main.height/2
        val edge = (main as? MainBubbleView)?.capsuleEdge ?: "circle"
        val gap = (6*d).toInt()
        val bottomDocked = edge == "bottom" || (edge == "circle" && centerY > screenH * 0.82f)
        val x = when (edge) {
            "top", "bottom" -> centerX - lp.width/2
            "left" -> location[0] + main.width + gap
            "right" -> location[0] - lp.width - gap
            else -> if ((params?.x ?: 0) < 0) location[0] + main.width + gap else location[0] - lp.width - gap
        }
        val y = when {
            edge == "top" -> location[1] + main.height + gap
            bottomDocked -> location[1] - lp.height - gap
            else -> centerY - lp.height/2
        }
        lp.x = x.coerceIn(0, (screenW-lp.width).coerceAtLeast(0))
        lp.y = y.coerceIn(0, (screenH-lp.height).coerceAtLeast(0))
        try { windowManager.updateViewLayout(view, lp) } catch (_: Exception) { }
    }

    private fun hideAdhanMuteBubble() {
        adhanMuteBubble?.let { try { windowManager.removeView(it) } catch (_: Exception) {} }
        adhanMuteBubble = null
        adhanMuteParams = null
        syncAssistantStopBubble()
    }

    /** Independent stop control for assistant speech; it never controls the adhan player. */
    private fun showAssistantStopBubble() {
        if (!assistantSpeaking || reminderSpeechActive || bubble == null) return
        if (assistantStopBubble != null) { syncAssistantStopBubble(); assistantStopBubble?.visibility = View.VISIBLE; return }
        val d = resources.displayMetrics.density
        val size = (42*d).toInt()
        val view = TextView(this).apply {
            text = "■"
            textSize = 17f
            gravity = Gravity.CENTER
            contentDescription = "إيقاف صوت المساعد"
            setTextColor(Color.WHITE)
            background = android.graphics.drawable.GradientDrawable().apply {
                shape = android.graphics.drawable.GradientDrawable.OVAL
                setColor(Color.rgb(23, 107, 91))
                setStroke((2*d).toInt().coerceAtLeast(1), Color.WHITE)
            }
            elevation = 25*d
            setOnClickListener { stopAssistantSpeech() }
        }
        val lp = overlayWindowParams(size, size)
        try {
            windowManager.addView(view, lp)
            assistantStopBubble = view
            assistantStopParams = lp
            syncAssistantStopBubble()
        } catch (_: Exception) { assistantStopBubble = null; assistantStopParams = null }
    }

    private fun syncAssistantStopBubble() {
        val view = assistantStopBubble ?: return
        val lp = assistantStopParams ?: return
        val main = bubble ?: return
        val d = resources.displayMetrics.density
        val (screenW, screenH) = realScreenSize()
        val loc = IntArray(2); main.getLocationOnScreen(loc)
        val centerX = loc[0] + main.width/2
        val centerY = loc[1] + main.height/2
        val gap = (7*d).toInt()
        val bothControls = adhanMuteBubble?.visibility == View.VISIBLE
        if (bothControls) {
            val muteLp = adhanMuteParams
            if (muteLp != null) {
                lp.x = muteLp.x.coerceIn(0, (screenW-lp.width).coerceAtLeast(0))
                val below = muteLp.y + muteLp.height + gap
                lp.y = if (below + lp.height <= screenH) below else (muteLp.y - lp.height - gap).coerceAtLeast(0)
            } else {
                lp.x = (centerX - lp.width/2).coerceIn(0, (screenW-lp.width).coerceAtLeast(0))
                lp.y = (centerY - lp.height/2).coerceIn(0, (screenH-lp.height).coerceAtLeast(0))
            }
        } else {
            val left = if (centerX > screenW/2) loc[0] - lp.width - gap else loc[0] + main.width + gap
            lp.x = left.coerceIn(0, (screenW-lp.width).coerceAtLeast(0))
            lp.y = (centerY - lp.height/2).coerceIn(0, (screenH-lp.height).coerceAtLeast(0))
        }
        try { windowManager.updateViewLayout(view, lp) } catch (_: Exception) { }
    }

    private fun hideAssistantStopBubble() {
        assistantStopBubble?.let { try { windowManager.removeView(it) } catch (_: Exception) {} }
        assistantStopBubble = null
        assistantStopParams = null
    }

    private fun overlayWindowParams(width: Int, height: Int): WindowManager.LayoutParams {
        val type = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY else @Suppress("DEPRECATION") WindowManager.LayoutParams.TYPE_PHONE
        return WindowManager.LayoutParams(
            width, height, type,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL or WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS or WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
            PixelFormat.TRANSLUCENT
        ).apply { gravity = Gravity.TOP or Gravity.LEFT }
    }

    private fun showPrayerReminder(title: String, body: String, readAloud: Boolean) {
        if (body.isBlank()) return
        currentReminderTitle = title.take(100)
        currentReminderText = body.take(700)
        reminderCardVisible = true
        handler.removeCallbacks(fadeBubbleWhenIdle)
        applyBubbleAlpha()
        ensureReminderViews()
        reminderCardView?.visibility = View.VISIBLE
        reminderArrowView?.visibility = View.VISIBLE
        reminderArrowView?.text = "⌃"
        syncReminderOverlay(params)
        if (readAloud) {
            reminderSpeechActive = true
            reminderStopView?.visibility = View.VISIBLE
            speak("${currentReminderTitle}. ${currentReminderText}")
        }
    }

    private fun ensureReminderViews() {
        val d = resources.displayMetrics.density
        if (reminderCardView == null) {
            val card = LinearLayout(this).apply {
                orientation = LinearLayout.VERTICAL
                setPadding((14*d).toInt(), (10*d).toInt(), (14*d).toInt(), (11*d).toInt())
                background = android.graphics.drawable.GradientDrawable().apply {
                    setColor(Color.WHITE)
                    cornerRadius = 18*d
                    setStroke((1.2f*d).toInt().coerceAtLeast(1), Color.rgb(190, 219, 207))
                }
                elevation = 22*d
                isClickable = true
            }
            val titleView = TextView(this).apply {
                textSize = 13f
                setTextColor(Color.rgb(23, 107, 91))
                typeface = Typeface.DEFAULT_BOLD
                text = currentReminderTitle
                maxLines = 1
            }
            val bodyView = TextView(this).apply {
                textSize = 14f
                setTextColor(Color.rgb(35, 53, 47))
                text = currentReminderText
                maxLines = 6
                ellipsize = android.text.TextUtils.TruncateAt.END
                setLineSpacing((2*d), 1f)
                setPadding(0, (5*d).toInt(), 0, 0)
            }
            card.addView(titleView)
            card.addView(bodyView)
            val actions = LinearLayout(this).apply {
                orientation = LinearLayout.VERTICAL
                gravity = Gravity.CENTER
                visibility = View.GONE
                setPadding(0, (8*d).toInt(), 0, 0)
            }
            fun responseButton(label: String, done: Boolean, color: Int) = TextView(this).apply {
                text = label
                textSize = 12f
                gravity = Gravity.CENTER
                typeface = Typeface.DEFAULT_BOLD
                setTextColor(Color.WHITE)
                background = android.graphics.drawable.GradientDrawable().apply {
                    cornerRadius = 10*d
                    setColor(color)
                }
                setPadding((10*d).toInt(), (8*d).toInt(), (10*d).toInt(), (8*d).toInt())
                isClickable = true
                isFocusable = true
                setOnClickListener { recordPrayerResponseFromReminder(done) }
            }
            val yes = responseButton("نعم، صليت", true, Color.rgb(23, 125, 86))
            val no = responseButton("ليس بعد", false, Color.rgb(170, 92, 38))
            val answer = TextView(this).apply {
                text = "أجب الآن"
                textSize = 12f; gravity = Gravity.CENTER; typeface = Typeface.DEFAULT_BOLD
                setTextColor(Color.WHITE); setPadding((12*d).toInt(), (8*d).toInt(), (12*d).toInt(), (8*d).toInt())
                background = android.graphics.drawable.GradientDrawable().apply { cornerRadius = 10*d; setColor(Color.rgb(23,107,91)) }
                setOnClickListener { stopReminderSpeech(); reminderCardVisible = false; hideReminderViews(); showAssistantOverlay("followup") }
            }
            actions.addView(yes, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply { bottomMargin = (5*d).toInt() })
            actions.addView(no, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply { bottomMargin = (5*d).toInt() })
            actions.addView(answer, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT))
            card.addView(actions, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT))
            reminderActionBar = actions
            card.tag = Pair(titleView, bodyView)
            card.setOnTouchListener(object : View.OnTouchListener {
                var downX = 0f
                var downY = 0f
                var swiped = false
                override fun onTouch(v: View, event: MotionEvent): Boolean {
                    when (event.actionMasked) {
                        MotionEvent.ACTION_DOWN -> { downX = event.rawX; downY = event.rawY; swiped = false; return true }
                        MotionEvent.ACTION_MOVE -> {
                            val dx = event.rawX - downX
                            val dy = event.rawY - downY
                            if (kotlin.math.abs(dx) > 18*d || kotlin.math.abs(dy) > 18*d) swiped = true
                            return true
                        }
                        MotionEvent.ACTION_UP -> {
                            val dx = event.rawX - downX
                            val dy = event.rawY - downY
                            if (swiped && (kotlin.math.abs(dx) > 48*d || kotlin.math.abs(dy) > 48*d)) {
                                hideReminderCardOnly()
                                return true
                            }
                            return false
                        }
                        MotionEvent.ACTION_CANCEL -> { swiped = false; return true }
                    }
                    return false
                }
            })
            reminderCardView = card
            reminderCardParams = overlayWindowParams((resources.displayMetrics.widthPixels - (24*d).toInt()).coerceAtMost((320*d).toInt()), WindowManager.LayoutParams.WRAP_CONTENT)
            try {
                windowManager.addView(card, reminderCardParams)
                card.post { syncReminderOverlay(params) }
            } catch (_: Exception) { reminderCardView = null; reminderCardParams = null; reminderActionBar = null }
        }
        val tag = reminderCardView?.tag as? Pair<*, *>
        (tag?.first as? TextView)?.text = currentReminderTitle
        (tag?.second as? TextView)?.text = currentReminderText
        reminderActionBar?.visibility = if (currentReminderTitle.contains("بعد صلاة") || currentReminderTitle.contains("سؤال متابعة")) View.VISIBLE else View.GONE
        reminderActionBar?.let { bar ->
            val isQuestion = currentReminderTitle.contains("سؤال متابعة")
            for (i in 0 until bar.childCount) {
                val child = bar.getChildAt(i)
                child.visibility = if (isQuestion) (if (i == 2) View.VISIBLE else View.GONE) else (if (i < 2) View.VISIBLE else View.GONE)
            }
        }

        if (reminderArrowView == null) {
            val arrow = TextView(this).apply {
                text = if (reminderCardVisible) "⌃" else "⌄"
                textSize = 22f
                gravity = Gravity.CENTER
                setTextColor(Color.WHITE)
                contentDescription = "فتح أو إخفاء تذكير الصلاة"
                background = android.graphics.drawable.GradientDrawable().apply {
                    shape = android.graphics.drawable.GradientDrawable.RECTANGLE
                    setCornerRadii(floatArrayOf(0f,0f,0f,0f,10*d,10*d,10*d,10*d))
                    setColor(Color.rgb(23,107,91))
                }
                elevation = 22*d
                setOnClickListener {
                    reminderCardVisible = !reminderCardVisible
                    reminderCardView?.visibility = if (reminderCardVisible) View.VISIBLE else View.GONE
                    text = if (reminderCardVisible) "⌃" else "⌄"
                    syncReminderOverlay(params)
                }
            }
            reminderArrowView = arrow
            reminderArrowParams = overlayWindowParams((42*d).toInt(), (30*d).toInt())
            try { windowManager.addView(arrow, reminderArrowParams) } catch (_: Exception) { reminderArrowView = null; reminderArrowParams = null }
        }

        if (reminderStopView == null) {
            val stop = TextView(this).apply {
                text = "■"
                textSize = 16f
                gravity = Gravity.CENTER
                setTextColor(Color.WHITE)
                contentDescription = "إيقاف قراءة التذكير"
                background = android.graphics.drawable.GradientDrawable().apply {
                    shape = android.graphics.drawable.GradientDrawable.OVAL
                    setColor(Color.rgb(176, 48, 43))
                    setStroke((1.5f*d).toInt().coerceAtLeast(1), Color.WHITE)
                }
                elevation = 24*d
                setOnClickListener { stopReminderSpeech() }
            }
            reminderStopView = stop
            reminderStopParams = overlayWindowParams((36*d).toInt(), (36*d).toInt())
            try { windowManager.addView(stop, reminderStopParams) } catch (_: Exception) { reminderStopView = null; reminderStopParams = null }
        }
        reminderCardView?.visibility = if (reminderCardVisible) View.VISIBLE else View.GONE
        reminderArrowView?.visibility = View.VISIBLE
        reminderStopView?.visibility = if (reminderSpeechActive) View.VISIBLE else View.GONE
    }

    private fun hideReminderCardOnly() {
        reminderCardVisible = false
        reminderCardView?.visibility = View.GONE
        // A swipe dismisses the whole floating reminder control, but never its library entry.
        reminderArrowView?.visibility = View.GONE
        scheduleIdleBubbleFade()
    }

    private fun setAssistantSpeaking(active: Boolean) {
        assistantSpeaking = active
        if (active) { handler.removeCallbacks(fadeBubbleWhenIdle); applyBubbleAlpha() }
        bubble?.let { (it as? MainBubbleView)?.setSpeaking(active) }
        if (active && !reminderSpeechActive) showAssistantStopBubble() else hideAssistantStopBubble()
        if (!active) scheduleIdleBubbleFade()
    }

    private fun stopAssistantSpeech() {
        autoListenAfterSpeech = false
        pendingFallbackText = ""
        fallbackAttempted = true
        reminderSpeechActive = false
        try { assistantWebView?.evaluateJavascript("window.AlishlahNeuralVoice&&window.AlishlahNeuralVoice.stop()", null) } catch (_: Exception) { }
        try { tts?.stop() } catch (_: Exception) { }
        try { OptionalVoicePackBridge.stop(this) } catch (_: Exception) { }
        setAssistantSpeaking(false)
        reminderStopView?.visibility = View.GONE
    }

    private fun stopReminderSpeech() {
        pendingFallbackText = ""
        fallbackAttempted = true
        reminderSpeechActive = false
        try { assistantWebView?.evaluateJavascript("window.AlishlahNeuralVoice&&window.AlishlahNeuralVoice.stop()", null) } catch (_: Exception) { }
        try { tts?.stop() } catch (_: Exception) { }
        setAssistantSpeaking(false)
        reminderStopView?.visibility = View.GONE
    }

    /** The reminder's yes/no actions are real prayer-log responses, not decorative buttons. */
    private fun recordPrayerResponseFromReminder(done: Boolean) {
        val name = currentReminderTitle.substringAfter("بعد صلاة", "").trim()
            .substringBefore(" ").take(20).ifBlank { "الصلاة" }
        val response = Intent(this, PrayerResponseReceiver::class.java).apply {
            action = PrayerResponseReceiver.ACTION_RESPONSE
            putExtra(PrayerResponseReceiver.EXTRA_NAME, name)
            putExtra(PrayerResponseReceiver.EXTRA_DONE, done)
        }
        try { sendBroadcast(response) } catch (_: Exception) { }
        stopReminderSpeech()
        reminderCardVisible = false
        hideReminderViews()
    }

    private fun hideReminderViews() {
        reminderCardView?.let { try { windowManager.removeView(it) } catch (_: Exception) {} }
        reminderArrowView?.let { try { windowManager.removeView(it) } catch (_: Exception) {} }
        reminderStopView?.let { try { windowManager.removeView(it) } catch (_: Exception) {} }
        reminderCardView = null; reminderCardParams = null
        reminderArrowView = null; reminderArrowParams = null
        reminderStopView = null; reminderStopParams = null
        reminderActionBar = null
    }

    /** Keep reminder controls attached to the actual rendered centre of the main orbital anchor. */
    private fun syncReminderOverlay(anchor: WindowManager.LayoutParams?) {
        val wm = try { windowManager } catch (_: Exception) { return }
        val main = bubble
        val a = anchor ?: params ?: return
        val d = resources.displayMetrics.density
        val (screenW, screenH) = realScreenSize()
        val location = IntArray(2)
        if (main != null && main.width > 0 && main.height > 0) main.getLocationOnScreen(location) else { location[0] = a.x; location[1] = a.y }
        val left = location[0]
        val top = location[1]
        val width = main?.width?.takeIf { it > 0 } ?: a.width
        val height = main?.height?.takeIf { it > 0 } ?: a.height
        val centerX = left + width/2
        val docked = (main as? MainBubbleView)?.dockedAtCamera == true
        val onLeft = centerX < screenW/2
        val arrowLp = reminderArrowParams
        val arrow = reminderArrowView
        if (arrowLp != null && arrow != null) {
            val arrowW = arrowLp.width
            val arrowH = arrowLp.height
            arrowLp.x = if (docked) centerX - arrowW/2 else if (onLeft) left + width - arrowW/2 else left - arrowW/2
            arrowLp.x = arrowLp.x.coerceIn(0, (screenW-arrowW).coerceAtLeast(0))
            arrowLp.y = (top + height - (2*d).toInt()).coerceIn(0, (screenH-arrowH).coerceAtLeast(0))
            try { wm.updateViewLayout(arrow, arrowLp) } catch (_: Exception) { }
        }
        val cardLp = reminderCardParams
        val card = reminderCardView
        if (cardLp != null && card != null) {
            val cardW = cardLp.width
            val measuredH = card.height.takeIf { it > 0 } ?: (150*d).toInt()
            cardLp.x = if (docked) centerX - cardW/2 else if (onLeft) (16*d).toInt() else screenW-cardW-(16*d).toInt()
            cardLp.x = cardLp.x.coerceIn(0, (screenW-cardW).coerceAtLeast(0))
            val below = top + height + (34*d).toInt()
            val above = top - measuredH - (12*d).toInt()
            cardLp.y = if (below + measuredH <= screenH - (8*d).toInt()) below else above.coerceAtLeast((8*d).toInt())
            try { wm.updateViewLayout(card, cardLp) } catch (_: Exception) { }
        }
        val stopLp = reminderStopParams
        val stop = reminderStopView
        if (stopLp != null && stop != null) {
            stopLp.x = (centerX - stopLp.width/2).coerceIn(0, (screenW-stopLp.width).coerceAtLeast(0))
            stopLp.y = if (docked) (top + (2*d).toInt()) else (top - stopLp.height + (3*d).toInt()).coerceAtLeast(0)
            try { wm.updateViewLayout(stop, stopLp) } catch (_: Exception) { }
        }
    }

    /** Read the rendered bubble position so the orbit follows its real on-screen centre, not stale window coordinates. */
    private fun anchorScreenCenter(anchor: WindowManager.LayoutParams): Pair<Float, Float> {
        val main = bubble
        if (main != null && main.width > 0 && main.height > 0) {
            val location = IntArray(2)
            main.getLocationOnScreen(location)
            return Pair(location[0] + main.width / 2f, location[1] + main.height / 2f)
        }
        return Pair(anchor.x + anchor.width / 2f, anchor.y + anchor.height / 2f)
    }

    private fun anchorCenterX(anchor: WindowManager.LayoutParams): Float = anchorScreenCenter(anchor).first
    private fun anchorCenterY(anchor: WindowManager.LayoutParams): Float = anchorScreenCenter(anchor).second

    private fun syncQuickMenuToAnchor(anchor: WindowManager.LayoutParams) {
        val menuLp = quickMenuParams ?: return
        val menu = quickMenu ?: return
        val (screenW, screenH) = realScreenSize()
        val x = (anchorCenterX(anchor).toInt() - menuLp.width / 2).coerceIn(-(menuLp.width / 2), screenW - (menuLp.width / 2))
        val y = (anchorCenterY(anchor).toInt() - menuLp.height / 2).coerceIn(-(menuLp.height / 2), screenH - (menuLp.height / 2))
        if (menuLp.x != x || menuLp.y != y) {
            menuLp.x = x; menuLp.y = y
            try { windowManager.updateViewLayout(menu, menuLp) } catch (_: Exception) { }
        }
    }

    private fun hasUsageStatsPermission(): Boolean {
        return try {
            val appOps = getSystemService(Context.APP_OPS_SERVICE) as AppOpsManager
            appOps.checkOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, android.os.Process.myUid(), packageName) == AppOpsManager.MODE_ALLOWED
        } catch (_: Exception) { false }
    }

    private fun setBubbleHiddenByFullscreen(hidden: Boolean) {
        if (bubbleHiddenByFullscreen == hidden) return
        bubbleHiddenByFullscreen = hidden
        bubble?.visibility = if (hidden) View.INVISIBLE else View.VISIBLE
        if (hidden) { hideQuickMenu(); quickAsk?.hide(); bubbleHint?.dismiss() }
        if (!hidden) applyBubbleAlpha()
    }

    private fun quickAskRect(): Rect {
        val (screenW, screenH) = realScreenSize()
        val d = resources.displayMetrics.density
        val margin = (12 * d).toInt()
        val width = (screenW - 2 * margin).coerceAtLeast((220 * d).toInt())
        val bottomInset = navigationBarBottomInset(screenW, screenH)
        val safeHeight = (screenH - bottomInset - 2 * margin).coerceAtLeast((220 * d).toInt())
        val height = minOf((460 * d).toInt(), safeHeight)
        val centerY = params?.let { it.y + it.height / 2 } ?: screenH / 2
        val below = centerY + (90 * d).toInt()
        val maxTop = (screenH - bottomInset - height - margin).coerceAtLeast(margin)
        val top = if (below + height <= screenH - margin) below else (centerY - height - (90 * d).toInt()).coerceAtLeast(margin)
        val safeTop = top.coerceIn(margin, maxTop)
        return Rect(margin, safeTop, margin + width, safeTop + height)
    }

    private fun showQuickAsk() {
        hideQuickMenu()
        if (bubble == null) showBubble()
        if (bubble == null || bubbleHiddenByFullscreen) return
        if (quickAsk == null) {
            quickAsk = QuickAsk(
                this, windowManager,
                endpoint = { AssistantRules.sanitizeEndpoint(prefs().getString("assistantEndpoint", "")) },
                onOpenFull = { question ->
                    val i = Intent(this, MainActivity::class.java).apply {
                        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP)
                        putExtra("openAssistant", true)
                        putExtra("prefillText", question.take(1000))
                    }
                    try { startActivity(i) } catch (_: Exception) { }
                },
                onSpeak = { answer -> speak(answer.take(700)) },
                onVoice = { ok, fail ->
                    quickAskVoiceOk = ok; quickAskVoiceFail = fail
                    if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
                        quickAskVoicePending = true
                        launchMainAppWithAction("requestOverlayAssistantMic")
                        fail("افتحي إذن الميكروفون من نافذة التطبيق، أو اكتبي سؤالك هنا.")
                    } else startQuickAskVoice()
                },
                onClosed = { stopQuickAskVoice(); quickAskVoicePending = false }
            )
        }
        quickAsk?.show(quickAskRect())
    }

    private fun startQuickAskVoice() {
        if (quickAsk?.isShowing != true) return
        if (!SpeechRecognizer.isRecognitionAvailable(this)) {
            quickAskVoiceFail?.invoke("خدمة تحويل الكلام إلى نص غير متاحة على هذا الهاتف.")
            return
        }
        stopQuickAskVoice()
        try {
            val recognizer = SpeechRecognizer.createSpeechRecognizer(this)
            quickAskRecognizer = recognizer
            recognizer.setRecognitionListener(object : RecognitionListener {
                override fun onReadyForSpeech(params: Bundle?) { quickAskVoiceFail?.invoke("أستمع الآن…") }
                override fun onBeginningOfSpeech() { }
                override fun onRmsChanged(rmsdB: Float) { }
                override fun onBufferReceived(buffer: ByteArray?) { }
                override fun onEndOfSpeech() { }
                override fun onError(error: Int) {
                    quickAskVoiceFail?.invoke(when (error) {
                        SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS -> "إذن الميكروفون غير متاح."
                        SpeechRecognizer.ERROR_NO_MATCH, SpeechRecognizer.ERROR_SPEECH_TIMEOUT -> "لم ألتقط كلامًا واضحًا. حاولي مرة أخرى."
                        else -> "تعذر تحويل الكلام إلى نص؛ يمكنك الكتابة بدلًا من ذلك."
                    })
                    stopQuickAskVoice()
                }
                override fun onResults(results: Bundle?) {
                    val heard = results?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)?.firstOrNull().orEmpty().trim()
                    if (heard.isNotBlank() && executeOfflineVoiceCommand(heard)) {
                        quickAskVoiceFail?.invoke("تم تنفيذ الأمر محليًا دون إنترنت.")
                        quickAsk?.hide()
                    } else if (heard.isNotBlank()) quickAskVoiceOk?.invoke(heard.take(1000)) else quickAskVoiceFail?.invoke("لم ألتقط كلامًا واضحًا.")
                    stopQuickAskVoice()
                }
                override fun onPartialResults(partialResults: Bundle?) { }
                override fun onEvent(eventType: Int, params: Bundle?) { }
            })
            val request = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
                putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, true)
                putExtra(RecognizerIntent.EXTRA_LANGUAGE, "ar-DZ")
                putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, "ar-DZ")
                putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1)
                putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, false)
            }
            recognizer.startListening(request)
        } catch (_: Exception) {
            quickAskVoiceFail?.invoke("تعذر تشغيل الميكروفون. يمكنك كتابة السؤال.")
            stopQuickAskVoice()
        }
    }

    private fun stopQuickAskVoice() {
        try { quickAskRecognizer?.cancel() } catch (_: Exception) { }
        try { quickAskRecognizer?.destroy() } catch (_: Exception) { }
        quickAskRecognizer = null
    }

/** Hexagon and eight-point star backgrounds for the corresponding bubble presets. */
private class NoorPolygonDrawable(
    private val kind: Int,
    private val fillTop: Int,
    private val fillBottom: Int,
    private val strokeColor: Int,
    private val strokeWidthPx: Float
) : android.graphics.drawable.Drawable() {
    private val fillPaint = android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG).apply {
        style = android.graphics.Paint.Style.FILL
        pathEffect = android.graphics.CornerPathEffect(if (kind == 0) 10f else 5f)
    }
    private val linePaint = android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG).apply {
        style = android.graphics.Paint.Style.STROKE
        strokeJoin = android.graphics.Paint.Join.ROUND
        pathEffect = android.graphics.CornerPathEffect(if (kind == 0) 10f else 5f)
    }
    private val path = android.graphics.Path()
    private fun rebuild() {
        path.reset()
        val b = bounds
        val cx = b.exactCenterX()
        val cy = b.exactCenterY()
        val radius = kotlin.math.min(b.width(), b.height()) / 2f - strokeWidthPx
        if (radius <= 0f) return
        if (kind == 0) {
            for (i in 0 until 6) {
                val angle = Math.toRadians(-90.0 + 60.0 * i)
                val x = (cx + radius * kotlin.math.cos(angle)).toFloat()
                val y = (cy + radius * kotlin.math.sin(angle)).toFloat()
                if (i == 0) path.moveTo(x, y) else path.lineTo(x, y)
            }
        } else {
            val inner = radius * 0.765f
            for (i in 0 until 16) {
                val r = if (i % 2 == 0) radius else inner
                val angle = Math.toRadians(-90.0 + 22.5 * i)
                val x = (cx + r * kotlin.math.cos(angle)).toFloat()
                val y = (cy + r * kotlin.math.sin(angle)).toFloat()
                if (i == 0) path.moveTo(x, y) else path.lineTo(x, y)
            }
        }
        path.close()
        fillPaint.shader = android.graphics.LinearGradient(
            0f, b.top.toFloat(), 0f, b.bottom.toFloat(),
            fillTop, fillBottom, android.graphics.Shader.TileMode.CLAMP
        )
    }
    override fun onBoundsChange(bounds: android.graphics.Rect) { super.onBoundsChange(bounds); rebuild() }
    override fun draw(canvas: android.graphics.Canvas) {
        if (path.isEmpty) rebuild()
        canvas.drawPath(path, fillPaint)
        if (strokeWidthPx > 0f) {
            linePaint.color = strokeColor
            linePaint.strokeWidth = strokeWidthPx
            canvas.drawPath(path, linePaint)
        }
    }
    override fun getOutline(outline: android.graphics.Outline) {
        val b = bounds
        if (kind == 0 && !path.isEmpty && android.os.Build.VERSION.SDK_INT >= 21) {
            try { outline.setConvexPath(path); return } catch (_: Exception) { }
        }
        outline.setOval(b.left, b.top, b.right, b.bottom)
    }
    override fun setAlpha(alpha: Int) { fillPaint.alpha = alpha; linePaint.alpha = alpha }
    override fun setColorFilter(filter: android.graphics.ColorFilter?) { fillPaint.colorFilter = filter; linePaint.colorFilter = filter }
    @Deprecated("Deprecated in Android") override fun getOpacity() = android.graphics.PixelFormat.TRANSLUCENT
}

private class NoorSideIconDrawable(private val command: String, private val pack: Int) : android.graphics.drawable.Drawable() {
    private val p = android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG).apply { style = android.graphics.Paint.Style.STROKE; strokeCap = android.graphics.Paint.Cap.ROUND; strokeJoin = android.graphics.Paint.Join.ROUND }
    private val a = android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG).apply { style = android.graphics.Paint.Style.FILL }
    override fun getIntrinsicWidth() = 72
    override fun getIntrinsicHeight() = 72
    override fun setAlpha(alpha: Int) { p.alpha = alpha; a.alpha = alpha }
    override fun setColorFilter(filter: android.graphics.ColorFilter?) { p.colorFilter = filter; a.colorFilter = filter }
    @Deprecated("Deprecated in Android") override fun getOpacity() = android.graphics.PixelFormat.TRANSLUCENT
    override fun draw(c: android.graphics.Canvas) {
        val b = bounds; val save = c.save(); c.translate(b.left.toFloat(), b.top.toFloat()); c.scale(b.width()/100f, b.height()/100f)
        // Enlarge the glyph around its centre so the artwork fills the bubble instead of floating in a wide empty margin.
        c.scale(1.12f, 1.12f, 50f, 50f)
        val strokeRgb = when (pack) {
            6, 9, 10, 16 -> android.graphics.Color.WHITE
            7, 8 -> android.graphics.Color.rgb(28,47,69)
            11, 12 -> android.graphics.Color.rgb(245,211,117)
            13 -> android.graphics.Color.rgb(18,92,72)
            14 -> android.graphics.Color.rgb(88,56,18)
            15 -> android.graphics.Color.rgb(186,255,235)
            else -> android.graphics.Color.WHITE
        }
        val accentRgb = when (pack) {
            6 -> android.graphics.Color.rgb(255,211,112)
            7, 8 -> android.graphics.Color.rgb(255,178,74)
            9 -> android.graphics.Color.rgb(255,236,179)
            10 -> android.graphics.Color.rgb(125,235,255)
            11, 12 -> android.graphics.Color.WHITE
            13 -> android.graphics.Color.rgb(232,168,56)
            14 -> android.graphics.Color.rgb(176,92,28)
            15 -> android.graphics.Color.rgb(255,160,235)
            16 -> android.graphics.Color.rgb(255,214,102)
            else -> android.graphics.Color.rgb(255,211,112)
        }
        p.color = strokeRgb
        p.strokeWidth = when (pack) { 7 -> 11f; 9 -> 7f; 10, 11, 15 -> 6.5f; 13 -> 8.5f; 14 -> 9f; 16 -> 7.5f; else -> 6f }
        a.color = accentRgb
        if (pack == 8) { c.drawCircle(50f,50f,44f,a); p.color = android.graphics.Color.rgb(28,47,69) }
        fun line(x:Float,y:Float,x2:Float,y2:Float) { c.drawLine(x,y,x2,y2,p) }
        fun circle(x:Float,y:Float,r:Float,paint:android.graphics.Paint=p) { c.drawCircle(x,y,r,paint) }
        fun poly(vararg v:Float) { val q=android.graphics.Path(); q.moveTo(v[0],v[1]); var i=2; while(i+1<v.size){q.lineTo(v[i],v[i+1]);i+=2}; c.drawPath(q,p) }
        when(command) {
            "prayer" -> { poly(17f,80f,17f,48f,50f,20f,83f,48f,83f,80f); line(10f,84f,90f,84f); circle(50f,13f,5f,a) }
            "adhkar" -> { listOf(50f to 16f,68f to 24f,79f to 43f,74f to 63f,57f to 78f,37f to 76f,21f to 60f,22f to 40f,34f to 24f).forEach { circle(it.first,it.second,5f) }; line(50f,10f,50f,5f) }
            "quran" -> { poly(12f,27f,42f,20f,50f,29f,58f,20f,88f,27f,88f,79f,58f,71f,50f,80f,42f,71f,12f,79f,12f,27f); line(50f,29f,50f,80f); line(22f,41f,40f,37f); line(60f,37f,78f,41f) }
            "wird" -> { c.drawArc(18f,18f,82f,82f,205f,305f,false,p); poly(28f,42f,44f,38f,50f,44f,56f,38f,72f,42f,72f,68f,56f,65f,50f,71f,44f,65f,28f,68f,28f,42f); line(50f,44f,50f,71f); line(36f,49f,45f,47f); line(55f,47f,64f,49f); line(62f,76f,69f,83f); line(69f,83f,83f,68f) }
            "customize" -> { line(18f,30f,82f,30f); line(18f,50f,82f,50f); line(18f,70f,82f,70f); circle(38f,30f,7f); circle(65f,50f,7f); circle(30f,70f,7f); line(76f,12f,76f,22f); line(71f,17f,81f,17f) }
            "calendar" -> { poly(17f,25f,83f,25f,83f,82f,17f,82f,17f,25f); line(17f,42f,83f,42f); line(34f,14f,34f,31f); line(66f,14f,66f,31f); circle(35f,57f,4f,a); circle(51f,57f,4f,a); circle(67f,57f,4f,a) }
            "qibla" -> { circle(50f,50f,37f); poly(50f,10f,62f,52f,50f,43f,38f,52f,50f,10f); circle(50f,55f,5f,a) }
            "assistant","ask" -> { poly(50f,8f,59f,39f,90f,50f,59f,61f,50f,92f,41f,61f,10f,50f,41f,39f,50f,8f); circle(79f,19f,4f,a); circle(21f,79f,3f,a) }
            "events" -> { poly(20f,69f,28f,59f,28f,43f,36f,28f,50f,22f,64f,28f,72f,43f,72f,59f,80f,69f,20f,69f); circle(50f,80f,6f,a); line(42f,14f,58f,14f) }
            "settings" -> { circle(50f,50f,29f); circle(50f,50f,10f,a); for(i in 0..7){val r=Math.PI*i/4;line((50+35*kotlin.math.cos(r)).toFloat(),(50+35*kotlin.math.sin(r)).toFloat(),(50+43*kotlin.math.cos(r)).toFloat(),(50+43*kotlin.math.sin(r)).toFloat())} }
            else -> { circle(50f,50f,30f); poly(32f,50f,45f,64f,70f,36f) }
        }
        if(pack==8){a.color=android.graphics.Color.rgb(255,178,74);circle(82f,18f,6f,a)}
        c.restoreToCount(save)
    }
}

    /** Load transparent PNG icons for NOOR side bubbles; cache them for low-overhead redraws. */
    private fun loadBubbleIcon(fileName: String, tintColor: Int? = null): Bitmap {
        val safeName = fileName.substringAfterLast('/').takeIf { it.matches(Regex("[a-z_]+\\.png")) } ?: "assistant.png"
        val cacheKey = safeName + ":" + (tintColor?.toString() ?: "original")
        return bubbleIconCache[cacheKey] ?: run {
            val decoded = try { assets.open("bubble_icons/$safeName").use { BitmapFactory.decodeStream(it) } } catch (_: Exception) { null }
            val source = BubbleVectorIcons.trimTransparent(decoded ?: Bitmap.createBitmap(96, 96, Bitmap.Config.ARGB_8888), 0.025f)
            val bitmap = if (tintColor == null) source else {
                val output = Bitmap.createBitmap(source.width, source.height, Bitmap.Config.ARGB_8888)
                val canvas = android.graphics.Canvas(output)
                val paint = android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG).apply {
                    colorFilter = android.graphics.PorterDuffColorFilter(tintColor, android.graphics.PorterDuff.Mode.SRC_IN)
                }
                canvas.drawBitmap(source, 0f, 0f, paint)
                output
            }
            bubbleIconCache[cacheKey] = bitmap
            bitmap
        }
    }

    /** Shared service-to-gallery mapping used by both rendering and selection precedence. */
    private fun galleryGroupsFor(command: String): List<String> = when (command) {
            "prayer" -> listOf("p2-1", "p1-1")
            "quran" -> listOf("p2-2", "p1-2")
            "qibla" -> listOf("p2-3", "p1-5")
            "adhkar" -> listOf("p2-4", "p1-3")
            "content", "events" -> listOf("p2-5")
            "calendar" -> listOf("p2-6", "p1-4")
            "khatma" -> listOf("p2-7", "p1-8")
            "wird", "worship" -> listOf("p2-8", "p2-7")
            "bookmark" -> listOf("p2-9")
            "search" -> listOf("p2-10")
            "favorite", "favorites" -> listOf("p2-11")
            "notes" -> listOf("p2-12")
            "tasks" -> listOf("p2-13")
            "family" -> listOf("p2-14")
            "analytics" -> listOf("p2-15")
            "ask", "assistant" -> listOf("p2-16", "p1-12")
            "downloads", "download" -> listOf("p2-17")
            "audio", "recitation" -> listOf("p2-18", "p1-9")
            "bubbleCustomize" -> listOf("p2-19", "p1-7")
            "themes" -> listOf("p2-20", "p1-11")
            "backup" -> listOf("p2-21")
            "settings" -> listOf("p2-22", "p1-6")
            "more" -> listOf("p2-23")
            "about" -> listOf("p2-24")
            "tafsir" -> listOf("p1-10")
            else -> emptyList()
        }

    private fun scheduleBubbleIconCacheWarmup() {
        val token = ++bubbleIconWarmupScheduleToken
        handler.postDelayed({ if (token == bubbleIconWarmupScheduleToken) prewarmBubbleIconCache() }, 220)
    }
    /** Resolve saved category IDs to the selected pre-designed full-colour illustration asset. */
    /** Render the first orbit icons off the UI thread so the first bubble open stays smooth. */
    private fun prewarmBubbleIconCache(onComplete: (() -> Unit)? = null) {
        if (bubbleIconWarmupRunning) {
            if (onComplete != null) handler.postDelayed({ prewarmBubbleIconCache(onComplete) }, 100)
            return
        }
        if (!prefs().getBoolean("bubbleIconSemanticMigrationV2", false)) {
            try {
                val icons = org.json.JSONObject(prefs().getString("bubbleIconSelectionsJson", "{}") ?: "{}")
                icons.remove("p1-7"); icons.remove("p1-8"); icons.remove("p1-12")
                prefs().edit().putString("bubbleIconSelectionsJson", icons.toString())
                    .putBoolean("bubbleIconSemanticMigrationV2", true).apply()
            } catch (_: Exception) { prefs().edit().putBoolean("bubbleIconSemanticMigrationV2", true).apply() }
        }
        bubbleIconWarmupRunning = true
        Thread({
            try {
                val saved = try { org.json.JSONObject(prefs().getString("bubbleIconSelectionsJson", "{}") ?: "{}") } catch (_: Exception) { org.json.JSONObject() }
                val style = prefs().getInt("bubbleIconArtStyle", 1).coerceIn(0, 2)
                val tint = try { Color.parseColor(prefs().getString("bubbleIconColor", "#176B5B")) } catch (_: Exception) { Color.rgb(23, 107, 91) }
                listOf("prayer", "adhkar", "quran", "worship", "calendar", "qibla", "ask", "content", "settings", "bubbleCustomize").forEach { command ->
                    val groups = galleryGroupsFor(command)
                    val key = groups.firstOrNull { saved.optInt(it, 0) in 1..5 } ?: groups.firstOrNull()
                    val iconName = key?.let { BubbleVectorIcons.assetNameFor(it) } ?: return@forEach
                    val option = key?.let { saved.optInt(it, 1).coerceIn(1, 5) } ?: 1
                    BubbleVectorIcons.render(this, iconName, option, tint, style)
                }
            } catch (_: Exception) {
                // A failed warm-up must never prevent the native bubble from opening.
            } finally {
                bubbleIconWarmupRunning = false
                onComplete?.let { handler.post(it) }
            }
        }, "NoorBubbleIconWarmup").start()
    }
    private fun loadSelectedBubbleIcon(command: String, fallbackFile: String, tintColor: Int? = null): Bitmap {
        if (!prefs().getBoolean("bubbleIconSemanticMigrationV2", false)) {
            try {
                val icons = org.json.JSONObject(prefs().getString("bubbleIconSelectionsJson", "{}") ?: "{}")
                icons.remove("p1-7"); icons.remove("p1-8"); icons.remove("p1-12")
                prefs().edit().putString("bubbleIconSelectionsJson", icons.toString())
                    .putBoolean("bubbleIconSemanticMigrationV2", true).apply()
            } catch (_: Exception) { prefs().edit().putBoolean("bubbleIconSemanticMigrationV2", true).apply() }
        }
        val groups = galleryGroupsFor(command)
        val saved = try {
            org.json.JSONObject(prefs().getString("bubbleIconSelectionsJson", "{}") ?: "{}")
        } catch (_: Exception) { org.json.JSONObject() }
        // New semantic pictograms are the default; saved gallery choices override them per service.
        val selectedKey = groups.firstOrNull { saved.optInt(it, 0) in 1..5 } ?: groups.firstOrNull()
        if (selectedKey == null) return loadBubbleIcon(fallbackFile, tintColor)
        val option = saved.optInt(selectedKey, 1).coerceIn(1, 5)
        val iconName = BubbleVectorIcons.assetNameFor(selectedKey)
        val selectedIconTint = try { Color.parseColor(prefs().getString("bubbleIconColor", "#176B5B")) } catch (_: Exception) { tintColor }
        if (iconName != null) BubbleVectorIcons.render(this, iconName, option, selectedIconTint ?: tintColor, prefs().getInt("bubbleIconArtStyle", 1).coerceIn(0, 2))?.let { return it }
        return loadBubbleIcon(fallbackFile, tintColor)
    }
    /** True only when the user explicitly selected a gallery illustration for this service. */
    private fun userPickedGalleryIcon(command: String): Boolean {
        // The shared resolver ensures a saved choice wins over native fallback
        // glyphs for every service represented in the icon gallery.
        val groups = galleryGroupsFor(command)
        if (groups.isEmpty()) return false
        val saved = try { org.json.JSONObject(prefs().getString("bubbleIconSelectionsJson", "{}") ?: "{}") }
            catch (_: Exception) { org.json.JSONObject() }
        return groups.any { saved.optInt(it, 0) in 1..5 }
    }

    /** Live prayer timer and shrinking ring inside the prayer orbit bubble. */
    private inner class PrayerOrbitBubbleView(context: android.content.Context, iconStyle: Int = 0) : TextView(context) {
        private val density = resources.displayMetrics.density
        private val ringPaint = android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG).apply {
            style = android.graphics.Paint.Style.STROKE
            strokeCap = android.graphics.Paint.Cap.ROUND
        }
        private var ringFraction = 0f
        private var ringUrgent = false
        init {
            gravity = Gravity.CENTER
            val prayerTint = when (iconStyle) {
                1 -> Color.rgb(245, 211, 117)
                2 -> Color.rgb(35, 132, 82)
                3 -> Color.rgb(116, 226, 255)
                4 -> Color.WHITE
                5 -> Color.rgb(246, 199, 91)
                else -> null
            }
            setTextColor(if (iconStyle == 2) Color.rgb(16, 100, 58) else if (iconStyle == 3 || iconStyle == 5) prayerTint ?: Color.WHITE else Color.WHITE)
            textSize = 8.2f
            typeface = Typeface.DEFAULT_BOLD
            setPadding((2*density).toInt(), (2*density).toInt(), (2*density).toInt(), (2*density).toInt())
            setLineSpacing(0f, 0.92f)
            val prayerIconSize = (36*density).toInt()
            // Always use the selected atlas artwork; the art-family selector must change
            // the drawing itself even when a bubble shell theme is active.
            val prayerDrawable: android.graphics.drawable.Drawable =
                BitmapDrawable(resources, Bitmap.createScaledBitmap(loadSelectedBubbleIcon("prayer", "prayer.png", prayerTint), prayerIconSize, prayerIconSize, true))
            prayerDrawable.setBounds(0, 0, prayerIconSize, prayerIconSize)
            setCompoundDrawables(null, prayerDrawable, null, null)
            compoundDrawablePadding = (1*density).toInt()
        }
        fun updateCountdown(prayerName: String?, atMs: Long?, nowMs: Long) {
            val time = BubbleOrbitRules.countdownText(nowMs, atMs)
            text = time
            contentDescription = if (prayerName.isNullOrBlank() || atMs == null) "الصلاة القادمة، لا توجد مواقيت متاحة"
                else "الصلاة القادمة: " + prayerName + "، متبقي " + time.replace(':', '،')
            ringFraction = BubbleOrbitRules.ringFraction(nowMs, atMs)
            ringUrgent = BubbleOrbitRules.prayerSoon(nowMs, atMs)
            ringPaint.color = if (ringUrgent) Color.rgb(241, 196, 15) else Color.rgb(190, 245, 220)
            invalidate()
        }
        override fun onDraw(canvas: android.graphics.Canvas) {
            super.onDraw(canvas)
            val stroke = 3f*density
            ringPaint.strokeWidth = stroke
            val inset = stroke/2f + density
            val rect = android.graphics.RectF(inset, inset, width-inset, height-inset)
            if (rect.width() > stroke && rect.height() > stroke && ringFraction > 0f) {
                ringPaint.color = Color.argb(75, 170, 205, 190)
                canvas.drawArc(rect, -90f, 360f, false, ringPaint)
                ringPaint.color = if (ringUrgent) Color.rgb(241, 196, 15) else Color.rgb(190, 245, 220)
                canvas.drawArc(rect, -90f, 360f*ringFraction, false, ringPaint)
            }
        }
    }

    private fun showQuickMenu(anchor: WindowManager.LayoutParams) {
        if (quickMenu != null) { hideQuickMenu(); return }
        val d = resources.displayMetrics.density
        val item = (56 * d * bubbleScale()).toInt()
        val radius = (prefs().getInt("bubbleOrbitRadiusDp", 116).coerceIn(100, 150) * d).toInt()
        orbitRotation = prefs().getFloat("bubbleOrbitRotation", orbitRotation.toFloat()).toDouble()
        val size = (radius * 2 + item + 12*d).toInt()
        val menu = FrameLayout(this).apply {
            elevation = 24*d
            isClickable = true
            // Empty space inside the orbit is outside the side bubbles: close the group.
            setOnTouchListener { _, event ->
                if (event.actionMasked == MotionEvent.ACTION_DOWN) {
                    hideQuickMenu()
                    true
                } else true
            }
        }
        // A continuous orbit guide sits behind the action bubbles. The screen edge clips
        // the off-screen half naturally, instead of hiding individual bubbles in code.
        val orbitTrack = object : View(this) {
            private val trackPaint = android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG).apply {
                color = Color.argb(105, 23, 107, 91)
                style = android.graphics.Paint.Style.STROKE
                strokeWidth = (2.2f * d).coerceAtLeast(1f)
            }
            override fun onDraw(canvas: android.graphics.Canvas) {
                super.onDraw(canvas)
                canvas.drawCircle(width / 2f, height / 2f, radius.toFloat(), trackPaint)
            }
        }
        menu.addView(orbitTrack, FrameLayout.LayoutParams(size, size))
        data class BubbleAction(val iconFile: String, val label: String, val command: String, val color: Int)
        // NOOR orbit: Islamic services only. Productivity, family, habit and test tools are intentionally excluded.
        val baseActions = listOf(
            BubbleAction("prayer.png", "الصلاة والأذان", "prayer", Color.rgb(16,130,100)),
            BubbleAction("adhkar.png", "الأذكار", "adhkar", Color.rgb(42,145,119)),
            BubbleAction("quran.png", "المصحف الشريف", "quran", Color.rgb(32,117,91)),
            BubbleAction("wird.png", "الورد والختمة", "worship", Color.rgb(43,132,101)),
            BubbleAction("calendar.png", "التقويم الهجري", "calendar", Color.rgb(150,112,43)),
            BubbleAction("qibla.png", "اتجاه القبلة", "qibla", Color.rgb(48,119,151)),
            BubbleAction("assistant.png", "المساعد الإسلامي", "ask", Color.rgb(23,107,91)),
            BubbleAction("events.png", "إسلاميات ومناسبات", "content", Color.rgb(128,91,46)),
            BubbleAction("settings.png", "إعدادات نور", "settings", Color.rgb(82,98,105)),
            BubbleAction("customize.png", "تخصيص الفقاعات", "bubbleCustomize", Color.rgb(54,132,116)),
            BubbleAction("close.png", "إغلاق النوافذ", "closeWindows", Color.rgb(190,55,55))
        )
        val usage = try {
            val saved = org.json.JSONObject(prefs().getString("bubbleOrbitUsage", "{}") ?: "{}")
            val map = HashMap<String, Int>(); val keys = saved.keys()
            while (keys.hasNext()) { val key = keys.next(); map[key] = saved.optInt(key, 0) }
            map
        } catch (_: Exception) { emptyMap<String, Int>() }
        val nextPrayer = Snapshot.nextPrayer(this)
        val prayerSoon = nextPrayer != null && nextPrayer.second - System.currentTimeMillis() in 1L..(15L*60L*1000L)
        val order = BubbleOrbitRules.order(baseActions.map { it.command }, usage, prayerSoon)
        val actions = baseActions.sortedBy { order.indexOf(it.command).let { index -> if (index < 0) Int.MAX_VALUE else index } }
        val buttons = mutableListOf<View>()
        activeSideIconStyle = prefs().getInt("bubbleSideIconStyle", 0).coerceIn(0, 16)
        actions.forEach { a ->
            val themeIconTint = when (activeSideIconStyle) {
                1 -> Color.rgb(245, 211, 117)       // Islamic emerald + gold
                2 -> Color.rgb(35, 132, 82)         // calm nature
                3 -> Color.rgb(116, 226, 255)       // night neon
                4 -> Color.WHITE                    // vivid gradient
                5 -> Color.rgb(246, 199, 91)        // luxury gold
                6 -> Color.WHITE
                7 -> Color.rgb(16, 76, 88)
                8 -> Color.rgb(28, 47, 69)
                9, 10, 16 -> Color.WHITE
                11, 12 -> Color.rgb(245, 211, 117)
                13 -> Color.rgb(18, 92, 72)
                14 -> Color.rgb(88, 56, 18)
                15 -> Color.rgb(186, 255, 235)
                else -> null
            }
            val themeFill = when (activeSideIconStyle) {
                1 -> Color.rgb(7, 83, 61)
                2 -> Color.rgb(232, 248, 237)
                3 -> Color.rgb(13, 24, 54)
                4 -> Color.rgb(112, 57, 211)
                5 -> Color.rgb(24, 20, 12)
                6 -> Color.rgb(28, 35, 61)
                7 -> Color.rgb(235, 248, 245)
                8 -> Color.rgb(255, 245, 224)
                9 -> Color.rgb(226, 80, 120)
                10 -> Color.argb(174, 15, 23, 42)
                11, 12 -> Color.rgb(16, 128, 98)
                13 -> Color.rgb(220, 239, 227)
                14 -> Color.rgb(250, 232, 184)
                15 -> Color.rgb(24, 24, 72)
                16 -> Color.argb(140, 6, 24, 22)
                else -> a.color
            }
            val themeStroke = when (activeSideIconStyle) {
                1 -> Color.rgb(239, 197, 92)
                2 -> Color.rgb(117, 190, 137)
                3 -> Color.rgb(64, 205, 255)
                4 -> Color.rgb(255, 255, 255)
                5 -> Color.rgb(225, 177, 67)
                6 -> Color.rgb(255, 211, 112)
                7 -> Color.rgb(19, 153, 126)
                8 -> Color.rgb(255, 178, 74)
                9 -> Color.rgb(255, 214, 170)
                10 -> Color.argb(153, 255, 255, 255)
                11, 12 -> Color.rgb(239, 197, 92)
                13 -> Color.rgb(150, 200, 170)
                14 -> Color.rgb(184, 128, 44)
                15 -> Color.rgb(120, 230, 214)
                16 -> Color.WHITE
                else -> Color.WHITE
            }
            val b: View = if (a.command == "prayer") {
                PrayerOrbitBubbleView(this, activeSideIconStyle).apply {
                    prayerOrbitBubbleView = this
                    val next = Snapshot.nextPrayer(this@FloatingBubbleService)
                    updateCountdown(next?.first, next?.second, System.currentTimeMillis())
                }
            } else {
                ImageView(this).apply {
                    // Keep artwork selection and the 17 bubble-shell themes independent.
                    // Every theme now renders the chosen five-shape atlas art family.
                    scaleType = ImageView.ScaleType.FIT_CENTER
                    setPadding(0, 0, 0, 0)
                    setImageBitmap(loadSelectedBubbleIcon(a.command, a.iconFile, themeIconTint))
                }
            }
            b.contentDescription = a.label
            b.isClickable = true
            b.isFocusable = true
            val circle: android.graphics.drawable.Drawable = when (activeSideIconStyle) {
                11 -> NoorPolygonDrawable(0, Color.rgb(16,128,98), Color.rgb(8,92,72), themeStroke, 3f*d)
                12 -> NoorPolygonDrawable(1, Color.rgb(20,118,88), Color.rgb(10,78,60), themeStroke, 2.5f*d)
                else -> android.graphics.drawable.GradientDrawable().apply {
                    shape = if (activeSideIconStyle == 4 || activeSideIconStyle == 13) android.graphics.drawable.GradientDrawable.RECTANGLE else android.graphics.drawable.GradientDrawable.OVAL
                    cornerRadius = if (activeSideIconStyle == 4 || activeSideIconStyle == 13) 24*d else 0f
                    if (activeSideIconStyle == 4) {
                        orientation = android.graphics.drawable.GradientDrawable.Orientation.TL_BR
                        colors = intArrayOf(Color.rgb(255, 92, 151), Color.rgb(105, 76, 235), Color.rgb(24, 190, 190))
                    } else if (activeSideIconStyle == 9) {
                        orientation = android.graphics.drawable.GradientDrawable.Orientation.TL_BR
                        colors = intArrayOf(Color.rgb(255,176,92), Color.rgb(226,80,120), Color.rgb(96,62,178))
                    } else if (activeSideIconStyle == 14) {
                        orientation = android.graphics.drawable.GradientDrawable.Orientation.TL_BR
                        colors = intArrayOf(Color.rgb(250,232,184), Color.rgb(222,170,80))
                    } else if (activeSideIconStyle == 15) {
                        orientation = android.graphics.drawable.GradientDrawable.Orientation.TL_BR
                        colors = intArrayOf(Color.rgb(24,24,72), Color.rgb(98,52,168), Color.rgb(14,130,140))
                    } else setColor(themeFill)
                    setStroke((if (activeSideIconStyle == 1 || activeSideIconStyle == 5 || activeSideIconStyle == 16) 4f else 2f).times(d).toInt().coerceAtLeast(1), themeStroke)
                }
            }
            val mask = android.graphics.drawable.GradientDrawable().apply {
                shape = android.graphics.drawable.GradientDrawable.OVAL
                setColor(Color.WHITE)
            }
            b.background = android.graphics.drawable.RippleDrawable(
                ColorStateList.valueOf(Color.argb(72, 255, 255, 255)), circle, mask)
            b.elevation = 8*d
            b.setOnClickListener {
                b.performHapticFeedback(android.view.HapticFeedbackConstants.VIRTUAL_KEY)
                try {
                    val counts = org.json.JSONObject(prefs().getString("bubbleOrbitUsage", "{}") ?: "{}")
                    counts.put(a.command, (counts.optInt(a.command, 0) + 1).coerceAtMost(100000))
                    prefs().edit().putString("bubbleOrbitUsage", counts.toString()).apply()
                } catch (_: Exception) { }
                hideQuickMenu()
                when (a.command) {
                    "closeWindows" -> { hideQuickMenu(); hideAssistantOverlay(); hideReminderViews(); closeAllMiniWindows() }
                    "ask" -> openMiniWindow("ask")
                    "quran" -> {
                        // The Quran bubble is a launcher for the real full-screen reader,
                        // never a resizable service overlay.
                        hideAssistantOverlay()
                        closeAllMiniWindows()
                        launchMainAppToTab("quran")
                    }
                    else -> openMiniWindow(a.command)
                }
            }
            buttons.add(b); menu.addView(b, FrameLayout.LayoutParams(item,item))
        }
        fun placeButtons(rotation: Double) {
            val centerX = size/2.0
            val centerY = size/2.0
            // All bubbles remain in the orbit. The overlay window itself is positioned
            // around the true main-bubble centre and is clipped by the physical screen edge.
            // This avoids abrupt visibility toggles and makes rotation visually continuous.
            buttons.forEachIndexed { i,b ->
                val angle = (-Math.PI/2.0) + (2.0*Math.PI * i/buttons.size) + rotation
                val x = (centerX + radius*kotlin.math.cos(angle) - item/2).toInt()
                val y = (centerY + radius*kotlin.math.sin(angle) - item/2).toInt()
                val lp = b.layoutParams as FrameLayout.LayoutParams
                lp.leftMargin=x; lp.topMargin=y; b.layoutParams=lp
                b.visibility = View.VISIBLE
            }
        }
        placeButtons(orbitRotation)
        // Rotate by the actual polar angle around the main bubble, not a dx/dy approximation.
        buttons.forEach { button ->
            var downAngle = 0f
            var downRotation = orbitRotation
            var sideDragged = false
            var sideMoved = false
            button.setOnTouchListener { v, ev ->
                val centerX = anchorCenterX(anchor)
                val centerY = anchorCenterY(anchor)
                when (ev.actionMasked) {
                    MotionEvent.ACTION_DOWN -> {
                        sideDragged = false
                        sideMoved = false
                        downAngle = Math.toDegrees(kotlin.math.atan2((ev.rawY-centerY).toDouble(), (ev.rawX-centerX).toDouble())).toFloat()
                        downRotation = orbitRotation
                        true
                    }
                    MotionEvent.ACTION_MOVE -> {
                        val nowAngle = Math.toDegrees(kotlin.math.atan2((ev.rawY-centerY).toDouble(), (ev.rawX-centerX).toDouble())).toFloat()
                        var delta = nowAngle - downAngle
                        if (delta > 180f) delta -= 360f
                        if (delta < -180f) delta += 360f
                        if (kotlin.math.abs(delta) > 5f) sideMoved = true
                        sideDragged = sideMoved && prefs().getBoolean("bubbleSideRotationEnabled", true)
                        if (sideDragged) {
                            orbitRotation = downRotation + Math.toRadians(delta.toDouble())
                            prefs().edit().putFloat("bubbleOrbitRotation", orbitRotation.toFloat()).apply()
                            placeButtons(orbitRotation)
                        }
                        true
                    }
                    MotionEvent.ACTION_UP -> { if (!sideMoved) v.performClick(); true }
                    MotionEvent.ACTION_CANCEL -> true
                    else -> true
                }
            }
        }
        val type = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY else @Suppress("DEPRECATION") WindowManager.LayoutParams.TYPE_PHONE
        // Keep the overlay centre exactly on the main bubble, even when this means
        // a negative window coordinate. FLAG_LAYOUT_NO_LIMITS lets the display clip
        // the off-screen half naturally without shifting the orbit away from its anchor.
        val x = anchorCenterX(anchor).toInt() - size/2
        val y = anchorCenterY(anchor).toInt() - size/2
        val lp = WindowManager.LayoutParams(size,size,type,WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL or WindowManager.LayoutParams.FLAG_WATCH_OUTSIDE_TOUCH or WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS or WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,PixelFormat.TRANSLUCENT).apply {
            gravity=Gravity.TOP or Gravity.LEFT; this.x=x; this.y=y
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
        }
        try {
            windowManager.addView(menu, lp)
            menu.setOnTouchListener { _, event ->
                if (event.actionMasked == MotionEvent.ACTION_OUTSIDE || event.actionMasked == MotionEvent.ACTION_DOWN) {
                    hideQuickMenu()
                    true
                } else true
            }
            quickMenu = menu
            quickMenuParams = lp
            // Keep the main bubble above the menu window so it remains clickable.
            // Otherwise the transparent center of the menu window intercepts taps.
            bubble?.let { main ->
                val mainLp = params
                if (mainLp != null) {
                    try { windowManager.removeView(main) } catch (_: Exception) {}
                    try { windowManager.addView(main, mainLp) } catch (_: Exception) {}
                }
            }
        } catch (_: Exception) {}
    }

    private fun prefs() = getSharedPreferences("noor_native", MODE_PRIVATE)
    private var appliedBubbleScale = 1f
    private fun bubbleScale(): Float = prefs().getInt("bubbleScalePercent", 100).coerceIn(80, 140) / 100f
    private fun bubbleAlpha(): Float = prefs().getInt("bubbleAlphaPercent", 100).coerceIn(50, 100) / 100f
    private fun applyBubbleAlpha() { bubble?.alpha = bubbleAlpha() }
    private fun refreshBubbleAppearance() {
        val view = bubble as? MainBubbleView ?: return
        val lp = params ?: return
        val nextScale = bubbleScale()
        val ratio = (nextScale / appliedBubbleScale.coerceIn(0.8f, 1.4f)).coerceIn(0.55f, 1.75f)
        val centerX = lp.x + lp.width / 2
        val centerY = lp.y + lp.height / 2
        lp.width = (lp.width * ratio).toInt().coerceAtLeast((36 * resources.displayMetrics.density).toInt())
        lp.height = (lp.height * ratio).toInt().coerceAtLeast((36 * resources.displayMetrics.density).toInt())
        val (screenW, screenH) = realScreenSize()
        lp.x = (centerX - lp.width / 2).coerceIn(0, (screenW - lp.width).coerceAtLeast(0))
        lp.y = (centerY - lp.height / 2).coerceIn(0, (screenH - navigationBarBottomInset(screenW, screenH) - lp.height).coerceAtLeast(0))
        if (!prefs().getBoolean("bubbleFreeMove", false)) {
            val edge = edgeDistances((lp.x + lp.width / 2).toFloat(), (lp.y + lp.height / 2).toFloat(), screenW, screenH).minByOrNull { it.second }?.first ?: "left"
            dockMainBubble(view, lp, edge, screenW, screenH, lp.x + lp.width / 2, lp.y + lp.height / 2)
        }
        appliedBubbleScale = nextScale
        applyBubbleAlpha()
        try { windowManager.updateViewLayout(view, lp) } catch (_: Exception) { }
        view.post { syncAdhanMuteBubble(); syncAssistantStopBubble(); syncReminderOverlay(lp) }
    }

    /** Prefer a natural network Arabic voice; retain an installed offline Arabic voice as a real fallback. */
    private fun configureAssistantVoice() {
        val engine = tts ?: return
        try {
            val voices = engine.voices.orEmpty().filter { it.locale.language.equals("ar", true) }
            val wantedFemale = prefs().getString("assistantVoiceGender", "female") != "male"
            val hints = if (wantedFemale) listOf("female", "woman", "amira", "salma", "hoda", "laila", "sara") else listOf("male", "man", "ahmed", "hamza", "omar")
            fun score(v: android.speech.tts.Voice) = hints.any { v.name.contains(it, true) }
            networkArabicVoice = voices.filter { it.isNetworkConnectionRequired }
                .sortedWith(compareByDescending<android.speech.tts.Voice> { score(it) }.thenByDescending { it.quality }).firstOrNull()
            localArabicVoice = voices.filter { !it.isNetworkConnectionRequired }
                .sortedWith(compareByDescending<android.speech.tts.Voice> { score(it) }.thenByDescending { it.quality }).firstOrNull()
            // Network voice first for natural speech; if unavailable, use local Arabic immediately.
            val preferred = networkArabicVoice ?: localArabicVoice
            if (preferred != null) engine.voice = preferred else engine.language = Locale("ar")
            engine.setPitch(1.0f)
            engine.setSpeechRate(0.96f)
        } catch (_: Exception) {
            try { engine.language = Locale("ar"); engine.setPitch(1.0f) } catch (_: Exception) { }
        }
    }

    private fun speak(text: String) {
        val clean = text.trim().take(700)
        if (clean.isBlank()) return
        pendingFallbackText = clean
        fallbackAttempted = false
        if (!ttsReady) return
        configureAssistantVoice()
        val quranLike = clean.contains("﴿") || clean.contains("﴾") || clean.contains("سورة ") ||
            (clean.count { it in "ًٌٍَُِّْٰ" } >= 5 && clean.length >= 24)
        val speechText = if (quranLike) clean.replace("﴿", "، ").replace("﴾", "، ").replace("ۖ", "، ").replace("ۗ", "، ") else clean
        // The selected engine controls assistant speech and displayed Quran verses alike.
        // Gender selection applies only to the legacy Android TTS engine.
        val neuralEligible = prefs().getString("assistantVoiceEngine", "old") == "neural"
        val web = assistantWebView
        if (neuralEligible && web != null && overlayPageReady) {
            try {
                setAssistantSpeaking(true)
                web.evaluateJavascript("(function(){if(window.AlishlahNeuralVoice){window.AlishlahNeuralVoice.speak(" + org.json.JSONObject.quote(speechText) + ");return true;}return false;})()") { result ->
                    if (result != "true") handler.post { setAssistantSpeaking(false); speakWithAndroidTts(speechText, quranLike) }
                }
                return
            } catch (_: Exception) { setAssistantSpeaking(false) }
        }
        speakWithAndroidTts(speechText, quranLike)
    }

    private fun applyAssistantAudioAttributes() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            val unified = prefs().getString("audioControlMode", "current") == "unified"
            val attrs = AudioAttributes.Builder()
                .setUsage(if (unified) AudioAttributes.USAGE_MEDIA else AudioAttributes.USAGE_ASSISTANCE_ACCESSIBILITY)
                .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                .build()
            try { tts?.setAudioAttributes(attrs) } catch (_: Exception) { }
        }
    }

    private fun speakWithAndroidTts(speechText: String, quranLike: Boolean) {
        try {
            applyAssistantAudioAttributes()
            tts?.setSpeechRate(if (quranLike) 0.78f else 0.96f)
            tts?.speak(speechText, TextToSpeech.QUEUE_FLUSH, null, "alislah_voice")
        } catch (_: Exception) { retryWithLocalArabicVoice() }
    }

    /** A failed/missing online voice never silences the assistant: retry once with offline Arabic TTS. */
    private fun retryWithLocalArabicVoice() {
        if (fallbackAttempted) return
        val text = pendingFallbackText
        val local = localArabicVoice
        if (text.isBlank() || local == null) return
        fallbackAttempted = true
        try {
            applyAssistantAudioAttributes()
            tts?.voice = local
            tts?.setPitch(1.0f)
            val quranLike = text.contains("﴿") || text.contains("﴾") || text.contains("سورة ") ||
                (text.count { it in "ًٌٍَُِّْٰ" } >= 5 && text.length >= 24)
            tts?.setSpeechRate(if (quranLike) 0.78f else 0.96f)
            val speechText = if (quranLike) text.replace("﴿", "، ").replace("﴾", "، ").replace("ۖ", "، ").replace("ۗ", "، ") else text
            tts?.speak(speechText, TextToSpeech.QUEUE_FLUSH, null, "alislah_voice_local_fallback")
        } catch (_: Exception) { }
    }

    private fun speakLatestReply() {
        val web = assistantWebView ?: return
        web.evaluateJavascript("(function(){var x=document.querySelector('#messages .bubble.assistant:last-child');return x?(x.innerText||x.textContent||''):''})()") { raw ->
            val value = try { org.json.JSONTokener(raw ?: "").nextValue() as? String ?: "" } catch (_: Exception) { "" }
            if (value.isNotBlank() && value != lastSpokenReply && !value.contains("أحاول الاتصال")) {
                lastSpokenReply = value
                if (prefs().getString("voiceMode", "both") != "text") { autoListenAfterSpeech = true; speak(value) }
            }
        }
    }

    private fun showCloseButton(anchor: WindowManager.LayoutParams) {
        if (closeButton != null) return
        val size = (38 * resources.displayMetrics.density).toInt()
        val xButton = TextView(this).apply {
            text = "×"
            textSize = 27f
            setTextColor(Color.WHITE)
            gravity = Gravity.CENTER
            background = android.graphics.drawable.GradientDrawable().apply {
                shape = android.graphics.drawable.GradientDrawable.OVAL
                setColor(Color.rgb(180, 35, 24))
                setStroke((2 * resources.displayMetrics.density).toInt(), Color.WHITE)
            }
            contentDescription = "إغلاق الفقاعة العائمة"
            setOnClickListener {
                getSharedPreferences("noor_native", MODE_PRIVATE).edit().putBoolean("overlayEnabled", false).apply()
                handler.removeCallbacks(reshowBubble)
                stopSelf()
            }
        }
        val type = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY else @Suppress("DEPRECATION") WindowManager.LayoutParams.TYPE_PHONE
        val cp = WindowManager.LayoutParams(size, size, type, WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL, PixelFormat.TRANSLUCENT).apply {
            gravity = Gravity.TOP or Gravity.START
            x = (anchor.x + 42 * resources.displayMetrics.density).toInt()
            y = (anchor.y - 12 * resources.displayMetrics.density).toInt().coerceAtLeast(0)
        }
        try { windowManager.addView(xButton, cp); closeButton = xButton; closeParams = cp } catch (_: Exception) {}
    }

    private fun hideCloseButton() {
        closeButton?.let { try { windowManager.removeView(it) } catch (_: Exception) {} }
        closeButton = null
        closeParams = null
    }

    /** Keeps the existing green bubble design while orienting its half-capsule to the selected display edge. */
    private inner class MainBubbleView(context: android.content.Context) : View(context) {
        // "circle" = half-clipped circle; top/bottom/left/right = edge-attached half-capsule.
        var capsuleEdge: String = "top"
        val dockedAtCamera: Boolean get() = capsuleEdge != "circle"
        private val fill = android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG).apply {
            color = try { Color.parseColor(prefs().getString("mainBubbleColor", "#176B5B")) } catch (_: Exception) { Color.rgb(23, 107, 91) }
            style = android.graphics.Paint.Style.FILL
        }
        private val stroke = android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.rgb(75, 205, 165)
            style = android.graphics.Paint.Style.STROKE
            strokeWidth = (1.5f * resources.displayMetrics.density).coerceAtLeast(1f)
        }
        private val markPaint = android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.WHITE
            textAlign = android.graphics.Paint.Align.CENTER
            typeface = Typeface.DEFAULT_BOLD
        }
        private val wavePaint = android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.WHITE
            strokeWidth = (3.2f * resources.displayMetrics.density).coerceAtLeast(2f)
            strokeCap = android.graphics.Paint.Cap.ROUND
        }
        @Volatile private var mode: String = "idle"
        @Volatile private var badgeCount: Int = 0
        private val badgeFill = android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG).apply { color = Color.rgb(190, 45, 52); style = android.graphics.Paint.Style.FILL }
        private val badgeText = android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG).apply { color = Color.WHITE; textAlign = android.graphics.Paint.Align.CENTER; typeface = Typeface.DEFAULT_BOLD }
        private val prayerRingPaint = android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG).apply { style = android.graphics.Paint.Style.STROKE; strokeCap = android.graphics.Paint.Cap.ROUND; strokeWidth = 3f * resources.displayMetrics.density }
        @Volatile private var prayerRingFraction = 0f
        @Volatile private var prayerRingUrgent = false
        fun setPrayerRing(fraction: Float, urgent: Boolean) { prayerRingFraction = fraction.coerceIn(0f,1f); prayerRingUrgent = urgent; postInvalidate() }
        fun setBrandColor(color: Int) { fill.color = color; postInvalidate() }
        fun setSpeaking(active: Boolean) { setBubbleMode(if (active) "speaking" else if (assistantListening) "listening" else "idle") }
        fun setBubbleMode(value: String) { mode = value; postInvalidate() }
        fun setBadge(value: Int) { badgeCount = value.coerceAtLeast(0); postInvalidate() }
        override fun onDraw(canvas: android.graphics.Canvas) {
            super.onDraw(canvas)
            val w = width.toFloat(); val h = height.toFloat()
            val d = resources.displayMetrics.density
            if (capsuleEdge == "circle") {
                val r = minOf(w, h) / 2f - stroke.strokeWidth
                canvas.drawCircle(w / 2f, h / 2f, r, fill)
                canvas.drawCircle(w / 2f, h / 2f, r, stroke)
                markPaint.textSize = 25f * d
            } else {
                val radius = minOf(w, h) / 2f
                val path = android.graphics.Path().apply {
                    when (capsuleEdge) {
                        "bottom" -> {
                            moveTo(radius, 0f); quadTo(0f, 0f, 0f, radius)
                            lineTo(0f, h); lineTo(w, h); lineTo(w, radius)
                            quadTo(w, 0f, w-radius, 0f); close()
                        }
                        "left" -> {
                            moveTo(0f, 0f); lineTo(w-radius, 0f)
                            quadTo(w, 0f, w, radius); lineTo(w, h-radius)
                            quadTo(w, h, w-radius, h); lineTo(0f, h); close()
                        }
                        "right" -> {
                            moveTo(radius, 0f); quadTo(0f, 0f, 0f, radius)
                            lineTo(0f, h-radius); quadTo(0f, h, radius, h)
                            lineTo(w, h); lineTo(w, 0f); close()
                        }
                        else -> { // top: straight edge is attached to the top of the display.
                            moveTo(0f, 0f); lineTo(w, 0f); lineTo(w, h-radius)
                            quadTo(w, h, w-radius, h); lineTo(radius, h)
                            quadTo(0f, h, 0f, h-radius); close()
                        }
                    }
                }
                canvas.drawPath(path, fill)
                canvas.drawPath(path, stroke)
                markPaint.textSize = 16f * d
            }
            val centerX = w / 2f
            val centerY = h / 2f
            if (prayerRingFraction > 0f) {
                val ringRadius = minOf(w, h) * 0.46f
                val ringRect = android.graphics.RectF(centerX-ringRadius, centerY-ringRadius, centerX+ringRadius, centerY+ringRadius)
                prayerRingPaint.color = Color.argb(75, 170, 205, 190)
                canvas.drawArc(ringRect, -90f, 360f, false, prayerRingPaint)
                prayerRingPaint.color = if (prayerRingUrgent) Color.rgb(231, 177, 55) else Color.rgb(110, 220, 177)
                canvas.drawArc(ringRect, -90f, 360f*prayerRingFraction, false, prayerRingPaint)
            }
            when (mode) {
                "speaking" -> {
                    val count = 5
                    val spacing = 7f * d
                    val phase = android.os.SystemClock.uptimeMillis() / 115.0
                    for (i in 0 until count) {
                        val wave = kotlin.math.abs(kotlin.math.sin(phase + i * 0.82))
                        val barHeight = (5f + wave.toFloat() * 13f) * d
                        val x = centerX + (i - (count - 1) / 2f) * spacing
                        canvas.drawLine(x, centerY - barHeight / 2f, x, centerY + barHeight / 2f, wavePaint)
                    }
                    postInvalidateDelayed(85L)
                }
                "listening" -> {
                    markPaint.textSize = 22f * d
                    canvas.drawText("🎙", centerX, centerY - (markPaint.ascent() + markPaint.descent()) / 2f, markPaint)
                    val pulse = (android.os.SystemClock.uptimeMillis() / 180L % 2L == 0L)
                    if (pulse) canvas.drawCircle(centerX + 15*d, centerY - 13*d, 3.5f*d, badgeFill)
                    postInvalidateDelayed(260L)
                }
                "thinking", "waiting" -> {
                    val phase = android.os.SystemClock.uptimeMillis() / 260L
                    for (i in 0..2) {
                        val alpha = if ((phase % 3).toInt() == i) 255 else 125
                        val paint = android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG).apply { color = Color.argb(alpha,255,255,255); style = android.graphics.Paint.Style.FILL }
                        canvas.drawCircle(centerX + (i-1)*9f*d, centerY, 3f*d, paint)
                    }
                    postInvalidateDelayed(220L)
                }
                else -> canvas.drawText("✦", centerX, centerY - (markPaint.ascent() + markPaint.descent()) / 2f, markPaint)
            }
            if (badgeCount > 0) {
                val bx = (w - 10*d).coerceAtLeast(10*d)
                val by = (9*d).coerceAtLeast(9*d)
                val br = 9.5f*d
                canvas.drawCircle(bx, by, br, badgeFill)
                badgeText.textSize = (if (badgeCount > 9) 8f else 10f)*d
                canvas.drawText(if (badgeCount > 9) "9+" else badgeCount.toString(), bx, by - (badgeText.ascent() + badgeText.descent())/2f, badgeText)
            }
        }
    }

    private data class NavigationBarGeometry(val edge: String, val inset: Int)

    /** Resolve the real navigation-bar edge; Android can move it to a landscape side on some devices. */
    private fun navigationBarGeometry(screenW: Int, screenH: Int): NavigationBarGeometry {
        fun dimension(name: String): Int {
            val id = resources.getIdentifier(name, "dimen", "android")
            return if (id == 0) 0 else try { resources.getDimensionPixelSize(id) } catch (_: Exception) { 0 }
        }
        fun systemBoolean(name: String): Boolean? {
            val id = resources.getIdentifier(name, "bool", "android")
            return if (id == 0) null else try { resources.getBoolean(id) } catch (_: Exception) { null }
        }
        val maxInset = (96 * resources.displayMetrics.density).toInt().coerceAtLeast(1)
        if (screenW <= screenH) {
            val inset = (dimension("navigation_bar_height").takeIf { it > 0 }
                ?: dimension("navigation_bar_height_landscape").takeIf { it > 0 }
                ?: (24 * resources.displayMetrics.density).toInt()).coerceIn(0, maxInset)
            return NavigationBarGeometry("bottom", inset)
        }
        val rotation = try { windowManager.defaultDisplay.rotation } catch (_: Exception) { Surface.ROTATION_90 }
        val canMove = systemBoolean("config_navBarCanMove") ?: false
        // On some OEM builds config_navBarCanMove is missing or reports the wrong value.
        // Compare real display size with app-usable size to detect a side navigation strip.
        val sideDifference = try {
            val real = DisplayMetrics(); val usable = DisplayMetrics()
            @Suppress("DEPRECATION")
            windowManager.defaultDisplay.getRealMetrics(real)
            @Suppress("DEPRECATION")
            windowManager.defaultDisplay.getMetrics(usable)
            (real.widthPixels - usable.widthPixels).coerceAtLeast(0)
        } catch (_: Exception) { 0 }
        val heightDifference = try {
            val real = DisplayMetrics(); val usable = DisplayMetrics()
            @Suppress("DEPRECATION")
            windowManager.defaultDisplay.getRealMetrics(real)
            @Suppress("DEPRECATION")
            windowManager.defaultDisplay.getMetrics(usable)
            (real.heightPixels - usable.heightPixels).coerceAtLeast(0)
        } catch (_: Exception) { 0 }
        val sideBarDetected = sideDifference >= (18 * resources.displayMetrics.density).toInt() &&
            sideDifference > heightDifference
        if ((canMove || sideBarDetected) && (rotation == Surface.ROTATION_90 || rotation == Surface.ROTATION_270)) {
            val width = (sideDifference.takeIf { sideBarDetected && it > 0 }
                ?: dimension("navigation_bar_width").takeIf { it > 0 }
                ?: (24 * resources.displayMetrics.density).toInt()).coerceIn(0, maxInset)
            if (width > 0) {
                val edge = if (rotation == Surface.ROTATION_270) "left" else "right"
                return NavigationBarGeometry(edge, width)
            }
        }
        val landscapeHeight = dimension("navigation_bar_height_landscape").takeIf { it > 0 }
            ?: dimension("navigation_bar_height").takeIf { it > 0 }
            ?: (24 * resources.displayMetrics.density).toInt()
        return NavigationBarGeometry("bottom", landscapeHeight.coerceIn(0, maxInset))
    }

    /** Dock the main bubble to an edge, centring a half-circle on the system navigation-bar boundary. */
    private fun dockMainBubble(view: MainBubbleView, lp: WindowManager.LayoutParams, edge: String,
                               screenW: Int, screenH: Int, anchorX: Int, anchorY: Int) {
        val d = resources.displayMetrics.density
        val landscape = screenW > screenH
        val scale = bubbleScale()
        val circle = (58 * d * scale).toInt()
        val thickness = (52 * d * scale).toInt()
        val capsuleLength = (90 * d * scale).toInt()
        val navigation = navigationBarGeometry(screenW, screenH)
        val cutoutWidth = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            try { windowManager.defaultDisplay.cutout?.boundingRects?.filter { it.width() > 0 && it.height() > 0 }?.maxByOrNull { it.width() * it.height() }?.width() ?: 0 } catch (_: Exception) { 0 }
        } else 0
        when (edge) {
            "top" -> {
                view.capsuleEdge = "top"
                lp.width = if (!landscape) (((cutoutWidth + (24*d).toInt()).coerceIn((42*d).toInt(), (78*d).toInt()) + (30*d).toInt()) * scale).toInt() else capsuleLength
                lp.height = thickness
                val center = if (!landscape) cameraCenterX(screenW) else anchorX
                lp.x = (center - lp.width/2).coerceIn(0, (screenW-lp.width).coerceAtLeast(0)); lp.y = 0
            }
            "left", "right" -> {
                if (landscape && navigation.edge == edge) {
                    // System navigation buttons occupy this side: align the bubble centre with
                    // the app/navigation boundary so exactly the exposed half remains tappable.
                    view.capsuleEdge = "circle"
                    lp.width = circle; lp.height = circle
                    val boundary = if (edge == "left") navigation.inset else screenW - navigation.inset
                    lp.x = boundary - circle/2
                    lp.y = (anchorY-circle/2).coerceIn(0, (screenH-circle).coerceAtLeast(0))
                } else if (landscape) {
                    view.capsuleEdge = edge
                    lp.width = thickness; lp.height = capsuleLength
                    lp.x = if (edge == "left") 0 else screenW - thickness
                    lp.y = (anchorY - capsuleLength/2).coerceIn(0, (screenH-capsuleLength).coerceAtLeast(0))
                } else {
                    view.capsuleEdge = "circle"
                    lp.width = circle; lp.height = circle
                    lp.x = if (edge == "left") -(circle/2) else screenW - circle/2
                    lp.y = (anchorY-circle/2).coerceIn(0, (screenH-circle).coerceAtLeast(0))
                }
            }
            else -> {
                view.capsuleEdge = "circle"
                lp.width = circle; lp.height = circle
                lp.x = (anchorX-circle/2).coerceIn(-(circle/2), (screenW-circle/2))
                val boundary = if (navigation.edge == "bottom") screenH - navigation.inset else screenH
                lp.y = boundary - circle/2
            }
        }
        view.requestLayout()
    }

    /** Height occupied by a bottom navigation bar; side bars are handled by navigationBarGeometry(). */
    private fun navigationBarBottomInset(screenW: Int, screenH: Int): Int {
        val navigation = navigationBarGeometry(screenW, screenH)
        return if (navigation.edge == "bottom") navigation.inset else 0
    }

    private fun edgeDistances(centerX: Float, centerY: Float, screenW: Int, screenH: Int): List<Pair<String, Float>> {
        val navigation = navigationBarGeometry(screenW, screenH)
        val leftBoundary = if (navigation.edge == "left") navigation.inset else 0
        val rightBoundary = if (navigation.edge == "right") screenW - navigation.inset else screenW
        val bottomBoundary = if (navigation.edge == "bottom") screenH - navigation.inset else screenH
        return listOf(
            "left" to kotlin.math.abs(centerX - leftBoundary),
            "right" to kotlin.math.abs(rightBoundary - centerX),
            "top" to kotlin.math.abs(centerY),
            "bottom" to kotlin.math.abs(bottomBoundary - centerY)
        )
    }

    private fun startVoiceTaskFromBubble() {
        hideQuickMenu()
        val launch = Intent(this, MainActivity::class.java).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP)
            putExtra("dz.alislah.app.extra.START_VOICE_TASK", true)
        }
        try { startActivity(launch) } catch (_: Exception) { mainLongPressTriggered = false }
    }

    private fun stopVoiceTaskFromBubble() {
        val stop = Intent(this, MainActivity::class.java).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP)
            putExtra("dz.alislah.app.extra.STOP_VOICE_TASK", true)
        }
        try { startActivity(stop) } catch (_: Exception) { }
    }

    /** Physical display bounds, not app-content bounds: status/navigation bars must not shift the camera anchor. */
    private fun realScreenSize(): Pair<Int, Int> {
        val metrics = DisplayMetrics()
        @Suppress("DEPRECATION")
        windowManager.defaultDisplay.getRealMetrics(metrics)
        return Pair(metrics.widthPixels, metrics.heightPixels)
    }

    private fun cameraCenterX(screenWidth: Int): Int {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            try {
                // DisplayCutout coordinates are physical-display coordinates. Pair them with getRealMetrics().
                @Suppress("DEPRECATION")
                val cutout = windowManager.defaultDisplay.cutout
                val rect = cutout?.boundingRects
                    ?.filter { it.width() > 0 && it.height() > 0 }
                    ?.maxByOrNull { it.width() * it.height() }
                if (rect != null) return rect.centerX().coerceIn(0, screenWidth)
            } catch (_: Exception) { }
        }
        // Android 8.0/8.1 and devices without cutout metadata: use the physical screen centre.
        return screenWidth / 2
    }

    /** Resolve which landscape side contains the physical camera/display cutout. */
    private fun landscapeCameraEdge(screenW: Int, screenH: Int): String {
        if (screenW <= screenH || Build.VERSION.SDK_INT < Build.VERSION_CODES.P) return "left"
        return try {
            @Suppress("DEPRECATION")
            val rect = windowManager.defaultDisplay.cutout?.boundingRects
                ?.filter { it.width() > 0 && it.height() > 0 }
                ?.maxByOrNull { it.width() * it.height() }
            if (rect == null) "left" else if (rect.centerX() < screenW / 2) "left" else "right"
        } catch (_: Exception) { "left" }
    }

    private fun rememberBubbleAnchor(orientation: Int, lp: WindowManager.LayoutParams, screenW: Int, screenH: Int) {
        if (screenW <= 0 || screenH <= 0) return
        val x = ((lp.x + lp.width / 2f) / screenW).coerceIn(0f, 1f)
        val y = ((lp.y + lp.height / 2f) / screenH).coerceIn(0f, 1f)
        if (orientation == Configuration.ORIENTATION_LANDSCAPE) {
            landscapeAnchorXRatio = x; landscapeAnchorYRatio = y
            prefs().edit().putFloat("bubbleLandscapeXRatio", x).putFloat("bubbleLandscapeYRatio", y).apply()
        } else if (orientation == Configuration.ORIENTATION_PORTRAIT) {
            portraitAnchorXRatio = x; portraitAnchorYRatio = y
            prefs().edit().putFloat("bubblePortraitXRatio", x).putFloat("bubblePortraitYRatio", y).apply()
        }
    }

    private fun maybeShowBubbleHint(view: MainBubbleView) {
        val next = Snapshot.nextPrayer(this)
        val now = System.currentTimeMillis()
        val remaining = (next?.second ?: 0L) - now
        val key: String
        val message: String
        if (next != null && remaining in 1L..(15L*60L*1000L)) {
            val minutes = ((remaining + 59_999L) / 60_000L).toInt()
            key = "prayer:${next.second}"
            message = "بعد $minutes د: ${next.first}"
        } else {
            val due = dueTaskCount()
            if (due <= 0) return
            key = "tasks:${Snapshot.todayKey()}"
            message = "لديك $due مهام مستحقة"
        }
        if (prefs().getString("bubbleHintLastKey", "") == key) return
        prefs().edit().putString("bubbleHintLastKey", key).apply()
        val pos = IntArray(2); view.getLocationOnScreen(pos)
        if (bubbleHint == null) bubbleHint = BubbleHint(this, windowManager)
        bubbleHint?.show(message, pos[0], pos[1], view.width, view.height, view.capsuleEdge)
    }

    private fun showBubble() {
        if (bubble != null) return
        windowManager = getSystemService(WINDOW_SERVICE) as WindowManager
        val d = resources.displayMetrics.density
        // Use the full physical display so the status bar cannot offset the cutout anchor.
        val (screenW, screenH) = realScreenSize()
        lastBubbleScreenWidth = screenW
        lastBubbleScreenHeight = screenH
        lastConfigOrientation = if (screenW > screenH) Configuration.ORIENTATION_LANDSCAPE else Configuration.ORIENTATION_PORTRAIT
        lastDisplayRotation = try { windowManager.defaultDisplay.rotation } catch (_: Exception) { Surface.ROTATION_0 }
        val circleSize = (58 * d).toInt()
        val cameraX = cameraCenterX(screenW)
        val cutoutWidth = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            try { windowManager.defaultDisplay.cutout?.boundingRects?.maxByOrNull { it.width() * it.height() }?.width() ?: 0 } catch (_: Exception) { 0 }
        } else 0
        val opening = (cutoutWidth + (24 * d).toInt()).coerceIn((42*d).toInt(), (78*d).toInt())
        val initialScale = bubbleScale()
        // dockMainBubble applies the scale once when anchoring the view.
        val dockWidth = opening + (30 * d).toInt()
        val dockHeight = (52 * d).toInt()
        val view = MainBubbleView(this).apply {
            capsuleEdge = "top"
            contentDescription = "فقاعة نور؛ أثناء تحدث المساعد اضغط لإيقاف الصوت، والضغط المطوّل للاستماع"
            elevation = 18 * d
            setSpeaking(assistantSpeaking)
        }
        var gestureStartEdge = view.capsuleEdge
        val type = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY else @Suppress("DEPRECATION") WindowManager.LayoutParams.TYPE_PHONE
        val lp = WindowManager.LayoutParams(dockWidth, dockHeight, type, WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL or WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS or WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN, PixelFormat.TRANSLUCENT).apply {
            gravity = Gravity.TOP or Gravity.LEFT
            x = (cameraX - dockWidth / 2).coerceIn(0, (screenW - dockWidth).coerceAtLeast(0))
            y = 0
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
            }
        }
        // Restore the user's last edge/position independently for portrait and landscape.
        val landscape = screenW > screenH
        val savedX = prefs().getFloat(if (landscape) "bubbleLandscapeXRatio" else "bubblePortraitXRatio", -1f)
        val savedY = prefs().getFloat(if (landscape) "bubbleLandscapeYRatio" else "bubblePortraitYRatio", -1f)
        val applyLeftEdgeMigration = !prefs().getBoolean("bubbleLeftEdgeMigrationV1", false)
        if (applyLeftEdgeMigration) {
            dockMainBubble(view, lp, "left", screenW, screenH, 0, screenH / 2)
            prefs().edit()
                .putBoolean("bubbleLeftEdgeMigrationV1", true)
                .putBoolean("bubbleInitialAnchorSet", true)
                .putFloat("bubblePortraitXRatio", 0.02f).putFloat("bubblePortraitYRatio", 0.50f)
                .putFloat("bubbleLandscapeXRatio", 0.02f).putFloat("bubbleLandscapeYRatio", 0.50f)
                .apply()
            rememberBubbleAnchor(lastConfigOrientation, lp, screenW, screenH)
        } else if (savedX in 0f..1f && savedY in 0f..1f) {
            val centerX = (savedX * screenW).toInt()
            val centerY = (savedY * screenH).toInt()
            val edge = edgeDistances(centerX.toFloat(), centerY.toFloat(), screenW, screenH).minByOrNull { it.second }?.first ?: "left"
            dockMainBubble(view, lp, edge, screenW, screenH, centerX, centerY)
        } else if (prefs().getBoolean("bubbleUserRequestedLeftEdge", false) || !prefs().getBoolean("bubbleInitialAnchorSet", false)) {
            // New installs start on the left edge; an explicit voice command keeps this preference.
            dockMainBubble(view, lp, "left", screenW, screenH, 0, screenH / 2)
            prefs().edit().putBoolean("bubbleInitialAnchorSet", true).apply()
            rememberBubbleAnchor(lastConfigOrientation, lp, screenW, screenH)
        } else if (landscape) {
            // Existing installs without a saved position retain the camera-side landscape default.
            val cameraSide = landscapeCameraEdge(screenW, screenH)
            dockMainBubble(view, lp, cameraSide, screenW, screenH,
                if (cameraSide == "left") 0 else screenW, screenH / 2)
        }
        view.setBadge(dueTaskCount())
        view.setBubbleMode(bubbleState)
        view.alpha = bubbleAlpha()
        appliedBubbleScale = initialScale
        rememberBubbleAnchor(lastConfigOrientation, lp, screenW, screenH)
        view.setOnTouchListener { v, event ->
            when (event.action) {
                MotionEvent.ACTION_DOWN -> {
                    handler.removeCallbacks(fadeBubbleWhenIdle)
                    restoreAutoHiddenBubble()
                    v.alpha = bubbleAlpha()
                    if (assistantSpeaking) {
                        speakingTapConsumed = true
                        pendingMainTap?.let { handler.removeCallbacks(it) }
                        pendingMainTap = null
                        lastTapAt = 0L
                        stopAssistantSpeech()
                        return@setOnTouchListener true
                    }
                    speakingTapConsumed = false
                    gestureStartEdge = view.capsuleEdge
                    dragged = false; mainLongPressTriggered = false
                    downAt = System.currentTimeMillis(); startX = lp.x; startY = lp.y; touchX = event.rawX; touchY = event.rawY
                    mainLongPressRunnable?.let { handler.removeCallbacks(it) }
                    val longPress = Runnable {
                        val action = prefs().getString("bubbleLongPressAction", "voice") ?: "voice"
                        if (!dragged && bubble === v && action != "none") {
                            mainLongPressTriggered = true
                            longPressTriggeredAction = action
                            pendingMainTap?.let { handler.removeCallbacks(it) }
                            pendingMainTap = null
                            lastTapAt = 0L
                            if (action == "voice") { showAssistantOverlay("ask"); handler.postDelayed({ startAssistantListening() }, 350L) }
                            else if (action == "menu") showQuickMenu(lp)
                        }
                    }
                    mainLongPressRunnable = longPress
                    handler.postDelayed(longPress, 650L)
                    true
                }
                MotionEvent.ACTION_MOVE -> {
                    val dx = (event.rawX - touchX).toInt(); val dy = (event.rawY - touchY).toInt()
                    if (kotlin.math.abs(dx) > 8 || kotlin.math.abs(dy) > 8) {
                        if (!dragged) mainLongPressRunnable?.let { handler.removeCallbacks(it) }
                        dragged = true
                        if (mainLongPressTriggered) {
                            if (longPressTriggeredAction == "voice") stopAssistantListening()
                            mainLongPressTriggered = false
                            longPressTriggeredAction = ""
                        }
                    }
                    if (dragged) {
                        pendingMainTap?.let { handler.removeCallbacks(it) }
                        pendingMainTap = null
                        lastTapAt = 0L
                        val (currentW, currentH) = realScreenSize()
                        lp.x = (startX + dx).coerceIn(-(lp.width / 2), currentW - (lp.width / 2))
                        val bottomInset = navigationBarBottomInset(currentW, currentH)
                        lp.y = (startY + dy).coerceIn(0, (currentH-bottomInset-lp.height).coerceAtLeast(0))
                        try { windowManager.updateViewLayout(v, lp) } catch (_: Exception) {}
                        v.post { if (quickMenu != null) syncQuickMenuToAnchor(lp); syncReminderOverlay(lp); syncAdhanMuteBubble(); syncAssistantStopBubble() }
                    }
                    true
                }
                MotionEvent.ACTION_UP -> {
                    if (speakingTapConsumed) { speakingTapConsumed = false; return@setOnTouchListener true }
                    mainLongPressRunnable?.let { handler.removeCallbacks(it) }
                    mainLongPressRunnable = null
                    if (mainLongPressTriggered) {
                        v.performHapticFeedback(android.view.HapticFeedbackConstants.LONG_PRESS)
                        if (longPressTriggeredAction == "voice") stopAssistantListening()
                        mainLongPressTriggered = false
                        longPressTriggeredAction = ""
                        dragged = false
                        lastTapAt = 0L
                        return@setOnTouchListener true
                    }
                    if (dragged) {
                        val (currentW, currentH) = realScreenSize()
                        val density = resources.displayMetrics.density
                        val swipeDx = event.rawX - touchX
                        val swipeDy = event.rawY - touchY
                        val swipeDistance = kotlin.math.hypot(swipeDx.toDouble(), swipeDy.toDouble())
                        val fastInwardSwipe = System.currentTimeMillis() - downAt <= 480L &&
                            swipeDistance >= 78*d && swipeDistance <= 210*d && when (gestureStartEdge) {
                                "left" -> swipeDx >= 70*d && kotlin.math.abs(swipeDx) > kotlin.math.abs(swipeDy)*1.15f
                                "right" -> swipeDx <= -70*d && kotlin.math.abs(swipeDx) > kotlin.math.abs(swipeDy)*1.15f
                                "top" -> swipeDy >= 70*d && kotlin.math.abs(swipeDy) > kotlin.math.abs(swipeDx)*1.15f
                                "bottom" -> swipeDy <= -70*d && kotlin.math.abs(swipeDy) > kotlin.math.abs(swipeDx)*1.15f
                                else -> false
                            }
                        val centerX = lp.x + lp.width / 2
                        val centerY = lp.y + lp.height / 2
                        val distances = edgeDistances(centerX.toFloat(), centerY.toFloat(), currentW, currentH)
                        val edge = distances.minByOrNull { it.second }?.first ?: "left"
                        if (!prefs().getBoolean("bubbleFreeMove", false)) {
                            dockMainBubble(view, lp, edge, currentW, currentH, centerX, centerY)
                        }
                        rememberBubbleAnchor(if (currentW > currentH) Configuration.ORIENTATION_LANDSCAPE else Configuration.ORIENTATION_PORTRAIT, lp, currentW, currentH)
                        try { windowManager.updateViewLayout(v, lp) } catch (_: Exception) {}
                        v.post { if (quickMenu != null) syncQuickMenuToAnchor(lp); syncReminderOverlay(lp); syncAdhanMuteBubble(); syncAssistantStopBubble() }
                        if (fastInwardSwipe) {
                            when (prefs().getString("bubbleSwipeAction", "menu")) {
                                "dashboard" -> openMiniWindow("miniDashboard")
                                "none" -> Unit
                                else -> showQuickMenu(lp)
                            }
                        } else scheduleIdleBubbleFade()
                    } else if (assistantSpeaking) {
                        pendingMainTap?.let { handler.removeCallbacks(it) }
                        pendingMainTap = null
                        lastTapAt = 0L
                        stopAssistantSpeech()
                    } else {
                        v.performHapticFeedback(android.view.HapticFeedbackConstants.VIRTUAL_KEY)
                        val now = System.currentTimeMillis()
                        val doubleTapWindow = 320L
                        if (lastTapAt != 0L && now - lastTapAt <= doubleTapWindow) {
                            pendingMainTap?.let { handler.removeCallbacks(it) }
                            pendingMainTap = null
                            lastTapAt = 0L
                            when (prefs().getString("bubbleDoubleTapAction", "app")) {
                                "menu" -> if (quickMenu != null) hideQuickMenu() else showQuickMenu(lp)
                                "ask" -> showQuickAsk()
                                "none" -> Unit
                                else -> { hideQuickMenu(); openMainApp() }
                            }
                        } else {
                            lastTapAt = now
                            val singleTap = Runnable {
                                if (lastTapAt == now) {
                                    when (prefs().getString("bubbleSingleTapAction", "menu")) {
                                        "app" -> openMainApp()
                                        "none" -> Unit
                                        else -> if (quickMenu != null) hideQuickMenu() else showQuickMenu(lp)
                                    }
                                    lastTapAt = 0L
                                }
                                pendingMainTap = null
                            }
                            pendingMainTap?.let { handler.removeCallbacks(it) }
                            pendingMainTap = singleTap
                            handler.postDelayed(singleTap, doubleTapWindow)
                            scheduleIdleBubbleFade()
                        }
                    }
                    true
                }
                MotionEvent.ACTION_CANCEL -> {
                    if (speakingTapConsumed) { speakingTapConsumed = false; return@setOnTouchListener true }
                    mainLongPressRunnable?.let { handler.removeCallbacks(it) }
                    mainLongPressRunnable = null
                    if (mainLongPressTriggered && longPressTriggeredAction == "voice") stopAssistantListening()
                    mainLongPressTriggered = false
                    longPressTriggeredAction = ""
                    false
                }
                else -> false
            }
        }
        try {
            windowManager.addView(view, lp); bubble = view; params = lp
            handler.removeCallbacks(prayerCountdownTicker)
            handler.post(prayerCountdownTicker)
            if (adhanPlaying) showAdhanMuteBubble()
            if (assistantSpeaking && !reminderSpeechActive) showAssistantStopBubble()
            if (reminderCardVisible) { ensureReminderViews(); syncReminderOverlay(lp) }
            scheduleIdleBubbleFade()
            updatePrayerRing()
            if (prefs().getBoolean("bubbleHintsEnabled", true)) view.post { maybeShowBubbleHint(view) }
            if (!miniWindowsRestored) handler.post { restoreMiniWindows() }
        } catch (_: Exception) { stopSelf() }
    }

    private fun moveBubbleToLeftEdge() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && !Settings.canDrawOverlays(this)) return
        if (bubble == null) showBubble()
        val view = bubble as? MainBubbleView ?: return
        val lp = params ?: return
        val (w, h) = realScreenSize()
        dockMainBubble(view, lp, "left", w, h, 0, h / 2)
        bubbleAutoHiddenOrigin = null
        view.alpha = bubbleAlpha()
        try { windowManager.updateViewLayout(view, lp) } catch (_: Exception) { }
        rememberBubbleAnchor(if (w > h) Configuration.ORIENTATION_LANDSCAPE else Configuration.ORIENTATION_PORTRAIT, lp, w, h)
        prefs().edit()
            .putBoolean("bubbleUserRequestedLeftEdge", true)
            .putBoolean("bubbleLeftEdgeMigrationV1", true)
            .putBoolean("bubbleInitialAnchorSet", true)
            .putFloat("bubblePortraitXRatio", 0.02f).putFloat("bubblePortraitYRatio", 0.50f)
            .putFloat("bubbleLandscapeXRatio", 0.02f).putFloat("bubbleLandscapeYRatio", 0.50f)
            .apply()
        view.post { syncReminderOverlay(lp); syncAdhanMuteBubble(); syncAssistantStopBubble() }
    }

    private fun setBubbleState(state: String) {
        bubbleState = when (state) {
            "listening", "thinking", "speaking", "waiting" -> state
            else -> "idle"
        }
        (bubble as? MainBubbleView)?.setBubbleMode(bubbleState)
    }

    private fun dueTaskCount(): Int = try {
        val raw = prefs().getString("noor_app_data", "{}") ?: "{}"
        val tasks = org.json.JSONObject(raw).optJSONArray("tasks")
        if (tasks == null) 0 else {
            val today = java.text.SimpleDateFormat("yyyy-MM-dd", java.util.Locale.US).format(java.util.Date())
            var count = 0
            for (i in 0 until tasks.length()) {
                val task = tasks.optJSONObject(i) ?: continue
                val date = task.optString("date", "")
                if (!task.optBoolean("done", false) && date.isNotBlank() && date <= today) count++
            }
            count
        }
    } catch (_: Exception) { 0 }

    private var lastLivePrayerAt = 0L
    private var lastLivePrayerName = ""
    private var lastLiveCountdownEnabled = false

    private fun updatePrayerRing() {
        val next = Snapshot.nextPrayer(this)
        val now = System.currentTimeMillis()
        prayerOrbitBubbleView?.updateCountdown(next?.first, next?.second, now)
        val fraction = BubbleOrbitRules.ringFraction(now, next?.second)
        (bubble as? MainBubbleView)?.setPrayerRing(fraction, BubbleOrbitRules.prayerSoon(now, next?.second))
    }

    private fun updateLivePrayerCountdown() {
        LiveCountdown.cancel(this)
        lastLiveCountdownEnabled = false
        lastLivePrayerAt = 0L
        lastLivePrayerName = ""
    }

    /** Rebuild the orbit on next open so every saved gallery choice is read from native preferences. */
    private fun refreshSavedBubbleIcons() {
        val reopenOrbit = quickMenu != null
        val anchor = params
        bubbleIconCache.clear()
        hideQuickMenu()
        val refreshGeneration = quickMenuRefreshGeneration
        bubble?.invalidate()
        refreshBubbleIndicator()
        if (reopenOrbit && anchor != null) {
            prewarmBubbleIconCache { if (quickMenu == null && quickMenuRefreshGeneration == refreshGeneration) showQuickMenu(anchor) }
        }
    }

    private fun refreshBubbleIndicator() {
        val brandColor = try { Color.parseColor(prefs().getString("mainBubbleColor", "#176B5B")) } catch (_: Exception) { Color.rgb(23,107,91) }
        (bubble as? MainBubbleView)?.setBrandColor(brandColor)
        (bubble as? MainBubbleView)?.setBadge(dueTaskCount())
        bubble?.invalidate()
        updateLivePrayerCountdown()
        updatePrayerRing()
    }

    private fun stopAdhanFromBubble() {
        // Do not hide the stop control optimistically. The player service's onDestroy()
        // sends ACTION_ADHAN_STOPPED after the audio resource has actually been released.
        val stopped = PrayerVoiceService.stopPlayback(this)
        if (!stopped && !prefs().getBoolean("adhanPlaying", false)) {
            adhanPlaying = false
            bubble?.invalidate()
            hideAdhanMuteBubble()
        }
    }

    private fun openMainApp() {
        val launch = Intent(this, MainActivity::class.java).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP)
        }
        try { startActivity(launch) } catch (_: Exception) { }
    }

    private fun runOverlayJs(script: String) {
        val miniWeb = activeMiniAssistantWebView
        val web = miniWeb ?: assistantWebView ?: return
        val ready = if (miniWeb != null) activeMiniAssistantReady else overlayPageReady
        if (ready) web.evaluateJavascript(script,null)
        else if (web === assistantWebView) pendingOverlayScripts.addLast(script)
    }

    private fun runOverlayJsFor(preferred: WebView?, script: String) {
        val web = preferred ?: activeMiniAssistantWebView ?: assistantWebView ?: return
        handler.post { try { web.evaluateJavascript(script,null) } catch (_:Exception) {} }
    }

    private fun bubbleBehaviorJson(): String = org.json.JSONObject()
        .put("singleTap", prefs().getString("bubbleSingleTapAction", "menu"))
        .put("doubleTap", prefs().getString("bubbleDoubleTapAction", "app"))
        .put("longPress", prefs().getString("bubbleLongPressAction", "voice"))
        .put("orbitRadiusDp", prefs().getInt("bubbleOrbitRadiusDp", 116).coerceIn(100, 150))
        .put("sideRotation", prefs().getBoolean("bubbleSideRotationEnabled", true))
        .put("hideGames", prefs().getBoolean("bubbleHideGamesEnabled", false))
        .put("swipeAction", prefs().getString("bubbleSwipeAction", "menu")).toString()

    private fun scheduleIdleBubbleFade() {
        handler.removeCallbacks(fadeBubbleWhenIdle)
        handler.postDelayed(fadeBubbleWhenIdle, 2600L)
    }

    private fun saveBubbleBehavior(singleTap: String, doubleTap: String, longPress: String, radius: Int, rotate: Boolean) {
        val single = if (singleTap in listOf("menu", "app", "none")) singleTap else "menu"
        val double = if (doubleTap in listOf("menu", "app", "ask", "none")) doubleTap else "app"
        val long = if (longPress in listOf("voice", "menu", "none")) longPress else "voice"
        prefs().edit().putString("bubbleSingleTapAction", single).putString("bubbleDoubleTapAction", double)
            .putString("bubbleLongPressAction", long).putInt("bubbleOrbitRadiusDp", radius.coerceIn(100, 150))
            .putBoolean("bubbleSideRotationEnabled", rotate).apply()
        hideQuickMenu()
    }

    private fun setOverlayDndMode(enabled: Boolean): String {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) return org.json.JSONObject().put("ok",false).put("unsupported",true).toString()
        val manager = getSystemService(NotificationManager::class.java)
        if (!manager.isNotificationPolicyAccessGranted) return org.json.JSONObject().put("ok",false).put("needsAccess",true).toString()
        return try {
            if (enabled) {
                if (!prefs().getBoolean("dndModeApplied",false)) prefs().edit().putInt("dndPreviousFilter",manager.currentInterruptionFilter).apply()
                manager.setInterruptionFilter(NotificationManager.INTERRUPTION_FILTER_PRIORITY)
                prefs().edit().putBoolean("dndModeApplied",true).apply()
            } else if (prefs().getBoolean("dndModeApplied",false)) {
                manager.setInterruptionFilter(prefs().getInt("dndPreviousFilter",NotificationManager.INTERRUPTION_FILTER_ALL))
                prefs().edit().putBoolean("dndModeApplied",false).apply()
            }
            org.json.JSONObject().put("ok",true).put("enabled",enabled).toString()
        } catch (_: Exception) { org.json.JSONObject().put("ok",false).put("message","تعذر تغيير وضع عدم الإزعاج").toString() }
    }

    inner class OverlayNativeBridge(
        private val bridgeWebView: WebView? = null,
        private val closeAction: (() -> Unit)? = null
    ) {
        @JavascriptInterface fun getAppDataJson(): String = prefs().getString("noor_app_data", "{}") ?: "{}"
        @JavascriptInterface fun saveAppDataJson(json: String) { if (json.length <= 2_000_000) { prefs().edit().putString("noor_app_data", json).apply(); handler.post { refreshBubbleIndicator(); notifyFloatingPagesDataChanged() } } }
        @JavascriptInterface fun setBubbleState(state: String) { handler.post { this@FloatingBubbleService.setBubbleState(state) } }
        @JavascriptInterface fun getEyeBreakContentCache(): String = prefs().getString("eyeBreakContentCache", "{}") ?: "{}"
        @JavascriptInterface fun saveEyeBreakContentCache(json: String) { if (json.length <= 1_000_000) prefs().edit().putString("eyeBreakContentCache", json).apply() }
        @JavascriptInterface fun getUsageStatsJson(): String = readOverlayUsageJson()
        @JavascriptInterface fun isBubbleOverlay(): Boolean = true
        @JavascriptInterface fun closeQuranReader() { handler.post { closeAction?.invoke() ?: hideAssistantOverlay() } }
        @JavascriptInterface fun getAudioControlMode(): String = prefs().getString("audioControlMode", "current") ?: "current"
        @JavascriptInterface fun setAudioControlMode(mode: String) { prefs().edit().putString("audioControlMode", if (mode == "unified") "unified" else "current").apply(); handler.post { applyAssistantAudioAttributes() } }
        @JavascriptInterface fun setAssistantVoice(gender: String) { prefs().edit().putString("assistantVoiceGender", if (gender == "male") "male" else "female").apply(); handler.post { configureAssistantVoice() } }
        @JavascriptInterface fun setAssistantVoiceEngine(engine: String) { prefs().edit().putString("assistantVoiceEngine", if (engine == "old") "old" else "neural").apply() }
        @JavascriptInterface fun isMixerTtsInstalled(): Boolean = OptionalVoicePackBridge.isInstalled(this@FloatingBubbleService)
        @JavascriptInterface fun speakMixerTts(text: String) {
            handler.post {
                val clean = text.trim().take(700)
                if (clean.isBlank()) return@post
                val quranLike = clean.contains("﴿") || clean.contains("﴾") || clean.contains("سورة ") ||
                    (clean.count { it in "ًٌٍَُِّْٰ" } >= 5 && clean.length >= 24)
                val sentToPack = OptionalVoicePackBridge.speak(this@FloatingBubbleService, clean)
                val status = if (sentToPack) "تم إرسال النص إلى حزمة الصوت العصبي الاختيارية" else "حزمة الصوت العصبي غير مثبتة؛ سيُستخدم الصوت القديم"
                runOverlayJsFor(bridgeWebView,"window.dispatchEvent(new CustomEvent('alislah:neural-voice',{detail:{ok:$sentToPack,detail:" + org.json.JSONObject.quote(status) + "}}));")
                if (!sentToPack) {
                    speakWithAndroidTts(clean.replace("﴿", "، ").replace("﴾", "، ").replace("ۖ", "، ").replace("ۗ", "، "), quranLike)
                }
            }
        }
        @JavascriptInterface fun stopMixerTts() { handler.post { OptionalVoicePackBridge.stop(this@FloatingBubbleService); try { tts?.stop() } catch (_: Exception) { } } }
        @JavascriptInterface fun speakDisplayedAyah(text: String) { handler.post { speak(text.trim().take(700)) } }
        @JavascriptInterface fun stopAssistantSpeech() { handler.post { this@FloatingBubbleService.stopAssistantSpeech() } }
        @JavascriptInterface fun onNeuralSpeechResult(success: Boolean, detail: String) {
            if (!success) handler.post {
                val text = pendingFallbackText
                if (text.isNotBlank()) {
                    val quranLike = text.contains("﴿") || text.contains("﴾") || text.contains("سورة ") ||
                        (text.count { it in "ًٌٍَُِّْٰ" } >= 5 && text.length >= 24)
                    speakWithAndroidTts(if (quranLike) text.replace("﴿", "، ").replace("﴾", "، ").replace("ۖ", "، ").replace("ۗ", "، ") else text, quranLike)
                }
            }
        }
        @JavascriptInterface fun setAssistantVoiceMode(mode: String) { prefs().edit().putString("voiceMode", if (mode == "text" || mode == "voice" || mode == "both") mode else "both").apply() }
        @JavascriptInterface fun testAssistantVoice() { handler.post { speak("مرحبًا بك في الإصلاح. صوت المساعد يعمل الآن.") } }
        @JavascriptInterface fun playAdhanTest() { PrayerScheduler.playAdhan(this@FloatingBubbleService, "اختبار") }
        @JavascriptInterface fun stopAdhan() { handler.post { stopAdhanFromBubble() } }
        @JavascriptInterface fun syncPrayerPlan(itemsJson: String, enabled: Boolean) { PrayerScheduler.sync(this@FloatingBubbleService, itemsJson.take(700000), enabled) }
        @JavascriptInterface fun enableBackgroundQuestions(enabled: Boolean) {
            prefs().edit().putBoolean("backgroundQuestionsEnabled", enabled).putBoolean("backgroundQuestionsConfigured", true).apply()
            if (enabled) BackgroundScheduler.scheduleQuestion(this@FloatingBubbleService, System.currentTimeMillis()+4*60*60*1000L) else BackgroundScheduler.cancelQuestion(this@FloatingBubbleService)
        }
        @JavascriptInterface fun getNativeStatus(): String {
            val notifications = getSystemService(NotificationManager::class.java).areNotificationsEnabled()
            val overlay = Build.VERSION.SDK_INT < 23 || Settings.canDrawOverlays(this@FloatingBubbleService)
            val power = getSystemService(android.os.PowerManager::class.java)
            return org.json.JSONObject().put("native", true).put("version", try { packageManager.getPackageInfo(packageName, 0).versionName ?: "" } catch (_: Exception) { "" })
                .put("notifications", notifications).put("microphone", checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED)
                .put("overlayEnabled", prefs().getBoolean("overlayEnabled", false)).put("overlayPermission", overlay)
                .put("usage", try { val ops = getSystemService(Context.APP_OPS_SERVICE) as android.app.AppOpsManager; ops.checkOpNoThrow(android.app.AppOpsManager.OPSTR_GET_USAGE_STATS, android.os.Process.myUid(), packageName) == android.app.AppOpsManager.MODE_ALLOWED } catch (_: Exception) { false })
                .put("battery", power.isIgnoringBatteryOptimizations(packageName)).put("questions", prefs().getBoolean("backgroundQuestionsEnabled", false))
                .put("notificationPolicyAccess", Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && getSystemService(NotificationManager::class.java).isNotificationPolicyAccessGranted)
                .put("dndModeApplied", prefs().getBoolean("dndModeApplied", false)).put("drivingMode", prefs().getBoolean("drivingMode", false)).toString()
        }
        @JavascriptInterface fun getBubbleBehaviorJson(): String = bubbleBehaviorJson()
        @JavascriptInterface fun getBubbleExtrasJson(): String = org.json.JSONObject()
            .put("mode", prefs().getString("bubbleMode", "custom"))
            .put("mainBubbleColor", prefs().getString("mainBubbleColor", "#176B5B"))
            .put("bubbleIconColor", prefs().getString("bubbleIconColor", "#176B5B"))
            .put("iconArtStyle", prefs().getInt("bubbleIconArtStyle", 1).coerceIn(0, 2))
            .put("sideIconStyle", prefs().getInt("bubbleSideIconStyle", 0).coerceIn(0, 16))
            .put("scalePercent", prefs().getInt("bubbleScalePercent", 100).coerceIn(80, 140))
            .put("alphaPercent", prefs().getInt("bubbleAlphaPercent", 100).coerceIn(50, 100))
            .put("freeMove", prefs().getBoolean("bubbleFreeMove", false))
            .put("hideFullscreen", prefs().getBoolean("bubbleHideFullscreenEnabled", false))
            .put("hintsEnabled", prefs().getBoolean("bubbleHintsEnabled", true))
            .put("accessibility", AccessibilityChecks.isEnabled(this@FloatingBubbleService))
            .put("status", if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) "فقاعات النظام تتطلب Android 11 أو أحدث؛ الفقاعة المخصصة تعمل." else "يمكنك التبديل بين الفقاعة المخصصة وفقاعات Android الرسمية.")
            .toString()
        @JavascriptInterface fun getBubbleIconSelectionsJson(): String {
            if (!prefs().getBoolean("bubbleIconSemanticMigrationV2", false)) {
                try {
                    val icons = org.json.JSONObject(prefs().getString("bubbleIconSelectionsJson", "{}") ?: "{}")
                    icons.remove("p1-7"); icons.remove("p1-8"); icons.remove("p1-12")
                    prefs().edit().putString("bubbleIconSelectionsJson", icons.toString()).putBoolean("bubbleIconSemanticMigrationV2", true).apply()
                } catch (_: Exception) { prefs().edit().putBoolean("bubbleIconSemanticMigrationV2", true).apply() }
            }
            return prefs().getString("bubbleIconSelectionsJson", "{}") ?: "{}"
        }
        @JavascriptInterface fun setBubbleIconSelectionsJson(json: String): String {
            if (json.length > 12000) return "too-large"
            return try {
                val parsed = org.json.JSONObject(json)
                val keys = parsed.keys()
                while (keys.hasNext()) {
                    val key = keys.next()
                    if (!key.matches(Regex("p[12]-[0-9]{1,2}"))) return "invalid-key"
                    val max = if (key.startsWith("p1-")) 12 else 24
                    val index = key.substringAfter('-').toIntOrNull() ?: return "invalid-key"
                    if (index !in 1..max || parsed.optInt(key, 0) !in 1..5) return "invalid-choice"
                }
                prefs().edit().putString("bubbleIconSelectionsJson", parsed.toString()).apply()
                handler.post { refreshSavedBubbleIcons(); scheduleBubbleIconCacheWarmup() }
                "saved"
            } catch (_: Exception) { "invalid-json" }
        }
        @JavascriptInterface fun setBubbleIconArtStyle(style: Int) {
            prefs().edit().putInt("bubbleIconArtStyle", style.coerceIn(0, 2)).apply()
            handler.post { refreshSavedBubbleIcons(); prewarmBubbleIconCache() }
        }
        @JavascriptInterface fun setBubbleSideIconStyle(style: Int) {
            val selected = style.coerceIn(0, 16)
            val editor = prefs().edit().putInt("bubbleSideIconStyle", selected)
            if (selected in 6..8) editor.putInt("bubbleIconArtStyle", selected - 6)
            editor.apply()
            handler.post { refreshSavedBubbleIcons(); prewarmBubbleIconCache() }
        }
        @JavascriptInterface fun setBubbleIconColor(color: String) {
            val clean = color.trim()
            if (clean.matches(Regex("#[0-9a-fA-F]{6}"))) {
                prefs().edit().putString("bubbleIconColor", clean.uppercase(java.util.Locale.ROOT)).apply()
                handler.post { refreshSavedBubbleIcons(); scheduleBubbleIconCacheWarmup() }
            }
        }
        @JavascriptInterface fun setMainBubbleColor(color: String) {
            val clean = color.trim()
            if (clean.matches(Regex("#[0-9a-fA-F]{6}"))) {
                prefs().edit().putString("mainBubbleColor", clean.uppercase(java.util.Locale.ROOT)).apply()
                handler.post { refreshBubbleIndicator() }
            }
        }
        @JavascriptInterface fun setBubbleAppearance(scalePercent: Int, alphaPercent: Int, freeMove: Boolean) {
            prefs().edit().putInt("bubbleScalePercent", scalePercent.coerceIn(80, 140))
                .putInt("bubbleAlphaPercent", alphaPercent.coerceIn(50, 100))
                .putBoolean("bubbleFreeMove", freeMove).apply()
            handler.post { refreshBubbleAppearance() }
        }
        @JavascriptInterface fun setBubbleHintsEnabled(enabled: Boolean) {
            prefs().edit().putBoolean("bubbleHintsEnabled", enabled).apply()
        }
        @JavascriptInterface fun setHideFullscreen(enabled: Boolean): String {
            prefs().edit().putBoolean("bubbleHideFullscreenEnabled", enabled).apply()
            handler.post { if (!enabled) setBubbleHiddenByFullscreen(false) }
            return if (enabled && !AccessibilityChecks.isEnabled(this@FloatingBubbleService)) "needs-access" else "ok"
        }
        @JavascriptInterface fun openFullscreenAccessibilitySettings() {
            handler.post { try { startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) } catch (_: Exception) { launchMainApp() } }
        }
        @JavascriptInterface fun setBubbleMode(mode: String): String {
            val selected = if (mode == "system") "system" else "custom"
            if (selected == "system") {
                if (!SystemBubble.supported()) return "unsupported"
                if (!SystemBubble.post(this@FloatingBubbleService)) {
                    handler.post { SystemBubble.openSettings(this@FloatingBubbleService) }
                    return "needs-settings"
                }
                prefs().edit().putString("bubbleMode", "system").putBoolean("overlayEnabled", true).apply()
                handler.post { hideAssistantOverlay(); stopSelf() }
            } else {
                prefs().edit().putString("bubbleMode", "custom").apply()
                SystemBubble.cancel(this@FloatingBubbleService)
                handler.post { if (prefs().getBoolean("overlayEnabled", false) && bubble == null) showBubble() }
            }
            return "ok"
        }
        @JavascriptInterface fun openSystemBubbleSettings() {
            handler.post { try { SystemBubble.openSettings(this@FloatingBubbleService) } catch (_: Exception) { launchMainApp() } }
        }
        @JavascriptInterface fun setBubbleBehavior(singleTap: String, doubleTap: String, longPress: String, radius: Int, rotate: Boolean) { handler.post { saveBubbleBehavior(singleTap,doubleTap,longPress,radius,rotate) } }
        @JavascriptInterface fun setAssistantEndpoint(url: String) {
            val clean = AssistantRules.sanitizeEndpoint(url)
            if (clean.isEmpty() || AssistantRules.isAllowedEndpoint(clean)) prefs().edit().putString("assistantEndpoint", clean.take(300)).apply()
        }
        @JavascriptInterface fun setHideBubbleInFullscreen(enabled: Boolean) {
            prefs().edit().putBoolean("bubbleHideGamesEnabled", enabled).apply()
            handler.post { if (!enabled) setBubbleHiddenByFullscreen(false) }
        }
        @JavascriptInterface fun setBubbleSwipeAction(action: String) {
            prefs().edit().putString("bubbleSwipeAction", if (action in listOf("menu", "dashboard", "none")) action else "menu").apply()
        }
        @JavascriptInterface fun setDrivingMode(enabled: Boolean) { prefs().edit().putBoolean("drivingMode",enabled).apply() }
        @JavascriptInterface fun requestDndAccess() { handler.post { try { startActivity(Intent(Settings.ACTION_NOTIFICATION_POLICY_ACCESS_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) } catch (_: Exception) { launchMainApp() } } }
        @JavascriptInterface fun setDndMode(enabled: Boolean): String = setOverlayDndMode(enabled)
        @JavascriptInterface fun requestNotificationPermission() { launchMainAppWithAction("requestNotifications") }
        @JavascriptInterface fun openBatterySettings() { handler.post { try { startActivity(Intent(android.provider.Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) } catch (_: Exception) { launchMainApp() } } }
        @JavascriptInterface fun openAppSettings() { handler.post { try { startActivity(Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS, android.net.Uri.parse("package:$packageName")).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) } catch (_: Exception) { launchMainApp() } } }
        @JavascriptInterface fun requestUsagePermission() { handler.post { try { startActivity(Intent(android.provider.Settings.ACTION_USAGE_ACCESS_SETTINGS).apply { data = android.net.Uri.parse("package:$packageName"); addFlags(Intent.FLAG_ACTIVITY_NEW_TASK) }) } catch (_: Exception) { launchMainApp() } } }
        @JavascriptInterface fun configureEyeBreak(enabled: Boolean, minutes: Int, seconds: Int) {
            prefs().edit().putBoolean("eyeBreakServiceEnabled", enabled).putInt("eyeBreakMinutes", minutes.coerceIn(1,180)).putInt("eyeBreakSeconds", seconds.coerceIn(5,120)).apply()
            handler.post {
                if (!enabled) stopService(Intent(this@FloatingBubbleService, EyeBreakService::class.java))
                else if (Build.VERSION.SDK_INT < 23 || Settings.canDrawOverlays(this@FloatingBubbleService)) {
                    val i = Intent(this@FloatingBubbleService, EyeBreakService::class.java).putExtra("minutes", minutes).putExtra("seconds", seconds)
                    try { if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) startForegroundService(i) else startService(i) } catch (_: Exception) { launchMainApp() }
                } else launchMainApp()
            }
        }
        @JavascriptInterface fun enableEyeFilter() {
            prefs().edit().putBoolean("eyeFilterEnabled", true).apply()
            handler.post {
                if (Build.VERSION.SDK_INT < 23 || Settings.canDrawOverlays(this@FloatingBubbleService)) {
                    try { val i = Intent(this@FloatingBubbleService, EyeFilterService::class.java); if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) startForegroundService(i) else startService(i) } catch (_: Exception) { launchMainApp() }
                } else launchMainApp()
            }
        }
        @JavascriptInterface fun disableEyeFilter() { prefs().edit().putBoolean("eyeFilterEnabled", false).apply(); handler.post { stopService(Intent(this@FloatingBubbleService, EyeFilterService::class.java)) } }
        @JavascriptInterface fun scheduleTaskReminder(id: String, title: String, atMillis: Long) { if (id.isNotBlank()) ReminderStore.schedule(this@FloatingBubbleService, id.take(120), title.take(180), atMillis) }
        @JavascriptInterface fun cancelTaskReminder(id: String) { if (id.isNotBlank()) ReminderStore.cancel(this@FloatingBubbleService, id.take(120)) }
        @JavascriptInterface fun scheduleDailyReminder(id: String, title: String, hour: Int, minute: Int) { if (id.isNotBlank()) ReminderStore.scheduleDaily(this@FloatingBubbleService, id.take(120), title.take(180), hour, minute) }
        @JavascriptInterface fun assistantAnswered() {
            handler.post { handler.removeCallbacks(reshowBubble); hideBubble() }
        }
        @JavascriptInterface fun showBubbleForEvent(question: String) { handler.post { showFollowupOverlay(question.take(260)) } }
        @JavascriptInterface fun isSpeechAvailable(): Boolean = android.speech.SpeechRecognizer.isRecognitionAvailable(this@FloatingBubbleService)
        @JavascriptInterface fun startAssistantListening() { handler.post { startAssistantListening() } }
        @JavascriptInterface fun stopAssistantListening() { handler.post { stopAssistantListening() } }
        @JavascriptInterface fun startListening() { launchMainAppWithAction("startListening") }
        @JavascriptInterface fun stopListening() { launchMainAppWithAction("stopListening") }
        @JavascriptInterface fun requestRuntimePermissions() { launchMainAppWithAction("requestRuntimePermissions") }
        @JavascriptInterface fun enableOverlay() { prefs().edit().putBoolean("overlayEnabled", true).apply(); handler.post { showBubble() } }
        @JavascriptInterface fun disableOverlay() { prefs().edit().putBoolean("overlayEnabled", false).apply(); stopSelf() }
        @JavascriptInterface fun saveBackup(filename: String, json: String) {
            if (json.length > 5_000_000) return
            prefs().edit().putString("overlay_backup_pending", json).putString("overlay_backup_name", filename.take(80)).apply()
            launchMainAppWithAction("saveBackup")
        }
    }

    private fun overlaySpeechStatus(message: String) {
        runOverlayJs("window.__alislahOverlaySpeechStatus && window.__alislahOverlaySpeechStatus(" + org.json.JSONObject.quote(message.take(220)) + ");")
    }

    private fun overlaySpeechPartial(text: String) {
        runOverlayJs("window.__alislahOverlaySpeechPartial && window.__alislahOverlaySpeechPartial(" + org.json.JSONObject.quote(text.take(1200)) + ");")
    }

    private fun startAssistantListening() {
        if (assistantWebView == null && activeMiniAssistantWebView == null) return
        val ready = if (activeMiniAssistantWebView != null) activeMiniAssistantReady else overlayPageReady
        if (!ready) {
            handler.postDelayed({ if ((assistantWebView != null || activeMiniAssistantWebView != null) && !assistantListening) startAssistantListening() },250L)
            return
        }
        if (assistantListening) {
            overlaySpeechStatus("🎙️ أستمع إليك الآن…")
            return
        }
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            overlaySpeechStatus("اسمح لـ NOOR باستخدام الميكروفون لبدء المحادثة الصوتية.")
            launchMainAppWithAction("requestOverlayAssistantMic")
            return
        }
        if (!SpeechRecognizer.isRecognitionAvailable(this)) {
            overlaySpeechStatus("خدمة تحويل الكلام إلى نص غير متوفرة على هذا الجهاز. تحقق من خدمة التعرف الصوتي المثبتة.")
            return
        }
        try {
            stopAssistantRecognizer()
            val recognizer = SpeechRecognizer.createSpeechRecognizer(this)
            assistantRecognizer = recognizer
            assistantListening = true
            setBubbleState("listening")
            overlaySpeechStatus("🎙️ أستمع إليك… تحدث الآن")
            recognizer.setRecognitionListener(object : RecognitionListener {
                override fun onReadyForSpeech(params: Bundle?) {
                    handler.removeCallbacks(assistantNoSpeechTimeout)
                    handler.postDelayed(assistantNoSpeechTimeout, 3000L)
                    overlaySpeechStatus("🎙️ أنا أستمع إليك…")
                }
                override fun onBeginningOfSpeech() { handler.removeCallbacks(assistantNoSpeechTimeout); overlaySpeechStatus("🎙️ أستمع إلى حديثك…") }
                override fun onRmsChanged(rmsdB: Float) { }
                override fun onBufferReceived(buffer: ByteArray?) { }
                override fun onEndOfSpeech() { overlaySpeechStatus("جارٍ فهم كلامك…") }
                override fun onPartialResults(partialResults: Bundle?) {
                    val partial = partialResults?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)?.firstOrNull().orEmpty()
                    if (partial.isNotBlank()) { handler.removeCallbacks(assistantNoSpeechTimeout); overlaySpeechPartial(partial) }
                }
                override fun onEvent(eventType: Int, params: Bundle?) { }
                override fun onError(error: Int) {
                    handler.removeCallbacks(assistantNoSpeechTimeout)
                    assistantListening = false
                    setBubbleState("idle")
                    val message = when (error) {
                        SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS -> "إذن الميكروفون غير متاح. اسمح به من إعدادات التطبيق."
                        SpeechRecognizer.ERROR_NETWORK, SpeechRecognizer.ERROR_NETWORK_TIMEOUT -> "تعذر الاتصال بخدمة التعرف على الكلام. تحقق من الإنترنت أو خدمة الصوت المثبتة."
                        SpeechRecognizer.ERROR_NO_MATCH, SpeechRecognizer.ERROR_SPEECH_TIMEOUT -> "لم ألتقط كلامًا واضحًا. اضغط على فقاعة المساعد الجانبية وحاول مجددًا."
                        SpeechRecognizer.ERROR_RECOGNIZER_BUSY -> "خدمة التعرف الصوتي مشغولة. حاول بعد لحظة."
                        SpeechRecognizer.ERROR_CLIENT -> "حدث خطأ من جهة جلسة التعرف الصوتي (الرمز 5). أعد المحاولة، وإذا تكرر فتحقق من خدمة التعرف الصوتي الافتراضية في الهاتف."
                        SpeechRecognizer.ERROR_LANGUAGE_NOT_SUPPORTED -> "خدمة التعرف الصوتي لا تدعم العربية الجزائرية على هذا الجهاز. جرّب تحديث خدمة التعرف أو اختيار العربية المتاحة."
                        SpeechRecognizer.ERROR_LANGUAGE_UNAVAILABLE -> "حزمة اللغة العربية غير متاحة حاليًا في خدمة التعرف الصوتي. تحقق من الإنترنت أو نزّل اللغة إن كان ذلك متاحًا."
                        else -> "توقف الاستماع (رمز $error). اضغط الميكروفون لإعادة المحاولة."
                    }
                    overlaySpeechStatus(if (error == SpeechRecognizer.ERROR_SPEECH_TIMEOUT) "انتهى الاستماع بعد 3 ثوانٍ من الصمت." else message)
                    stopAssistantRecognizer()
                }
                override fun onResults(results: Bundle?) {
                    handler.removeCallbacks(assistantNoSpeechTimeout)
                    assistantListening = false
                    setBubbleState("thinking")
                    val transcript = results?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)?.firstOrNull().orEmpty().trim()
                    if (transcript.isNotBlank() && executeOfflineVoiceCommand(transcript)) {
                        overlaySpeechStatus("تم تنفيذ الأمر محليًا دون اتصال بالإنترنت.")
                        setBubbleState("idle")
                    } else if (transcript.isNotBlank()) {
                        overlaySpeechStatus("فهمت كلامك؛ أجهز الرد…")
                        runOverlayJs("window.__alislahOverlaySpeechResult && window.__alislahOverlaySpeechResult(" + org.json.JSONObject.quote(transcript.take(1200)) + ");")
                    } else overlaySpeechStatus("لم أتعرف على كلامك. اضغط الميكروفون وحاول مجددًا.")
                    stopAssistantRecognizer()
                }
            })
            val request = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
                putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, true)
                putExtra(RecognizerIntent.EXTRA_LANGUAGE, "ar-DZ")
                putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, "ar-DZ")
                putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
                putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1)
                putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_MINIMUM_LENGTH_MILLIS, 1000L)
                putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS, 3000L)
                putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, 3000L)
            }
            recognizer.startListening(request)
            handler.removeCallbacks(assistantNoSpeechTimeout)
            handler.postDelayed(assistantNoSpeechTimeout, 3000L)
        } catch (_: Exception) {
            assistantListening = false
            setBubbleState("idle")
            stopAssistantRecognizer()
            overlaySpeechStatus("تعذر تشغيل الميكروفون. تحقق من الإذن وخدمة التعرف الصوتي.")
        }
    }

    private fun stopAssistantListening() {
        handler.removeCallbacks(assistantNoSpeechTimeout)
        if (!assistantListening) {
            stopAssistantRecognizer()
            return
        }
        assistantListening = false
        setBubbleState("idle")
        try { assistantRecognizer?.stopListening() } catch (_: Exception) { }
        overlaySpeechStatus("توقف الاستماع. جارٍ إكمال تحويل الكلام…")
    }

    private fun stopAssistantRecognizer() {
        handler.removeCallbacks(assistantNoSpeechTimeout)
        try { assistantRecognizer?.cancel() } catch (_: Exception) { }
        try { assistantRecognizer?.destroy() } catch (_: Exception) { }
        assistantRecognizer = null
    }

    private fun launchMainAppWithAction(action: String) {
        handler.post {
            val intent = Intent(this, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP)
                .putExtra("overlayBridgeAction", action)
            try { startActivity(intent) } catch (_: Exception) { }
        }
    }

    private fun launchMainAppToTab(tab: String) {
        val intent = Intent(this, MainActivity::class.java).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP)
            putExtra("openTab", tab)
        }
        try { startActivity(intent) } catch (_: Exception) { launchMainApp() }
    }

    private fun launchMainApp() {
        val intent = Intent(this, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
        try { startActivity(intent) } catch (_: Exception) { }
    }

    private fun readOverlayUsageJson(): String {
        val appOps = getSystemService(Context.APP_OPS_SERVICE) as android.app.AppOpsManager
        val allowed = appOps.checkOpNoThrow(android.app.AppOpsManager.OPSTR_GET_USAGE_STATS, android.os.Process.myUid(), packageName) == android.app.AppOpsManager.MODE_ALLOWED
        val result = org.json.JSONObject().put("permission", allowed)
        val apps = org.json.JSONArray()
        if (allowed) {
            try {
                val manager = getSystemService(Context.USAGE_STATS_SERVICE) as android.app.usage.UsageStatsManager
                val calendar = java.util.Calendar.getInstance().apply { set(java.util.Calendar.HOUR_OF_DAY,0); set(java.util.Calendar.MINUTE,0); set(java.util.Calendar.SECOND,0); set(java.util.Calendar.MILLISECOND,0) }
                val stats: List<android.app.usage.UsageStats> = manager.queryAndAggregateUsageStats(calendar.timeInMillis, System.currentTimeMillis())?.values?.toList() ?: emptyList()
                val grouped = stats.filter { it.totalTimeInForeground > 0 && it.packageName != packageName }
                    .groupBy { it.packageName }.map { (pkg, rows) -> pkg to rows.sumOf { it.totalTimeInForeground } }
                    .sortedByDescending { it.second }.take(20)
                for ((pkg, millis) in grouped) {
                    val label = try { packageManager.getApplicationLabel(packageManager.getApplicationInfo(pkg,0)).toString() } catch (_: Exception) { pkg }
                    apps.put(org.json.JSONObject().put("packageName",pkg).put("name",label).put("minutes",(millis/60000.0).toInt()))
                }
            } catch (_: Exception) { }
        }
        return result.put("apps",apps).put("foreground",org.json.JSONObject().put("name","غير متاح").put("packageName","").put("approximate",true)).put("collectedAt",System.currentTimeMillis()).toString()
    }

    private fun executeOfflineVoiceCommand(raw: String): Boolean {
        val command = OfflineCommandRouter.parse(raw) ?: return false
        when (command.type) {
            OfflineCommandRouter.Type.OPEN_TAB -> {
                val i = Intent(this, MainActivity::class.java).apply {
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP)
                    putExtra("openTab", command.value)
                }
                try { startActivity(i) } catch (_: Exception) { return false }
            }
            OfflineCommandRouter.Type.READ_ZAD -> {
                showAssistantOverlay("content")
                handler.postDelayed({ runOverlayJs("document.getElementById('contentRead')?.click();") }, 900L)
            }
            OfflineCommandRouter.Type.STOP_ADHAN -> stopAdhanFromBubble()
            OfflineCommandRouter.Type.STOP_ASSISTANT -> stopAssistantSpeech()
            OfflineCommandRouter.Type.MOVE_BUBBLE_LEFT -> moveBubbleToLeftEdge()
        }
        return true
    }

    private fun showFollowupOverlay(question: String = "ما أكثر شيء يشغل وقتك الآن؟") {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && !Settings.canDrawOverlays(this)) {
            launchMainApp(); return
        }
        if (!prefs().getBoolean("overlayEnabled", false)) { launchMainApp(); return }
        if (bubble == null) showBubble()
        if (bubble == null) { launchMainApp(); return }
        showPrayerReminder("سؤال متابعة", question.ifBlank { "ما أكثر شيء يشغل وقتك الآن؟" }, true)
    }

    /** Opens a compact task picker inside the existing floating web panel, then executes the chosen action locally. */
    private fun showTaskQuickAction(command: String) {
        val mode = if (command == "quickComplete") "complete" else "postpone"
        showAssistantOverlay("plan")
        fun present(attempt: Int) {
            val web = assistantWebView
            if (web == null || !overlayPageReady) {
                if (attempt < 20) handler.postDelayed({ present(attempt + 1) }, 250L)
                else overlaySpeechStatus("تعذر تحميل قائمة المهام. افتحي نافذة المهام ثم أعيدي المحاولة.")
                return
            }
            web.evaluateJavascript("window.__alislahShowQuickTaskAction && window.__alislahShowQuickTaskAction(" + org.json.JSONObject.quote(mode) + ")", null)
        }
        handler.postDelayed({ present(0) }, 450L)
    }

    private fun createOverlayTools(command: String, density: Float, title: TextView): LinearLayout {
            val tools = LinearLayout(this).apply {
                orientation = LinearLayout.HORIZONTAL
                gravity = Gravity.CENTER_VERTICAL
                setPadding((7*density).toInt(), (6*density).toInt(), (7*density).toInt(), (6*density).toInt())
                setBackgroundColor(Color.rgb(231, 242, 237))
            }
            fun addTool(label: String, js: String) {
                val button = TextView(this).apply {
                    text = label
                    textSize = 12f
                    gravity = Gravity.CENTER
                    setTextColor(Color.rgb(20, 91, 76))
                    setPadding((8*density).toInt(), (8*density).toInt(), (8*density).toInt(), (8*density).toInt())
                    background = android.graphics.drawable.GradientDrawable().apply {
                        setColor(Color.WHITE); cornerRadius = 11*density
                        setStroke((1*density).toInt(), Color.rgb(195, 219, 208))
                    }
                    setOnClickListener { runOverlayJs(js) }
                }
                tools.addView(button, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f).apply {
                    marginStart = (3*density).toInt(); marginEnd = (3*density).toInt()
                })
            }
            when (command) {
                "plan" -> {
                    title.text = "نور · المهام والخطة"
                    addTool("إضافة مهمة", "if(window.ALI&&typeof window.ALI.tab==='function')window.ALI.tab('tasks');document.getElementById('taskText')?.focus()")
                    addTool("عرض المهام", "if(window.ALI&&typeof window.ALI.tab==='function')window.ALI.tab('tasks')")
                }
                "miniDashboard" -> {
                    title.text = "نور · لوحة اليوم"
                    addTool("الصلاة", "if(window.ALI&&typeof window.ALI.tab==='function')window.ALI.tab('prayer')")
                    addTool("الأذكار", "if(window.ALI&&typeof window.ALI.tab==='function')window.ALI.tab('adhkar')")
                    addTool("القرآن", "if(window.ALI&&typeof window.ALI.tab==='function')window.ALI.tab('worship')")
                }
                "family" -> {
                    title.text = "نور · الأسرة"
                    addTool("فتح الأسرة", "if(window.ALI&&typeof window.ALI.tab==='function')window.ALI.tab('family')")
                }
                "habits" -> {
                    title.text = "نور · العادات"
                    addTool("عرض العادات", "if(window.ALI&&typeof window.ALI.tab==='function')window.ALI.tab('habits')")
                }
                "behavior" -> {
                    title.text = "نور · تحليل السلوك"
                    addTool("عرض التحليل", "if(window.ALI&&typeof window.ALI.tab==='function')window.ALI.tab('behavior')")
                }
                "testcenter" -> {
                    title.text = "نور · مركز الاختبارات"
                    addTool("فتح المركز", "if(window.ALI&&typeof window.ALI.tab==='function')window.ALI.tab('testcenter')")
                }
                "prayer" -> {
                    title.text = "نور · الصلاة والأذان"
                    addTool("مواقيت الصلاة", "if(window.ALI&&typeof window.ALI.tab==='function')window.ALI.tab('prayer')")
                    addTool("اختبار الأذان", "document.getElementById('prayerAdhanTest')?.click()")
                    addTool("إعدادات الصلاة", "var d=document.getElementById('prayerLocPanel');if(d){d.open=true;d.scrollIntoView({block:'center',behavior:'smooth'})}")
                }
                "adhkar" -> {
                    title.text = "نور · الأذكار"
                    addTool("أذكار الصباح", "if(window.ALI&&typeof window.ALI.tab==='function')window.ALI.tab('adhkar');document.querySelector('#adhTabs button[data-k=morning]')?.click()")
                    addTool("أذكار المساء", "if(window.ALI&&typeof window.ALI.tab==='function')window.ALI.tab('adhkar');document.querySelector('#adhTabs button[data-k=evening]')?.click()")
                    addTool("أذكار النوم", "if(window.ALI&&typeof window.ALI.tab==='function')window.ALI.tab('adhkar');document.querySelector('#adhTabs button[data-k=sleep]')?.click()")
                }
                "quran" -> {
                    title.text = "نور · المصحف الشريف"
                    addTool("فتح المصحف", "if(window.ALI&&typeof window.ALI.tab==='function')window.ALI.tab('quran')")
                    addTool("اختيار حفص وورش", "if(window.ALI&&typeof window.ALI.tab==='function')window.ALI.tab('quran');document.getElementById('quranEdition')?.focus()")
                }
                "worship" -> {
                    title.text = "نور · الورد والختمة"
                    addTool("فتح الورد والختمة", "if(window.ALI&&typeof window.ALI.tab==='function')window.ALI.tab('worship')")
                    addTool("متابعة الورد", "document.getElementById('worship')?.scrollIntoView({block:'start'})")
                }
                "calendar" -> {
                    title.text = "نور · التقويم الهجري"
                    addTool("فتح التقويم", "if(window.ALI&&typeof window.ALI.tab==='function')window.ALI.tab('calendar')")
                    addTool("المناسبات", "document.getElementById('calendar')?.scrollIntoView({block:'start'})")
                }
                "qibla" -> {
                    title.text = "نور · اتجاه القبلة"
                    addTool("فتح البوصلة", "if(window.ALI&&typeof window.ALI.tab==='function')window.ALI.tab('qibla')")
                    addTool("معايرة الاتجاه", "document.getElementById('qstate')?.scrollIntoView({block:'center',behavior:'smooth'})")
                }
                "settings" -> {
                    title.text = "نور · الإعدادات"
                    addTool("حفظ الإعدادات", "document.getElementById('saveSettings')?.click()")
                    addTool("الصلاة", "if(window.ALI&&typeof window.ALI.tab==='function')window.ALI.tab('prayer')")
                }
                else -> {
                    title.text = "نور · المساعد الإسلامي"
                    addTool("سؤال جديد", "document.getElementById('chatText')?.focus()")
                    addTool("الصلاة", "if(window.ALI&&typeof window.ALI.tab==='function')window.ALI.tab('prayer')")
                    addTool("زادك اليوم", "if(window.ALI&&typeof window.ALI.tab==='function')window.ALI.tab('content')")
                }
            }
            return tools
    }

    private fun showAssistantOverlay(command: String = "ask") {
        hideQuickMenu()
        if (command == "ask" || command == "plan") setBubbleState("waiting")
        else setBubbleState("idle")
        lastSpokenReply = ""
        val target = overlayTargetFor(command)
        if (assistantPanel != null) {
            if (activeOverlayCommand != command) {
                activeOverlayCommand = command
                // Keep the same WebView alive: switching side bubbles changes the view in-place,
                // avoiding a destroyed/recreated window, white flash, and overlapping overlays.
                val root = assistantPanel as? LinearLayout
                (root?.getChildAt(0) as? LinearLayout)?.let { bar ->
                    (bar.getChildAt(0) as? TextView)?.text = overlayTitleFor(command)
                }
                // Rebuild the action ribbon so its buttons always match the selected bubble.
                root?.let { panel ->
                    if (panel.childCount > 1) panel.removeViewAt(1)
                    panel.addView(createOverlayTools(command, resources.displayMetrics.density,
                        (panel.getChildAt(0) as? LinearLayout)?.getChildAt(0) as? TextView ?: TextView(this)), 1)
                }
                val web = assistantWebView
                val targetJs = org.json.JSONObject.quote(target)
                val switchScript = "(function(){var t=$targetJs;window.__alislahOverlayTarget=t;if(window.ALI&&typeof window.ALI.tab==='function')window.ALI.tab(t);else document.querySelectorAll('.view').forEach(function(x){x.classList.toggle('active',x.id===t)});if(t==='bubbleCustomize')document.getElementById('bubbleCustomizationPanel')?.scrollIntoView({block:'start'});return true;})()"
                root?.visibility = View.INVISIBLE
                if (web != null && overlayPageReady) web.evaluateJavascript(switchScript) { root?.visibility = View.VISIBLE }
                else { runOverlayJs(switchScript); root?.visibility = View.VISIBLE }
                handler.removeCallbacks(pollReply)
                if (target == "assistant" && command != "question") handler.postDelayed(pollReply, 700L)
            } else {
                (assistantPanel as? LinearLayout)?.visibility = View.VISIBLE
            }
            if (command != "ask") { assistantListening = false; stopAssistantRecognizer() }
            if (command == "question" || command == "followup") { autoListenAfterSpeech = true; speak("ما أكثر شيء يشغل وقتك الآن؟") }
            selectOverlaySection(command)
            if (command == "ask") handler.postDelayed({ startAssistantListening() }, 300L)
            return
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && !Settings.canDrawOverlays(this)) {
            val launch = Intent(this, MainActivity::class.java).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
                putExtra("openAssistant", true)
            }
            startActivity(launch)
            return
        }
        val density = resources.displayMetrics.density
        val quranFullscreen = command == "quran"
        val realDisplayMetrics = android.util.DisplayMetrics()
        if (quranFullscreen) (getSystemService(WINDOW_SERVICE) as WindowManager).defaultDisplay.getRealMetrics(realDisplayMetrics)
        val screenWidth = if (quranFullscreen) realDisplayMetrics.widthPixels else resources.displayMetrics.widthPixels
        val screenHeight = if (quranFullscreen) realDisplayMetrics.heightPixels else resources.displayMetrics.heightPixels
        val panelWidth = if (quranFullscreen) screenWidth else (screenWidth - 82 * density).toInt().coerceAtLeast((245 * density).toInt())
        val panelHeight = if (quranFullscreen) screenHeight else (screenHeight * 0.72f).toInt().coerceAtMost((screenHeight - 28 * density).toInt()).coerceAtLeast((360 * density).toInt())
        val root = LinearLayout(this).apply {
            if (quranFullscreen) {
                val immersiveFlags = View.SYSTEM_UI_FLAG_FULLSCREEN or View.SYSTEM_UI_FLAG_HIDE_NAVIGATION or
                    View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY or View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN or
                    View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION or View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                systemUiVisibility = immersiveFlags
                setOnSystemUiVisibilityChangeListener { visibility ->
                    if ((visibility and View.SYSTEM_UI_FLAG_FULLSCREEN) == 0) {
                        postDelayed({
                            if (assistantPanel === this && activeOverlayCommand == "quran") {
                                systemUiVisibility = immersiveFlags
                            }
                        }, 260L)
                    }
                }
            }
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(Color.WHITE)
            elevation = if (quranFullscreen) 0f else 18 * density
            background = android.graphics.drawable.GradientDrawable().apply {
                setColor(Color.WHITE)
                cornerRadius = if (quranFullscreen) 0f else 18 * density
                setStroke(if (quranFullscreen) 0 else (1 * density).toInt(), Color.rgb(220, 231, 226))
            }
            clipToOutline = true
            // Android delivers ACTION_OUTSIDE because the window watches outside touches.
            setOnTouchListener { _, event ->
                if (event.actionMasked == MotionEvent.ACTION_OUTSIDE && !assistantPanelPinned) {
                    hideAssistantOverlay()
                    true
                } else event.actionMasked == MotionEvent.ACTION_OUTSIDE
            }
        }
        val bar = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding((12*density).toInt(), (5*density).toInt(), (8*density).toInt(), (5*density).toInt())
            setBackgroundColor(Color.rgb(23, 107, 91))
        }
        val title = TextView(this).apply {
            text = overlayTitleFor(command)
            textSize = 15f
            setTextColor(Color.WHITE)
            typeface = Typeface.DEFAULT_BOLD
            gravity = Gravity.CENTER_VERTICAL
            layoutParams = LinearLayout.LayoutParams(0, (44*density).toInt(), 1f)
        }
        val microphone = TextView(this).apply {
            text = "🎙"
            textSize = 20f
            setTextColor(Color.WHITE)
            gravity = Gravity.CENTER
            contentDescription = "بدء الاستماع للمساعد"
            layoutParams = LinearLayout.LayoutParams((44*density).toInt(), (44*density).toInt())
            setOnClickListener { startAssistantListening() }
        }
        assistantPanelPinned = prefs().getBoolean("overlayPanelPinned", false)
        val pin = TextView(this).apply {
            text = if (assistantPanelPinned) "📌" else "📍"
            textSize = 18f
            setTextColor(Color.WHITE)
            gravity = Gravity.CENTER
            contentDescription = if (assistantPanelPinned) "إلغاء تثبيت النافذة" else "تثبيت النافذة"
            layoutParams = LinearLayout.LayoutParams((42*density).toInt(), (44*density).toInt())
            setOnClickListener {
                assistantPanelPinned = !assistantPanelPinned
                prefs().edit().putBoolean("overlayPanelPinned", assistantPanelPinned).apply()
                text = if (assistantPanelPinned) "📌" else "📍"
                contentDescription = if (assistantPanelPinned) "إلغاء تثبيت النافذة" else "تثبيت النافذة"
            }
        }
        val close = TextView(this).apply {
            text = "×"
            textSize = 30f
            setTextColor(Color.WHITE)
            gravity = Gravity.CENTER
            contentDescription = "إغلاق نافذة المساعد"
            layoutParams = LinearLayout.LayoutParams((44*density).toInt(), (44*density).toInt())
            setOnClickListener { hideAssistantOverlay() }
        }
        if (quranFullscreen) { microphone.visibility = View.GONE; pin.visibility = View.GONE }
        bar.addView(title); bar.addView(microphone); bar.addView(pin); bar.addView(close); root.addView(bar)
        if (quranFullscreen) bar.visibility = View.GONE
        // A distinct tool ribbon belongs to the selected side bubble; the circular bubble layout remains unchanged.
        if (quranFullscreen) root.addView(View(this), LinearLayout.LayoutParams(1, 0)) else root.addView(createOverlayTools(command, density, title))
        overlayPageReady = false
        pendingOverlayScripts.clear()
        val web = WebView(this).apply {
            if (quranFullscreen) systemUiVisibility = View.SYSTEM_UI_FLAG_FULLSCREEN or View.SYSTEM_UI_FLAG_HIDE_NAVIGATION or View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY or View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN or View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION or View.SYSTEM_UI_FLAG_LAYOUT_STABLE
            addJavascriptInterface(OverlayNativeBridge(), "AndroidUsage")
            addJavascriptInterface(object {
                @JavascriptInterface fun getAppDataJson(): String = prefs().getString("noor_app_data", "{}") ?: "{}"
                @JavascriptInterface fun getEyeBreakContentCache(): String = prefs().getString("eyeBreakContentCache", "{}") ?: "{}"
                @JavascriptInterface fun saveAppDataJson(json: String) { if (json.length <= 2_000_000) { prefs().edit().putString("noor_app_data", json).apply(); handler.post { refreshBubbleIndicator(); notifyFloatingPagesDataChanged() } } }
        @JavascriptInterface fun setBubbleState(state: String) { handler.post { this@FloatingBubbleService.setBubbleState(state) } }
                @JavascriptInterface fun saveEyeBreakContentCache(json: String) { if (json.length <= 1_000_000) prefs().edit().putString("eyeBreakContentCache", json).apply() }
            }, "NOORStore")
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.safeBrowsingEnabled = true
            settings.mixedContentMode = android.webkit.WebSettings.MIXED_CONTENT_NEVER_ALLOW
            settings.mediaPlaybackRequiresUserGesture = false
            settings.allowFileAccess = false
            settings.allowContentAccess = false
            webChromeClient = object : WebChromeClient() {
                override fun onPermissionRequest(request: PermissionRequest) {
                    val hasAudio = checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED
                    if (hasAudio && request.resources.contains(PermissionRequest.RESOURCE_AUDIO_CAPTURE)) request.grant(arrayOf(PermissionRequest.RESOURCE_AUDIO_CAPTURE)) else request.deny()
                }
            }
            webViewClient = object : WebViewClient() {
                override fun onPageFinished(view: WebView?, url: String?) {
                    super.onPageFinished(view, url)
                    val script = """(function(){
                      // Resolve the selected page before the overlay becomes visible.
                      const target = ${org.json.JSONObject.quote("$target")};
                      window.__alislahOverlayTarget=target;
                      document.querySelector('header.top')?.style.setProperty('display','none','important');
                      document.querySelector('.hero')?.style.setProperty('display','none','important');
                      document.querySelector('.stats')?.style.setProperty('display','none','important');
                      document.querySelector('.tabs')?.style.setProperty('display','none','important');
                      if(window.ALI&&typeof window.ALI.tab==='function')window.ALI.tab(target);
                      else document.querySelectorAll('.view').forEach(x=>x.classList.toggle('active',x.id===target));
                      document.querySelectorAll('#alislahFloat,#alislahCheckin,.footer,#nativeOverlayControls').forEach(x=>x.style.display='none');
                      const app=document.querySelector('.app'); if(app){app.style.cssText='padding:0;margin:0;max-width:none;width:100%;';}
                      const chat=document.querySelector('#assistant .chat'); if(chat){chat.style.cssText='min-height:0;height:auto;padding:5px;margin:0;';}
                      const msgs=document.getElementById('messages'); if(msgs){msgs.style.cssText='min-height:45px;max-height:105px;overflow-y:auto;padding:5px;margin:0;';}
                      const form=document.getElementById('chatForm'); if(form){form.style.cssText='display:flex;gap:5px;margin:5px 0 0;';}
                      const input=document.getElementById('chatText'); if(input){input.placeholder='اكتبي سؤالك هنا…';input.style.minHeight='38px';}
                      const consent=document.getElementById('chatConsentWrap'); if(consent) consent.style.display='none';
                      const panel=document.getElementById(target); if(panel){panel.style.setProperty('margin','0','important');panel.style.setProperty('padding','8px','important');panel.style.setProperty('overflow-y','auto','important');}
                      document.body.style.cssText='margin:0;padding:0;background:#f3f7f5;overflow-y:auto;overflow-x:hidden;';
                      document.documentElement.style.cssText='height:100%;overflow:auto;';
                      if(target==='quran'){
                        const q=document.getElementById('quran');if(q)q.style.cssText='display:block!important;height:100dvh;min-height:100dvh;width:100%;margin:0;padding:0;overflow:hidden;';
                        const qr=document.getElementById('quranReader');if(qr)qr.style.cssText='height:100dvh;min-height:100dvh;width:100%;overflow:hidden;';
                        const a=document.querySelector('.app');if(a)a.style.cssText='height:100dvh;min-height:100dvh;width:100%;padding:0;margin:0;max-width:none;overflow:hidden;';
                        const panel=document.getElementById('quran');if(panel)panel.style.setProperty('overflow','hidden','important');
                        document.body.style.cssText='height:100dvh;width:100%;margin:0;padding:0;overflow:hidden;background:#f3f7f5;';
                        document.documentElement.style.cssText='height:100%;width:100%;overflow:hidden;';
                      }
                    })();"""
                    val loadedView = view ?: return
                    loadedView.evaluateJavascript(script) {
                        // Reveal only after the selected destination has been applied.
                        overlayPageReady = true
                        root.visibility = View.VISIBLE
                        loadedView.evaluateJavascript("(function(){var x=document.querySelector('#messages .bubble.assistant:last-child');return x?(x.innerText||x.textContent||''):''})()") { rawReply ->
                            lastSpokenReply = try { org.json.JSONTokener(rawReply ?: "").nextValue() as? String ?: "" } catch (_: Exception) { "" }
                        }
                        while (pendingOverlayScripts.isNotEmpty()) {
                            val next = pendingOverlayScripts.removeFirst()
                            loadedView.evaluateJavascript(next, null)
                        }
                    }
                }
            }
        }
        assistantWebView = web
        root.addView(web, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f))
        val resizeHandle = TextView(this).apply {
            text = "⋰  تغيير الحجم"
            textSize = 11f
            gravity = Gravity.CENTER
            setTextColor(Color.rgb(65, 105, 91))
            setBackgroundColor(Color.rgb(235, 244, 239))
            contentDescription = "اسحب لتغيير حجم النافذة"
            setPadding(0, (3*density).toInt(), 0, (3*density).toInt())
        }
        if (!quranFullscreen) root.addView(resizeHandle, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, (28*density).toInt()))
        val type = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY else @Suppress("DEPRECATION") WindowManager.LayoutParams.TYPE_PHONE
        val anchor = params
        // Never let the minimum overlay size exceed the actual usable display area.
        // This matters on compact phones and in landscape, where a fixed 300dp height
        // can be taller than the whole available screen.
        val maxPanelWidth = (screenWidth - 16*density).toInt().coerceAtLeast(1)
        val maxPanelHeight = (screenHeight - 24*density).toInt().coerceAtLeast(1)
        val minPanelWidth = (250*density).toInt().coerceAtLeast(1).coerceAtMost(maxPanelWidth)
        val minPanelHeight = (300*density).toInt().coerceAtLeast(1).coerceAtMost(maxPanelHeight)
        val savedWidth = if (quranFullscreen) screenWidth else prefs().getInt("overlayPanelWidth", panelWidth).coerceIn(minPanelWidth, maxPanelWidth)
        val savedHeight = if (quranFullscreen) screenHeight else prefs().getInt("overlayPanelHeight", panelHeight).coerceIn(minPanelHeight, maxPanelHeight)
        val savedXRatio = prefs().getFloat("overlayPanelXRatio", -1f)
        val savedYRatio = prefs().getFloat("overlayPanelYRatio", -1f)
        val fullscreenNoLimitsFlag = if (quranFullscreen) WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS else 0
        val fullscreenWindowFlags = fullscreenNoLimitsFlag or (if (quranFullscreen) WindowManager.LayoutParams.FLAG_FULLSCREEN else 0)
        val lp = WindowManager.LayoutParams(savedWidth, savedHeight, type, WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL or WindowManager.LayoutParams.FLAG_WATCH_OUTSIDE_TOUCH or WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN or fullscreenWindowFlags, PixelFormat.TRANSLUCENT).apply {
            gravity = Gravity.TOP or Gravity.START
            if (quranFullscreen && Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
            x = if (quranFullscreen) 0 else if (savedXRatio in 0f..1f) (savedXRatio*screenWidth).toInt().coerceIn(0, (screenWidth-savedWidth).coerceAtLeast(0)) else (anchor?.x ?: 10).coerceIn(0, (screenWidth-savedWidth).coerceAtLeast(0))
            y = if (quranFullscreen) 0 else if (savedYRatio in 0f..1f) (savedYRatio*screenHeight).toInt().coerceIn(0, (screenHeight-savedHeight).coerceAtLeast(0)) else ((anchor?.y ?: (screenHeight/3)) + (70*density).toInt()).coerceIn(0, (screenHeight-savedHeight).coerceAtLeast(0))
            softInputMode = WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE
        }
        fun savePanelGeometry() {
            val w = resources.displayMetrics.widthPixels.coerceAtLeast(1)
            val h = resources.displayMetrics.heightPixels.coerceAtLeast(1)
            prefs().edit()
                .putInt("overlayPanelWidth", lp.width)
                .putInt("overlayPanelHeight", lp.height)
                .putFloat("overlayPanelXRatio", lp.x.toFloat()/w)
                .putFloat("overlayPanelYRatio", lp.y.toFloat()/h)
                .apply()
        }
        if (!quranFullscreen) title.setOnTouchListener { _, event ->
            when (event.actionMasked) {
                MotionEvent.ACTION_DOWN -> { startX = lp.x; startY = lp.y; touchX = event.rawX; touchY = event.rawY; true }
                MotionEvent.ACTION_MOVE -> {
                    if (!assistantPanelPinned) {
                        val maxX = (resources.displayMetrics.widthPixels-lp.width).coerceAtLeast(0)
                        val maxY = (resources.displayMetrics.heightPixels-lp.height).coerceAtLeast(0)
                        lp.x = (startX + event.rawX-touchX).toInt().coerceIn(0,maxX)
                        lp.y = (startY + event.rawY-touchY).toInt().coerceIn(0,maxY)
                        try { windowManager.updateViewLayout(root,lp) } catch (_: Exception) {}
                    }
                    true
                }
                MotionEvent.ACTION_UP -> { savePanelGeometry(); true }
                MotionEvent.ACTION_CANCEL -> true
                else -> false
            }
        }
        resizeHandle.setOnTouchListener { _, event ->
            when (event.actionMasked) {
                MotionEvent.ACTION_DOWN -> { startX=lp.width; startY=lp.height; touchX=event.rawX; touchY=event.rawY; true }
                MotionEvent.ACTION_MOVE -> {
                    val maxW=(resources.displayMetrics.widthPixels-16*density).toInt().coerceAtLeast(1)
                    val maxH=(resources.displayMetrics.heightPixels-24*density).toInt().coerceAtLeast(1)
                    lp.width=(startX+event.rawX-touchX).toInt().coerceIn(minPanelWidth,maxW)
                    lp.height=(startY+event.rawY-touchY).toInt().coerceIn(minPanelHeight,maxH)
                    lp.x=lp.x.coerceIn(0,(resources.displayMetrics.widthPixels-lp.width).coerceAtLeast(0))
                    lp.y=lp.y.coerceIn(0,(resources.displayMetrics.heightPixels-lp.height).coerceAtLeast(0))
                    try { windowManager.updateViewLayout(root,lp) } catch (_: Exception) {}
                    true
                }
                MotionEvent.ACTION_UP -> { savePanelGeometry(); true }
                MotionEvent.ACTION_CANCEL -> true
                else -> false
            }
        }
        // Keep the overlay hidden until its requested section is ready.
        root.visibility = View.INVISIBLE
        try {
            windowManager.addView(root, lp)
            assistantPanel = root
            savePanelGeometry()
            activeOverlayCommand = command
            web.loadUrl("file:///android_asset/index.html?noorOverlay=1")
            web.postVisualStateCallback(0L, object : WebView.VisualStateCallback() {
                override fun onComplete(requestId: Long) {
                    runOverlayJs("window.__alislahOverlayTarget='$target';if(window.ALI&&typeof window.ALI.tab==='function'){window.ALI.tab('$target')}else{document.querySelectorAll('.view').forEach(x=>x.classList.toggle('active',x.id==='$target'))}")
                    if (target == "assistant" && command != "question") { handler.removeCallbacks(pollReply); handler.postDelayed(pollReply, 700L) }
                    if (command == "question" || command == "followup") { autoListenAfterSpeech = true; speak("ما أكثر شيء يشغل وقتك الآن؟") }
                    selectOverlaySection(command)
                    if (command == "ask") handler.postDelayed({ startAssistantListening() }, 550L)
                }
            })
        } catch (_: Exception) {
            assistantPanel = null
            assistantWebView = null
            activeOverlayCommand = null
            val launch = Intent(this, MainActivity::class.java).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
                putExtra("openAssistant", true)
            }
            startActivity(launch)
        }
    }

    private fun overlayTitleFor(command: String): String = when (command) {
        "settings" -> "نور · الإعدادات"
        "bubbleCustomize" -> "نور · تخصيص الفقاعات"
        "prayer" -> "نور · الصلاة والأذان"
        "adhkar" -> "نور · الأذكار"
        "quran" -> "نور · المصحف الشريف"
        "worship" -> "نور · الورد والختمة"
        "calendar" -> "نور · التقويم الهجري"
        "qibla" -> "نور · اتجاه القبلة"
        "content" -> "نور · إسلاميات ومناسبات"
        "eye" -> "نور · راحة العين"
        "voice", "ask", "question", "followup" -> "نور · المساعد الإسلامي"
        "closeWindows" -> "نور · إغلاق النوافذ"
        else -> "نور · " + miniWindowTitle(command)
    }

    private fun overlayTargetFor(command: String): String = when (command) {
        "settings", "eye", "themes", "backup" -> "settings"
        "bubbleCustomize" -> "bubbleCustomize"
        "behavior" -> "behavior"
        "plan", "tasks" -> "tasks"
        "miniDashboard" -> "dashboard"
        "testcenter" -> "testcenter"
        "family" -> "family"
        "prayer" -> "prayer"
        "adhkar" -> "adhkar"
        "quran", "tafsir", "bookmark", "search", "favorite", "favorites", "notes" -> "quran"
        "worship", "wird", "khatma" -> "worship"
        "calendar" -> "calendar"
        "qibla" -> "qibla"
        "habits" -> "habits"
        "voice", "question", "followup", "ask", "assistant" -> "assistant"
        "content", "events" -> "content"
        "audio", "recitation", "downloads", "download" -> "worship"
        "analytics", "report" -> "report"
        "more", "about" -> "more"
        "closeWindows" -> "bubbleAction"
        else -> "more"
    }

    private fun selectOverlaySection(command: String) {
        val js = when(command) {
            "testcenter" -> "if(window.ALI&&typeof window.ALI.tab==='function')window.ALI.tab('testcenter');"
            "settings" -> "if(window.ALI&&typeof window.ALI.tab==='function')window.ALI.tab('settings');else document.querySelector('[data-tab=\"settings\"]')?.click();"
            "bubbleCustomize" -> "if(window.ALI&&typeof window.ALI.tab==='function')window.ALI.tab('bubbleCustomize');"
            "behavior" -> "if(window.ALI&&typeof window.ALI.tab==='function')window.ALI.tab('behavior');"
            "plan" -> "if(window.ALI&&typeof window.ALI.tab==='function')window.ALI.tab('tasks');"
            "miniDashboard" -> "if(window.ALI&&typeof window.ALI.tab==='function')window.ALI.tab('dashboard');"
            "family" -> "if(window.ALI&&typeof window.ALI.tab==='function')window.ALI.tab('family');"
            "prayer" -> "if(window.ALI&&typeof window.ALI.tab==='function')window.ALI.tab('prayer');"
            "adhkar" -> "if(window.ALI&&typeof window.ALI.tab==='function')window.ALI.tab('adhkar');"
            "quran" -> "if(window.ALI&&typeof window.ALI.tab==='function')window.ALI.tab('quran');"
            "worship" -> "if(window.ALI&&typeof window.ALI.tab==='function')window.ALI.tab('worship');"
            "calendar" -> "if(window.ALI&&typeof window.ALI.tab==='function')window.ALI.tab('calendar');"
            "qibla" -> "if(window.ALI&&typeof window.ALI.tab==='function')window.ALI.tab('qibla');"
            "habits" -> "if(window.ALI&&typeof window.ALI.tab==='function')window.ALI.tab('habits');"
            "eye" -> "if(window.ALI&&typeof window.ALI.tab==='function')window.ALI.tab('settings');else document.querySelector('[data-tab=\"settings\"]')?.click();setTimeout(()=>document.getElementById('eyeBreakEnabled')?.scrollIntoView({block:'center'}),180);"
            "voice" -> "if(window.ALI&&typeof window.ALI.tab==='function')window.ALI.tab('assistant');else document.querySelector('[data-tab=\"assistant\"]')?.click();setTimeout(()=>document.getElementById('alislahVoiceGender')?.scrollIntoView({block:'center'}),180);"
            "question", "followup" -> "if(window.ALI&&typeof window.ALI.tab==='function')window.ALI.tab('assistant');if(window.__alislahShowFollowupQuestion)window.__alislahShowFollowupQuestion('ما أكثر شيء يشغل وقتك الآن؟');var q=document.getElementById('chatText');if(q)q.focus();"
            "content" -> "if(window.ALI&&typeof window.ALI.tab==='function')window.ALI.tab('content');"
            "more", "about" -> "if(window.ALI&&typeof window.ALI.tab==='function')window.ALI.tab('more');"
            "themes", "backup", "downloads" -> "if(window.ALI&&typeof window.ALI.tab==='function')window.ALI.tab('settings');"
            else -> "if(window.ALI&&typeof window.ALI.tab==='function')window.ALI.tab('bubbleAction');var t=document.getElementById('bubbleActionTitle');var p=document.getElementById('bubbleActionText');if(t)t.textContent='خدمة نور غير معروفة';if(p)p.textContent='لا يوجد مسار مخصص لهذا الاختصار؛ لم يتم فتح صفحة عامة أو إرسال بيانات.';"
        }
        runOverlayJs(js)
    }

    private fun hideAssistantOverlay() {
        autoListenAfterSpeech = false
        assistantListening = false
        stopAssistantRecognizer()
        handler.removeCallbacks(pollReply)
        overlayPageReady = false
        pendingOverlayScripts.clear()
        assistantWebView?.stopLoading()
        assistantWebView?.destroy()
        assistantWebView = null
        assistantPanel?.let { try { windowManager.removeView(it) } catch (_: Exception) {} }
        assistantPanel = null
        activeOverlayCommand = null
    }

    private fun createChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val manager = getSystemService(NotificationManager::class.java)
            manager.createNotificationChannel(NotificationChannel("noor_bubble", "فقاعة نور", NotificationManager.IMPORTANCE_LOW).apply { description = "إبقاء فقاعة نور العائمة متاحة فوق التطبيقات" })
        }
    }

    private fun buildNotification(): Notification {
        val open = PendingIntent.getActivity(this, 0, Intent(this, MainActivity::class.java), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            Notification.Builder(this, "noor_bubble").setSmallIcon(android.R.drawable.ic_dialog_info).setContentTitle("فقاعة نور مفعّلة").setContentText("اضغطي لفتح الفقاعات الإسلامية، واضغطي مرتين لفتح نور").setContentIntent(open).setOngoing(true).build()
        } else {
            @Suppress("DEPRECATION")
            Notification.Builder(this).setSmallIcon(android.R.drawable.ic_dialog_info).setContentTitle("فقاعة نور مفعّلة").setContentText("اضغطي لفتح الفقاعات الإسلامية، واضغطي مرتين لفتح نور").setContentIntent(open).setOngoing(true).build()
        }
    }

    private var pendingDisplayReflow: Runnable? = null

    override fun onConfigurationChanged(newConfig: Configuration) {
        super.onConfigurationChanged(newConfig)
        // Android may deliver the configuration callback before WindowManager has
        // published the new physical display metrics/rotation. Reflow only after
        // those values have settled, otherwise the old geometry gets cached again.
        pendingDisplayReflow?.let { handler.removeCallbacks(it) }
        val snapshot = Configuration(newConfig)
        val task = Runnable {
            pendingDisplayReflow = null
            applyDisplayConfiguration(snapshot)
        }
        pendingDisplayReflow = task
        handler.postDelayed(task, 350L)
    }

    private fun applyDisplayConfiguration(newConfig: Configuration) {
        restoreAutoHiddenBubble()
        val main = bubble ?: return
        val lp = params ?: return
        val wasMenuVisible = quickMenu != null
        val openCommand = activeOverlayCommand
        hideQuickMenu()
        // The orbit is display-relative, not a physical direction that should
        // survive a 90/180/270 degree turn. Start from its canonical layout.
        orbitRotation = 0.0

        val d = resources.displayMetrics.density
        val (newW, newH) = realScreenSize()
        val oldW = lastBubbleScreenWidth.takeIf { it > 0 } ?: newW
        val oldH = lastBubbleScreenHeight.takeIf { it > 0 } ?: newH
        val oldCenterX = (lp.x + lp.width / 2f).coerceIn(0f, oldW.toFloat())
        val oldCenterY = (lp.y + lp.height / 2f).coerceIn(0f, oldH.toFloat())
        val xRatio = if (oldW > 0) oldCenterX / oldW else 0.5f
        val yRatio = if (oldH > 0) oldCenterY / oldH else 0.5f
        val oldOrientation = lastConfigOrientation.takeIf { it != Configuration.ORIENTATION_UNDEFINED }
            ?: if (oldW > oldH) Configuration.ORIENTATION_LANDSCAPE else Configuration.ORIENTATION_PORTRAIT
        rememberBubbleAnchor(oldOrientation, lp, oldW, oldH)
        val newOrientation = if (newW > newH) Configuration.ORIENTATION_LANDSCAPE else Configuration.ORIENTATION_PORTRAIT

        // Rotate within the same orientation, but restore a separate saved anchor when
        // switching between portrait and landscape.
        val newRotation = try { windowManager.defaultDisplay.rotation } catch (_: Exception) { lastDisplayRotation }
        val rotationDelta = (newRotation - lastDisplayRotation + 4) % 4
        val mappedRatios = when (rotationDelta) {
            1 -> Pair(1f - yRatio, xRatio)       // 90 degrees clockwise
            2 -> Pair(1f - xRatio, 1f - yRatio)  // 180 degrees
            3 -> Pair(yRatio, 1f - xRatio)       // 270 degrees clockwise
            else -> Pair(xRatio, yRatio)
        }
        val savedRatios = if (newOrientation == Configuration.ORIENTATION_LANDSCAPE) {
            if (oldOrientation != newOrientation && landscapeAnchorXRatio != null && landscapeAnchorYRatio != null)
                Pair(landscapeAnchorXRatio!!, landscapeAnchorYRatio!!) else mappedRatios
        } else {
            if (oldOrientation != newOrientation && portraitAnchorXRatio != null && portraitAnchorYRatio != null)
                Pair(portraitAnchorXRatio!!, portraitAnchorYRatio!!) else mappedRatios
        }
        val mappedX = savedRatios.first * newW
        val mappedY = savedRatios.second * newH
        lastDisplayRotation = newRotation
        lastConfigOrientation = newOrientation
        val nearest = edgeDistances(mappedX, mappedY, newW, newH).minByOrNull { it.second }?.first ?: "left"
        val mainView = main as? MainBubbleView
        if (mainView != null) {
            dockMainBubble(mainView, lp, nearest, newW, newH, mappedX.toInt(), mappedY.toInt())
        }
        lastBubbleScreenWidth = newW
        lastBubbleScreenHeight = newH
        rememberBubbleAnchor(newOrientation, lp, newW, newH)
        try { windowManager.updateViewLayout(main, lp) } catch (_: Exception) { }
        main.invalidate()
        syncReminderOverlay(lp)
        syncAdhanMuteBubble()
        syncAssistantStopBubble()
        if (wasMenuVisible) showQuickMenu(lp)
        if (quickAsk?.isShowing == true) quickAsk?.place(quickAskRect())
        miniWindows.values.forEach { item ->
            item.params.width=item.params.width.coerceAtMost((newW-12*d).toInt().coerceAtLeast(1))
            item.params.height=item.params.height.coerceAtMost((newH-24*d).toInt().coerceAtLeast(1))
            item.params.x=item.params.x.coerceIn(0,(newW-item.params.width).coerceAtLeast(0))
            item.params.y=item.params.y.coerceIn(0,(newH-item.params.height).coerceAtLeast(0))
            try { windowManager.updateViewLayout(item.root,item.params) } catch (_:Exception) {}
            item.web.requestLayout()
        }
        if (openCommand != null) {
            val panel = assistantPanel
            val panelLp = panel?.layoutParams as? WindowManager.LayoutParams
            if (panel != null && panelLp != null) {
                val minW=(250*d).toInt(); val minH=(300*d).toInt()
                panelLp.width = panelLp.width.coerceIn(minW,(newW-16*d).toInt().coerceAtLeast(minW))
                panelLp.height = panelLp.height.coerceIn(minH,(newH-24*d).toInt().coerceAtLeast(minH))
                if (assistantPanelPinned) {
                    panelLp.x = (prefs().getFloat("overlayPanelXRatio",0.5f)*newW).toInt().coerceIn(0,(newW-panelLp.width).coerceAtLeast(0))
                    panelLp.y = (prefs().getFloat("overlayPanelYRatio",0.25f)*newH).toInt().coerceIn(0,(newH-panelLp.height).coerceAtLeast(0))
                } else {
                    panelLp.x = (lp.x + lp.width / 2 - panelLp.width / 2).coerceIn(0, (newW - panelLp.width).coerceAtLeast(0))
                    panelLp.y = (lp.y + lp.height / 2 + (18 * d).toInt()).coerceIn(0, (newH - panelLp.height).coerceAtLeast(0))
                }
                try { windowManager.updateViewLayout(panel, panelLp) } catch (_: Exception) { }
            }
        }
    }

    override fun onDestroy() {
        serviceDestroying = true
        handler.removeCallbacks(prewarmMiniOverlayRunnable)
        handler.removeCallbacks(prayerCountdownTicker)
        handler.removeCallbacks(reshowBubble)
        handler.removeCallbacks(fullscreenCheck)
        handler.removeCallbacks(pollReply)
        mainLongPressRunnable?.let { handler.removeCallbacks(it) }
        pendingDisplayReflow?.let { handler.removeCallbacks(it) }
        pendingDisplayReflow = null
        pendingMainTap?.let { handler.removeCallbacks(it) }
        pendingMainTap = null
        hideCloseButton()
        hideQuickMenu()
        hideReminderViews()
        hideAdhanMuteBubble()
        hideAssistantStopBubble()
        stopAssistantListening()
        hideAssistantOverlay()
        closeAllMiniWindows(clearSaved = false)
        quickAsk?.hide()
        quickAsk = null
        stopQuickAskVoice()
        closeAllMiniWindows(clearSaved = false)
        bubble?.let { try { windowManager.removeView(it) } catch (_: Exception) {} }
        bubble = null
        try { tts?.stop(); tts?.shutdown() } catch (_: Exception) {}
        tts = null
        if (liveInstance === this) liveInstance = null
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null

    companion object {
        @Volatile private var liveInstance: FloatingBubbleService? = null
        fun refreshLiveIndicator() { liveInstance?.let { service -> service.handler.post { service.refreshBubbleIndicator() } } }
        /** Immediately propagate committed app data to all open floating pages. */
        fun notifyFloatingPagesDataChanged() { liveInstance?.let { service -> service.handler.post { service.notifyFloatingPagesDataChanged() } } }
        fun setLiveBubbleState(state: String) { liveInstance?.let { service -> service.handler.post { service.setBubbleState(state) } } }
        fun showPrayerReminder(context: Context, title: String, text: String) {
            if (text.isBlank()) return
            val prefs = context.getSharedPreferences("noor_native", Context.MODE_PRIVATE)
            if (!prefs.getBoolean("overlayEnabled", false)) return
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && !Settings.canDrawOverlays(context)) return
            val running = liveInstance
            if (running != null) {
                running.handler.post {
                    if (running.ensureBubbleForTimedEvent()) running.showPrayerReminder(title, text, true)
                }
                return
            }
            val intent = Intent(context, FloatingBubbleService::class.java).apply {
                action = ACTION_SHOW_REMINDER
                putExtra(EXTRA_REMINDER_TITLE, title.take(100))
                putExtra(EXTRA_REMINDER_TEXT, text.take(700))
            }
            try { if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) context.startForegroundService(intent) else context.startService(intent) } catch (_: Exception) { }
        }
        fun showFollowupQuestion(context: Context, question: String) {
            val prefs = context.getSharedPreferences("noor_native", Context.MODE_PRIVATE)
            if (!prefs.getBoolean("overlayEnabled", false)) return
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && !Settings.canDrawOverlays(context)) return
            val intent = Intent(context, FloatingBubbleService::class.java).apply {
                action = ACTION_SHOW_FOR_EVENT
                putExtra(EXTRA_FOLLOWUP_TEXT, question.take(260))
            }
            try { if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) context.startForegroundService(intent) else context.startService(intent) } catch (_: Exception) { }
        }
        fun notifyAdhanPlaybackState(context: Context, active: Boolean) {
            liveInstance?.let { service ->
                service.handler.post { service.applyAdhanBubbleState(active) }
                return
            }
            val prefs = context.getSharedPreferences("noor_native", Context.MODE_PRIVATE)
            if (!prefs.getBoolean("overlayEnabled", false)) return
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && !Settings.canDrawOverlays(context)) return
            val intent = Intent(context, FloatingBubbleService::class.java).apply {
                action = if (active) ACTION_ADHAN_STARTED else ACTION_ADHAN_STOPPED
            }
            try { if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) context.startForegroundService(intent) else context.startService(intent) } catch (_: Exception) { }
        }
        const val ACTION_SET_BUBBLE_STATE = "dz.alislah.app.ACTION_SET_BUBBLE_STATE"
        const val ACTION_DATA_UPDATED = "dz.alislah.app.ACTION_DATA_UPDATED"
        const val ACTION_REFRESH_BUBBLE_CONFIG = "dz.alislah.app.ACTION_REFRESH_BUBBLE_CONFIG"
        const val ACTION_RESTORE_AFTER_BOOT = "dz.alislah.app.ACTION_RESTORE_AFTER_BOOT"
        const val EXTRA_BUBBLE_STATE = "dz.alislah.app.EXTRA_BUBBLE_STATE"
        const val ACTION_ANSWERED = "dz.alislah.app.ACTION_ASSISTANT_ANSWERED"
        const val ACTION_SHOW_FOR_EVENT = "dz.alislah.app.ACTION_SHOW_BUBBLE_FOR_EVENT"
        const val ACTION_MOVE_BUBBLE_LEFT = "dz.alislah.app.ACTION_MOVE_BUBBLE_LEFT"
        const val EXTRA_FOLLOWUP_TEXT = "followup_text"
        const val ACTION_HIDE_PANEL = "dz.alislah.app.ACTION_HIDE_PANEL"
        const val ACTION_SPEAK_TEST = "dz.alislah.app.ACTION_SPEAK_TEST"
        const val ACTION_SPEAK_TEXT = "dz.alislah.app.ACTION_SPEAK_TEXT"
        const val ACTION_START_ASSISTANT_LISTENING = "dz.alislah.app.ACTION_START_ASSISTANT_LISTENING"
        const val ACTION_STOP_ASSISTANT_LISTENING = "dz.alislah.app.ACTION_STOP_ASSISTANT_LISTENING"
        const val ACTION_ASSISTANT_MIC_PERMISSION_RESULT = "dz.alislah.app.ACTION_ASSISTANT_MIC_PERMISSION_RESULT"
        const val EXTRA_ASSISTANT_MIC_GRANTED = "assistant_mic_granted"
        const val ACTION_STOP_SPEECH = "dz.alislah.app.ACTION_STOP_SPEECH"
        const val ACTION_ADHAN_STARTED = "dz.alislah.app.ACTION_ADHAN_STARTED"
        const val ACTION_ADHAN_STOPPED = "dz.alislah.app.ACTION_ADHAN_STOPPED"
        const val ACTION_SHOW_REMINDER = "dz.alislah.app.ACTION_SHOW_PRAYER_REMINDER"
        const val EXTRA_REMINDER_TITLE = "reminder_title"
        const val EXTRA_REMINDER_TEXT = "reminder_text"
        const val EXTRA_SPEAK_TEXT = "speak_text"
    }
}
