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

    fun render(context: Context, iconName: String, option: Int, tintColor: Int? = null): Bitmap? {
        val safeName = assetNameFor(iconName) ?: return null
        val variant = option.coerceIn(1, 5)
        val selectedName = "$safeName-v$variant"
        val accent = tintColor?.let {
            String.format(Locale.US, "#%06X", 0xFFFFFF and it)
        } ?: "#B87916"
        val cacheKey = "$selectedName:$accent"
        bitmapCache[cacheKey]?.let { return it }

        return try {
            val artwork = loadAtlas(context)?.optString(selectedName, null)
                ?.takeIf { it.startsWith("<svg") && it.endsWith("</svg>") }
                ?.replace("__NOOR_ACCENT__", accent)
                ?: return null
            val parsed = SVG.getFromString(artwork)
            val bitmap = Bitmap.createBitmap(256, 256, Bitmap.Config.ARGB_8888)
            parsed.renderToCanvas(Canvas(bitmap))
            bitmapCache.putIfAbsent(cacheKey, bitmap) ?: bitmap
        } catch (_: Exception) {
            null
        }
    }

    fun clearCache() {
        bitmapCache.clear()
    }
}
