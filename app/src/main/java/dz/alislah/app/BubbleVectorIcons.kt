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

    fun assetNameFor(selectionKey: String): String? = selectionKey.takeIf { it.matches(Regex("p[12]-\\d{1,2}")) }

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
        val safeName = iconName.takeIf { it.matches(Regex("p[12]-\\d{1,2}")) } ?: return null
        val variant = option.coerceIn(1, 5)
        val selectedName = "$safeName-v$variant"
        val paths = try { pathsFor(context, selectedName) } catch (_: Exception) { emptyList() }
        if (paths.isEmpty()) return null

        val bitmap = Bitmap.createBitmap(144, 144, Bitmap.Config.ARGB_8888)
        val canvas = Canvas(bitmap)
        // Draw the exact pictogram chosen in the customization gallery.
        val palette = intArrayOf(
            tintColor ?: Color.rgb(23, 107, 91),
            Color.rgb(31, 119, 181),
            Color.rgb(231, 156, 35),
            Color.rgb(121, 82, 181),
            Color.rgb(24, 151, 132)
        )
        val fillPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            style = Paint.Style.FILL
            color = palette[(variant - 1).coerceIn(0, 4)]
        }
        val linePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            style = Paint.Style.STROKE
            color = Color.WHITE
            strokeCap = Paint.Cap.ROUND
            strokeJoin = Paint.Join.ROUND
            strokeWidth = 3.8f
        }
        val parsed = paths.map { parsePath(it) }.filter { !it.isEmpty }
        parsed.forEachIndexed { index, path ->
            if (index % 2 == 0) canvas.drawPath(path, fillPaint)
            canvas.drawPath(path, linePaint)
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
                'A' -> {
                    val rx = number().coerceAtLeast(0.1f)
                    val ry = number().coerceAtLeast(0.1f)
                    number() // x-axis rotation; bubble pictograms use circular arcs
                    val largeArc = number() != 0f
                    val sweep = number() != 0f
                    val endX = number(); val endY = number()
                    val centerX = (currentX + endX) / 2f
                    val centerY = (currentY + endY) / 2f
                    val bounds = RectF(centerX - rx, centerY - ry, centerX + rx, centerY + ry)
                    val startAngle = Math.toDegrees(kotlin.math.atan2((currentY - centerY).toDouble(), (currentX - centerX).toDouble())).toFloat()
                    val endAngle = if (sweep) 180f else -180f
                    path.arcTo(bounds, startAngle, if (largeArc) endAngle else endAngle / 2f, false)
                    currentX = endX; currentY = endY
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
