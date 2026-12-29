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
import android.graphics.BlurMaskFilter
import java.util.concurrent.ConcurrentHashMap
import kotlin.math.*

/**
 * Native NOOR artwork renderer. Artwork is rasterized directly into the overlay bitmap:
 * layered enamel, metallic trim, cast shadow, specular highlights and semantic micro-details.
 * No remote images, emoji glyphs or low-resolution sprite sheets are used.
 */
internal object BubbleVectorIcons {
    private const val VECTOR_SOURCE = "js/bubble-customize.js"
    private val pathCache = ConcurrentHashMap<String, List<String>>()
    @Volatile private var sourceCache: String? = null
    private val tokenPattern = Regex("""[A-Za-z]|[-+]?(?:\d*\.?\d+)(?:[eE][-+]?\d+)?""")

    fun assetNameFor(selectionKey: String): String? =
        selectionKey.takeIf { it.matches(Regex("p[12]-\\d{1,2}")) }

    private fun pathsFor(context: Context, iconName: String): List<String> {
        pathCache[iconName]?.let { return it }
        val source = sourceCache ?: synchronized(this) {
            sourceCache ?: context.assets.open(VECTOR_SOURCE).bufferedReader(Charsets.UTF_8)
                .use { it.readText() }.also { sourceCache = it }
        }
        val pattern = Regex("""(?s)["']?${Regex.escape(iconName)}["']?\s*:\s*\[([^\]]*)\]""")
        val block = pattern.find(source)?.groupValues?.getOrNull(1) ?: return emptyList()
        val paths = Regex("\"([^\"]+)\"").findAll(block).map { it.groupValues[1] }.toList()
        if (paths.isNotEmpty()) pathCache.putIfAbsent(iconName, paths)
        return paths
    }

    fun render(context: Context, iconName: String, option: Int, tintColor: Int? = null): Bitmap? {
        if (!iconName.matches(Regex("p[12]-\\d{1,2}"))) return null
        val variant = option.coerceIn(1, 5)
        val paths = try { pathsFor(context, "$iconName-v$variant") } catch (_: Exception) { emptyList() }
        if (paths.isEmpty()) return null

        val bitmap = Bitmap.createBitmap(160, 160, Bitmap.Config.ARGB_8888)
        val canvas = Canvas(bitmap)
        val cx = 80f
        val cy = 80f
        val accent = tintColor ?: Color.rgb(23, 107, 91)
        val dark = shade(accent, 0.50f)
        val light = blend(accent, Color.WHITE, 0.38f)
        val gold = Color.rgb(225, 183, 103)

        // A compact, premium medallion gives every icon a consistent visual home.
        val shadow = paint(Color.BLACK, Paint.Style.FILL).apply {
            alpha = 58
            maskFilter = BlurMaskFilter(9f, BlurMaskFilter.Blur.NORMAL)
        }
        canvas.drawCircle(cx, cy + 4f, 66f, shadow)
        canvas.drawCircle(cx, cy, 66f, gradient(dark, light, 18f, 18f, 142f, 142f))
        canvas.drawCircle(cx, cy, 62f, paint(gold, Paint.Style.STROKE, 2.4f))
        canvas.drawCircle(cx, cy, 57f, paint(Color.WHITE, Paint.Style.STROKE, 1.0f).apply { alpha = 105 })
        canvas.drawArc(RectF(20f, 20f, 140f, 140f), 205f, 112f, false,
            paint(Color.WHITE, Paint.Style.STROKE, 3.2f).apply { alpha = 80; strokeCap = Paint.Cap.ROUND })

        // Soft inner light and subtle lower vignette add volume without obscuring the artwork.
        canvas.drawCircle(80f, 67f, 43f, gradient(Color.argb(72,255,255,255), Color.argb(0,255,255,255), 80f, 22f, 80f, 115f))
        canvas.save()
        canvas.translate(24f, 24f)
        canvas.scale(1.12f, 1.12f)

        val parsed = paths.map { parsePath(it) }.filter { !it.isEmpty }
        parsed.forEachIndexed { index, path ->
            val bounds = RectF()
            path.computeBounds(bounds, true)
            if (bounds.isEmpty) return@forEachIndexed
            val objectFill = when {
                index == 0 -> gradient(Color.WHITE, light, bounds.left, bounds.top, bounds.right, bounds.bottom)
                index % 3 == 1 -> gradient(light, accent, bounds.left, bounds.top, bounds.right, bounds.bottom)
                else -> gradient(blend(accent, Color.WHITE, 0.22f), dark, bounds.left, bounds.top, bounds.right, bounds.bottom)
            }
            val depth = paint(dark, Paint.Style.STROKE, 5.2f).apply {
                strokeJoin = Paint.Join.ROUND
                strokeCap = Paint.Cap.ROUND
                alpha = 110
            }
            canvas.save()
            canvas.translate(0f, 1.8f)
            canvas.drawPath(path, depth)
            canvas.restore()
            canvas.drawPath(path, objectFill)
            canvas.drawPath(path, paint(Color.WHITE, Paint.Style.STROKE, 1.9f).apply {
                alpha = 218
                strokeJoin = Paint.Join.ROUND
                strokeCap = Paint.Cap.ROUND
            })
            // Narrow reflected highlight on the upper contour.
            canvas.drawPath(path, paint(Color.WHITE, Paint.Style.STROKE, 0.9f).apply {
                alpha = 100
                strokeJoin = Paint.Join.ROUND
                strokeCap = Paint.Cap.ROUND
            })
        }
        drawSemanticDetails(canvas, iconName, accent, gold)
        canvas.restore()

        // Tiny glints are deliberately restrained and positioned outside the main silhouette.
        drawSpark(canvas, 35f, 37f, 3.1f, Color.WHITE)
        drawSpark(canvas, 124f, 116f, 2.2f, gold)
        return bitmap
    }

    private fun drawSemanticDetails(c: Canvas, key: String, accent: Int, gold: Int) {
        val p = paint(Color.WHITE, Paint.Style.STROKE, 2.1f).apply {
            strokeCap = Paint.Cap.ROUND
            strokeJoin = Paint.Join.ROUND
            alpha = 225
        }
        val fill = paint(Color.WHITE, Paint.Style.FILL).apply { alpha = 235 }
        // Small semantic cues make the rendered objects read as illustrations, not bare glyphs.
        when (key) {
            "p1-1", "p2-1" -> {
                c.drawCircle(50f, 19f, 4f, paint(gold, Paint.Style.FILL))
                c.drawArc(RectF(27f, 24f, 73f, 70f), 205f, 130f, false, p)
            }
            "p1-2", "p2-2", "p2-7", "p2-10" -> {
                c.drawLine(50f, 35f, 50f, 82f, p)
                c.drawLine(25f, 48f, 42f, 48f, p)
                c.drawLine(58f, 48f, 75f, 48f, p)
                c.drawCircle(50f, 25f, 2.5f, fill)
            }
            "p1-3", "p2-4", "p2-8" -> {
                for (i in 0..7) {
                    val a = Math.toRadians(i * 45.0)
                    c.drawCircle(50f + cos(a).toFloat()*34f, 50f + sin(a).toFloat()*34f, 1.7f, fill)
                }
            }
            "p1-4", "p2-6", "p2-5" -> {
                c.drawLine(33f, 20f, 33f, 34f, p)
                c.drawLine(67f, 20f, 67f, 34f, p)
                c.drawCircle(50f, 60f, 3f, paint(gold, Paint.Style.FILL))
            }
            "p1-5", "p2-3" -> {
                c.drawCircle(50f, 50f, 5f, paint(gold, Paint.Style.FILL))
                c.drawLine(50f, 17f, 50f, 28f, p)
                c.drawLine(50f, 72f, 50f, 83f, p)
            }
            "p2-9", "p2-11" -> {
                c.drawCircle(50f, 50f, 3f, paint(gold, Paint.Style.FILL))
                c.drawArc(RectF(29f, 29f, 71f, 71f), 210f, 120f, false, p)
            }
            "p2-12", "p2-13" -> {
                for (y in listOf(43f, 56f, 69f)) {
                    c.drawCircle(32f, y, 2.3f, paint(gold, Paint.Style.FILL))
                    c.drawLine(40f, y, 68f, y, p)
                }
            }
            "p2-14" -> {
                c.drawCircle(50f, 28f, 5f, paint(gold, Paint.Style.FILL))
                c.drawCircle(31f, 40f, 3.5f, fill)
                c.drawCircle(69f, 40f, 3.5f, fill)
            }
            "p2-15" -> {
                c.drawLine(26f, 72f, 26f, 55f, p)
                c.drawLine(40f, 72f, 40f, 44f, p)
                c.drawLine(54f, 72f, 54f, 34f, p)
                c.drawLine(68f, 72f, 68f, 24f, p)
                c.drawLine(25f, 49f, 43f, 39f, paint(gold, Paint.Style.STROKE, 2.6f))
            }
            "p2-16", "p2-24" -> {
                c.drawCircle(50f, 48f, 3f, paint(gold, Paint.Style.FILL))
                drawSpark(c, 69f, 32f, 4f, Color.WHITE)
            }
            "p2-17", "p2-21" -> {
                c.drawLine(50f, 29f, 50f, 58f, p)
                c.drawLine(39f, 48f, 50f, 59f, p)
                c.drawLine(61f, 48f, 50f, 59f, p)
            }
            "p2-18" -> {
                c.drawArc(RectF(37f, 35f, 65f, 65f), -60f, 120f, false, p)
                c.drawArc(RectF(29f, 27f, 75f, 73f), -60f, 120f, false, p)
            }
            "p2-19", "p2-20", "p2-22", "p2-23" -> {
                c.drawCircle(50f, 50f, 4f, paint(gold, Paint.Style.FILL))
                c.drawCircle(50f, 50f, 18f, p)
            }
        }
    }

    private fun drawSpark(c: Canvas, x: Float, y: Float, r: Float, color: Int) {
        val p = paint(color, Paint.Style.STROKE, 1.4f).apply { strokeCap = Paint.Cap.ROUND }
        c.drawLine(x-r*2, y, x+r*2, y, p)
        c.drawLine(x, y-r*2, x, y+r*2, p)
        c.drawCircle(x, y, r*0.55f, paint(color, Paint.Style.FILL))
    }

    private fun paint(color: Int, style: Paint.Style, width: Float = 1f) =
        Paint(Paint.ANTI_ALIAS_FLAG).apply { this.color = color; this.style = style; strokeWidth = width }

    private fun gradient(a: Int, b: Int, x1: Float, y1: Float, x2: Float, y2: Float) =
        Paint(Paint.ANTI_ALIAS_FLAG).apply {
            style = Paint.Style.FILL
            shader = LinearGradient(x1, y1, x2, y2, a, b, Shader.TileMode.CLAMP)
        }

    private fun shade(color: Int, factor: Float): Int = Color.rgb(
        (Color.red(color)*factor).toInt().coerceIn(0,255),
        (Color.green(color)*factor).toInt().coerceIn(0,255),
        (Color.blue(color)*factor).toInt().coerceIn(0,255)
    )

    private fun blend(a: Int, b: Int, amount: Float): Int {
        val t = amount.coerceIn(0f,1f)
        return Color.rgb(
            (Color.red(a)*(1-t)+Color.red(b)*t).toInt(),
            (Color.green(a)*(1-t)+Color.green(b)*t).toInt(),
            (Color.blue(a)*(1-t)+Color.blue(b)*t).toInt()
        )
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
                'M' -> { currentX=number(); currentY=number(); path.moveTo(currentX,currentY); startX=currentX; startY=currentY; command='L' }
                'L' -> { currentX=number(); currentY=number(); path.lineTo(currentX,currentY) }
                'H' -> { currentX=number(); path.lineTo(currentX,currentY) }
                'V' -> { currentY=number(); path.lineTo(currentX,currentY) }
                'C' -> { val x1=number(); val y1=number(); val x2=number(); val y2=number(); currentX=number(); currentY=number(); path.cubicTo(x1,y1,x2,y2,currentX,currentY) }
                'Q' -> { val x1=number(); val y1=number(); currentX=number(); currentY=number(); path.quadTo(x1,y1,currentX,currentY) }
                'A' -> {
                    val rx=number().coerceAtLeast(0.1f); val ry=number().coerceAtLeast(0.1f)
                    number()
                    val large=number()!=0f; val sweep=number()!=0f
                    val endX=number(); val endY=number()
                    val centerX=(currentX+endX)/2f; val centerY=(currentY+endY)/2f
                    val bounds=RectF(centerX-rx,centerY-ry,centerX+rx,centerY+ry)
                    val start=Math.toDegrees(atan2((currentY-centerY).toDouble(),(currentX-centerX).toDouble())).toFloat()
                    val sweepAngle=if (sweep) 180f else -180f
                    path.arcTo(bounds,start,if (large) sweepAngle else sweepAngle/2f,false)
                    currentX=endX; currentY=endY
                }
                'Z' -> { path.close(); currentX=startX; currentY=startY; command=' ' }
                else -> break
            }
        }
        return path
    }
}