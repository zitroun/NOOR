package dz.alislah.app

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import com.caverock.androidsvg.SVG
import org.json.JSONObject
import java.util.Locale
import java.util.concurrent.ConcurrentHashMap

/**
 * Loads pre-designed, full-colour illustrations from the packaged NOOR atlas.
 * Android rasterizes only the selected static SVG image for the floating overlay;
 * it does not construct or invent icon shapes at runtime.
 */
internal object BubbleVectorIcons {
    private const val ATLAS_ASSET = "bubble_icons/gallery/atlas.js"
    private const val ATLAS_MARKER = "window.NOOR_STATIC_ICON_ASSETS = "
    private val bitmapCache = ConcurrentHashMap<String, Bitmap>()
    private const val MAX_CACHED_BITMAPS = 96

    /** Bound tint/variant cache growth while leaving in-use Bitmap references valid. */
    private fun trimCache(protectedKey: String) {
        if (bitmapCache.size <= MAX_CACHED_BITMAPS) return
        for (key in bitmapCache.keys) {
            if (bitmapCache.size <= MAX_CACHED_BITMAPS) break
            if (key != protectedKey) bitmapCache.remove(key)
        }
    }

    @Volatile private var atlasCache: JSONObject? = null

    fun assetNameFor(selectionKey: String): String? =
        selectionKey.takeIf { it.matches(Regex("p[12]-\\d{1,2}")) }

    private fun loadAtlas(context: Context): JSONObject? {
        atlasCache?.let { return it }
        return synchronized(this) {
            atlasCache?.let { return@synchronized it }
            try {
                val source = context.assets.open(ATLAS_ASSET)
                    .bufferedReader(Charsets.UTF_8).use { it.readText() }
                val json = source.substringAfter(ATLAS_MARKER, "")
                    .substringBeforeLast(";")
                    .trim()
                if (json.isBlank()) return@synchronized null
                JSONObject(json).also { atlasCache = it }
            } catch (_: Exception) {
                null
            }
        }
    }

    /** Keep the selected shape independent from the three visual drawing families. */
    private fun applyArtworkStyle(source: String, style: Int, accent: String): String {
        if (style == 1) return source
        val marker = "</defs>"
        val split = source.indexOf(marker)
        if (split < 0) return source
        val head = source.substring(0, split + marker.length)
        val body = source.substring(split + marker.length)
        val shapeTag = Regex("<(path|circle|rect|ellipse|polygon|polyline)\\\\b[^>]*>")
        val styled = shapeTag.replace(body) { match ->
            val clean = match.value
                .replace(Regex("\\\\s(?:fill(?:-opacity)?|stroke(?:-opacity|-width|-linecap|-linejoin)?)=\\\"[^\\\"]*\\\""), "")
                .removeSuffix("/>")
                .removeSuffix(">");
            if (style == 0) {
                "$clean fill=\\\"none\\\" stroke=\\\"$accent\\\" stroke-width=\\\"5\\\" stroke-linecap=\\\"round\\\" stroke-linejoin=\\\"round\\\"/>"
            } else {
                "$clean fill-opacity=\\\".78\\\" stroke=\\\"#FFFFFF\\\" stroke-opacity=\\\".55\\\" stroke-width=\\\"2.2\\\"/>"
            }
        }
        return head + styled
    }

    fun render(context: Context, iconName: String, option: Int, tintColor: Int? = null, artStyle: Int = 1): Bitmap? {
        val safeName = assetNameFor(iconName) ?: return null
        val variant = option.coerceIn(1, 5)
        val selectedName = "$safeName-v$variant"
        val accent = tintColor?.let {
            String.format(Locale.US, "#%06X", 0xFFFFFF and it)
        } ?: "#B87916"
        val style = artStyle.coerceIn(0, 2)
        val cacheKey = "$selectedName:$accent:$style"
        bitmapCache[cacheKey]?.let { return it }

        var sourceBitmap: Bitmap? = null
        var fittedBitmap: Bitmap? = null
        return try {
            val artwork = loadAtlas(context)?.optString(selectedName, null)
                ?.takeIf { it.startsWith("<svg") && it.endsWith("</svg>") }
                ?.replace("__NOOR_ACCENT__", accent)
                ?: return null
            val parsed = SVG.getFromString(applyArtworkStyle(artwork, style, accent))
            val source = Bitmap.createBitmap(256, 256, Bitmap.Config.ARGB_8888)
            sourceBitmap = source
            parsed.renderToCanvas(Canvas(source))
            val fitted = trimTransparent(source, 0.025f)
            fittedBitmap = fitted
            // Keep only the cached crop. The uncropped 256px raster is no longer
            // needed once trimTransparent has produced a tighter bitmap.
            if (fitted !== source && !source.isRecycled) source.recycle()
            sourceBitmap = null
            val previous = bitmapCache.putIfAbsent(cacheKey, fitted)
            val result = if (previous != null) {
                // Concurrent first renders may race for the same cache key.
                // Dispose of the losing bitmap rather than leaking another raster.
                if (previous !== fitted && !fitted.isRecycled) fitted.recycle()
                previous
            } else fitted
            // Ownership has moved to the cache (or the existing cache entry).
            // A user dragging the tint slider can create many color variants;
            // cap retained entries without recycling bitmaps still held by views.
            trimCache(cacheKey)
            fittedBitmap = null
            result
        } catch (_: Exception) {
            // Rendering or trimming may fail after allocation. Dispose of any
            // bitmap whose ownership was not transferred to the shared cache.
            if (fittedBitmap != null && !fittedBitmap.isRecycled) fittedBitmap.recycle()
            if (sourceBitmap != null && sourceBitmap !== fittedBitmap && !sourceBitmap.isRecycled) sourceBitmap.recycle()
            null
        }
    }

    /** Remove transparent margins embedded in source artwork before FIT_CENTER. */
    internal fun trimTransparent(source: Bitmap, outerPadding: Float = 0.025f): Bitmap {
        if (source.width <= 2 || source.height <= 2) return source
        val pixels = IntArray(source.width * source.height)
        source.getPixels(pixels, 0, source.width, 0, 0, source.width, source.height)
        var left = source.width; var top = source.height; var right = -1; var bottom = -1
        for (y in 0 until source.height) {
            val row = y * source.width
            for (x in 0 until source.width) if ((pixels[row + x] ushr 24) > 12) {
                if (x < left) left = x; if (x > right) right = x
                if (y < top) top = y; if (y > bottom) bottom = y
            }
        }
        if (right < left || bottom < top) return source
        val padX = ((right - left + 1) * outerPadding).toInt().coerceAtLeast(1)
        val padY = ((bottom - top + 1) * outerPadding).toInt().coerceAtLeast(1)
        left = (left - padX).coerceAtLeast(0); top = (top - padY).coerceAtLeast(0)
        right = (right + padX).coerceAtMost(source.width - 1); bottom = (bottom + padY).coerceAtMost(source.height - 1)
        if (left == 0 && top == 0 && right == source.width - 1 && bottom == source.height - 1) return source
        return Bitmap.createBitmap(source, left, top, right - left + 1, bottom - top + 1)
    }

    fun clearCache() {
        bitmapCache.clear()
    }
}
