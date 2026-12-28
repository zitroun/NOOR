package dz.alislah.app

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RectF
import android.graphics.Shader
import java.util.concurrent.ConcurrentHashMap

/** Renders the same vector path data shown in the gallery at native overlay resolution. */
internal object BubbleVectorIcons {
    private const val VECTOR_SOURCE = "js/bubble-customize.js"
    private val pathCache = ConcurrentHashMap<String, List<String>>()
    @Volatile private var sourceCache: String? = null
    private val tokenPattern = Regex("""[A-Za-z]|[-+]?(?:\d*\.?\d+)(?:[eE][-+]?\d+)?""")
    private val iconNames = mapOf(
        "p2-1" to "prayer", "p2-2" to "quran", "p2-3" to "qibla", "p2-4" to "adhkar",
        "p2-5" to "events", "p2-6" to "calendar", "p2-7" to "khatma", "p2-8" to "wird",
        "p2-9" to "bookmark", "p2-10" to "search", "p2-11" to "favorite", "p2-12" to "notes",
        "p2-13" to "tasks", "p2-14" to "family", "p2-15" to "analytics", "p2-16" to "assistant",
        "p2-17" to "downloads", "p2-18" to "audio", "p2-19" to "customize", "p2-20" to "themes",
        "p2-21" to "backup", "p2-22" to "settings", "p2-23" to "more", "p2-24" to "about",
        "p1-1" to "prayer", "p1-2" to "quran", "p1-3" to "adhkar", "p1-4" to "calendar",
        "p1-5" to "qibla", "p1-6" to "settings", "p1-7" to "more", "p1-8" to "quran",
        "p1-9" to "audio", "p1-10" to "tafsir", "p1-11" to "themes", "p1-12" to "prayer-times"
    )

    fun assetNameFor(selectionKey: String): String? = iconNames[selectionKey]

    private fun pathsFor(context: Context, iconName: String): List<String> {
        pathCache[iconName]?.let { return it }
        val source = sourceCache ?: synchronized(this) {
            sourceCache ?: context.assets.open(VECTOR_SOURCE).bufferedReader(Charsets.UTF_8).use { it.readText() }
                .also { sourceCache = it }
        }
        val pattern = Regex("""(?s)[\"']?${Regex.escape(iconName)}[\"']?\s*:\s*\[([^\]]*)\]""")
        val block = pattern.find(source)?.groupValues?.getOrNull(1) ?: return emptyList()
        val paths = Regex("\\\"([^\\\"]+)\\\"").findAll(block).map { it.groupValues[1] }.toList()
        if (paths.isNotEmpty()) pathCache.putIfAbsent(iconName, paths)
        return paths
    }

    fun render(context: Context, iconName: String, option: Int, tintColor: Int? = null): Bitmap? {
        val safeName = iconName.takeIf { it.matches(Regex("[a-z-]{2,24}")) } ?: return null
        val paths = try { pathsFor(context, safeName) } catch (_: Exception) { emptyList() }
        if (paths.isEmpty()) return null

        val variant = option.coerceIn(1, 5)
        val bitmap = Bitmap.createBitmap(144, 144, Bitmap.Config.ARGB_8888)
        val canvas = Canvas(bitmap)
        val rect = RectF(5f, 5f, 139f, 139f)
        val background = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            style = Paint.Style.FILL
            setShadowLayer(4f, 0f, 2f, Color.argb(36, 0, 0, 0))
        }
        val border = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE; strokeWidth = 2f }
        val foreground = when (variant) {
            1 -> Color.rgb(23, 107, 91)
            2 -> Color.WHITE
            3 -> Color.rgb(145, 105, 38)
            4 -> Color.rgb(37, 105, 119)
            else -> Color.rgb(239, 211, 139)
        }
        when (variant) {
            1 -> {
                background.color = Color.rgb(234, 245, 239)
                canvas.drawRoundRect(rect, 30f, 30f, background)
                border.color = Color.rgb(194, 222, 209)
                canvas.drawRoundRect(rect, 30f, 30f, border)
            }
            2 -> {
                background.color = Color.rgb(23, 107, 91)
                canvas.drawCircle(72f, 72f, 67f, background)
                border.color = Color.rgb(13, 82, 68)
                canvas.drawCircle(72f, 72f, 66f, border)
            }
            3 -> {
                background.color = Color.rgb(255, 245, 222)
                canvas.drawRoundRect(rect, 38f, 38f, background)
                border.color = Color.rgb(231, 211, 165)
                canvas.drawRoundRect(rect, 38f, 38f, border)
            }
            4 -> {
                background.color = Color.rgb(228, 242, 245)
                canvas.drawRoundRect(rect, 19f, 19f, background)
                border.color = Color.rgb(190, 221, 226)
                canvas.drawRoundRect(rect, 19f, 19f, border)
            }
            else -> {
                background.shader = LinearGradient(5f, 5f, 139f, 139f, Color.rgb(24, 66, 57), Color.rgb(12, 37, 39), Shader.TileMode.CLAMP)
                canvas.drawRoundRect(rect, 31f, 31f, background)
                background.shader = null
                border.color = Color.rgb(174, 145, 84)
                canvas.drawRoundRect(rect, 31f, 31f, border)
            }
        }
        background.clearShadowLayer()
        val pathPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            style = Paint.Style.STROKE
            color = tintColor ?: foreground
            strokeWidth = 5.4f
            strokeCap = Paint.Cap.ROUND
            strokeJoin = Paint.Join.ROUND
        }
        // The selected number changes the actual vector silhouette as well as its palette.
        canvas.save()
        when (variant) {
            1 -> canvas.translate(22f, 22f)
            2 -> { canvas.translate(24f, 24f); canvas.scale(0.68f, 0.68f) }
            3 -> { canvas.translate(72f, 72f); canvas.rotate(45f); canvas.scale(0.70f, 0.70f); canvas.translate(-50f, -50f) }
            4 -> { canvas.translate(72f, 72f); canvas.scale(-0.70f, 0.70f); canvas.translate(-50f, -50f) }
            else -> { canvas.translate(72f, 72f); canvas.skew(0.12f, 0f); canvas.scale(0.68f, 0.68f); canvas.translate(-50f, -50f) }
        }
        paths.forEach { data ->
            val path = parsePath(data)
            if (!path.isEmpty) canvas.drawPath(path, pathPaint)
        }
        canvas.restore()
        val accentData = when (variant) {
            2 -> "M72 14 L75 22 L83 25 L75 28 L72 36 L69 28 L61 25 L69 22 Z"
            3 -> "M50 65 L59 74 L50 83 L41 74 Z"
            4 -> "M18 50 H29 M71 50 H82 M50 18 V29"
            5 -> "M70 18 C61 18 55 25 55 34 C55 43 62 49 71 48 C66 54 58 58 49 58 C36 58 26 48 26 35 C26 22 36 12 49 12 C57 12 65 14 70 18 Z"
            else -> null
        }
        if (accentData != null) {
            val accentPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                style = Paint.Style.STROKE
                color = tintColor ?: foreground
                strokeWidth = 4.2f
                strokeCap = Paint.Cap.ROUND
                strokeJoin = Paint.Join.ROUND
            }
            val accent = parsePath(accentData)
            canvas.save()
            canvas.translate(22f, 22f)
            if (!accent.isEmpty) canvas.drawPath(accent, accentPaint)
            canvas.restore()
        }
        val frameData = when (variant) {
            2 -> "M50 5 C25 5 5 25 5 50 C5 75 25 95 50 95 C75 95 95 75 95 50 C95 25 75 5 50 5 Z"
            3 -> "M50 4 L96 50 L50 96 L4 50 Z"
            4 -> "M24 5 H76 L95 50 L76 95 H24 L5 50 Z"
            5 -> "M50 4 C61 17 75 15 84 25 C83 39 96 44 96 50 C96 61 83 67 84 78 C75 86 61 84 50 96 C39 84 25 86 16 78 C17 67 4 61 4 50 C4 44 17 39 16 25 C25 15 39 17 50 4 Z"
            else -> null
        }
        if (frameData != null) {
            val framePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                style = Paint.Style.STROKE
                color = tintColor?.takeIf { variant == 1 } ?: foreground
                strokeWidth = 4.2f
                strokeCap = Paint.Cap.ROUND
                strokeJoin = Paint.Join.ROUND
            }
            canvas.save()
            canvas.translate(22f, 22f)
            val frame = parsePath(frameData)
            if (!frame.isEmpty) canvas.drawPath(frame, framePaint)
            canvas.restore()
        }
        return bitmap
    }

    private fun parsePath(data: String): Path {
        val tokens = tokenPattern.findAll(data).map { it.value }.toList()
        val path = Path()
        var index = 0
        var command = ' '
        var currentX = 0f
        var currentY = 0f
        var startX = 0f
        var startY = 0f
        fun number(): Float = if (index < tokens.size) tokens[index++].toFloatOrNull() ?: 0f else 0f

        while (index < tokens.size) {
            if (tokens[index].length == 1 && tokens[index][0].isLetter()) {
                command = tokens[index][0]
                index++
            }
            when (command) {
                'M' -> {
                    currentX = number(); currentY = number()
                    path.moveTo(currentX, currentY)
                    startX = currentX; startY = currentY
                    command = 'L'
                }
                'L' -> {
                    currentX = number(); currentY = number()
                    path.lineTo(currentX, currentY)
                }
                'H' -> {
                    currentX = number()
                    path.lineTo(currentX, currentY)
                }
                'V' -> {
                    currentY = number()
                    path.lineTo(currentX, currentY)
                }
                'C' -> {
                    val x1 = number(); val y1 = number()
                    val x2 = number(); val y2 = number()
                    currentX = number(); currentY = number()
                    path.cubicTo(x1, y1, x2, y2, currentX, currentY)
                }
                'Q' -> {
                    val x1 = number(); val y1 = number()
                    currentX = number(); currentY = number()
                    path.quadTo(x1, y1, currentX, currentY)
                }
                'Z' -> {
                    path.close()
                    currentX = startX; currentY = startY
                    command = ' '
                }
                else -> break
            }
        }
        return path
    }
}
