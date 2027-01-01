const fs = require('fs');
const path = require('path');
const assert = require('assert');
const root = path.resolve(__dirname, '..');
const js = fs.readFileSync(path.join(root, 'app/src/main/assets/js/bubble-customize.js'), 'utf8');
const html = fs.readFileSync(path.join(root, 'app/src/main/assets/index.html'), 'utf8');
const service = fs.readFileSync(path.join(root, 'app/src/main/java/dz/alislah/app/FloatingBubbleService.kt'), 'utf8');
const renderer = fs.readFileSync(path.join(root, 'app/src/main/java/dz/alislah/app/BubbleVectorIcons.kt'), 'utf8');
const gradle = fs.readFileSync(path.join(root, 'app/build.gradle'), 'utf8');
const atlasPath = path.join(root, 'app/src/main/assets/bubble_icons/gallery/atlas.js');
assert(fs.existsSync(atlasPath), 'Packaged static artwork atlas must be present');
const atlasSource = fs.readFileSync(atlasPath, 'utf8');
const match = atlasSource.match(/window\.NOOR_STATIC_ICON_ASSETS = (\{[\s\S]*\});\s*$/);
assert(match, 'Static artwork atlas must expose a parseable map');
const assets = JSON.parse(match[1]);
assert.strictEqual(Object.keys(assets).length, 180, 'Exactly 180 prepared illustrations must be packaged');
for (let pack=1; pack<=2; pack++) {
  const count=pack===1?12:24;
  for (let i=1;i<=count;i++) {
    const id='p'+pack+'-'+i, designs=[];
    for(let v=1;v<=5;v++) {
      const key=id+'-v'+v, svg=assets[key];
      assert(typeof svg==='string' && svg.startsWith('<svg'), 'Missing prepared image '+key);
      assert(svg.includes('viewBox="0 0 256 256"') && svg.includes('__NOOR_ACCENT__'), 'Invalid artwork '+key);
      designs.push(svg);
    }
    assert.strictEqual(new Set(designs).size,5,id+' needs five different designs');
  }
}
assert(!js.includes('VECTOR_ICON_PATHS')&&!js.includes('iconVariantPaths')&&!js.includes('applyGalleryIconStyle')&&!js.includes('NOOR_BUBBLE_VECTORS'),'Old runtime vector drawing engine must be removed');
assert(js.includes("window.NOOR_STATIC_ICON_ASSETS[g.id+'-v'+choice]"),'Gallery must read prepared assets');
assert(js.includes('data:image/svg+xml;charset=utf-8,'),'Gallery preview uses the prepared image');
assert(js.includes("image.loading='lazy'")&&js.includes("image.decoding='async'"),'Expanded gallery previews must load lazily and decode asynchronously');
assert(js.includes('function renderIconGalleryIfOpen()')&&js.includes('if(gallery&&gallery.open)renderIconGallery();'), 'Gallery rerenders only while expanded');
assert(js.includes('function scheduleIconGalleryPreview()')&&js.includes('setTimeout(function(){galleryPreviewTimer=0;renderIconGalleryIfOpen();},120)'), 'Color dragging must debounce expensive gallery SVG preview rebuilds');
assert(js.includes('if(galleryPreviewTimer)clearTimeout(galleryPreviewTimer)'), 'Only the latest tint preview should be rendered');
assert(js.includes('function loadIconSelections()')&&js.includes('renderIconGalleryIfOpen();'), 'Startup selection loading must not eagerly render the collapsed 180-image gallery');
assert(js.includes('iconSelections[b.dataset.group]=Number(b.dataset.option);'),'Selections remain independent by service');
assert(js.includes('sameIconSelections(verified,iconSelections)'),'Selection save verification remains');
assert(html.includes('bubble_icons/gallery/atlas.js')&&html.includes('.atlas-icon-vector img'),'The same atlas is loaded and displayed in gallery');
assert(html.includes('معرض الأيقونات المصوّرة') && html.includes('180 تصميماً · 36 خدمة'),'Gallery title must reflect new assets');
assert(renderer.includes('SVG.getFromString(artwork)')&&renderer.includes('parsed.renderToCanvas(Canvas(source))'),'Android loads/rasterizes only the chosen prepared image');
assert(renderer.includes('bubble_icons/gallery/atlas.js'),'Android uses the packaged static atlas');
assert(gradle.includes('com.caverock:androidsvg-aar:1.4'),'SVG library is declared');
assert(service.includes('?: groups.firstOrNull()')&&service.includes('saved.optInt(selectedKey, 1).coerceIn(1, 5)'),'Default and saved per-service choices remain supported');
assert(service.includes('BubbleVectorIcons.render(this, iconName, option'),'Bubbles use selected gallery asset');
const sharedGroups=service.slice(service.indexOf('private fun galleryGroupsFor'),service.indexOf('/** Resolve saved category IDs'));
const loadResolver=service.slice(service.indexOf('private fun loadSelectedBubbleIcon'),service.indexOf('/** True only'));
const pickedResolver=service.slice(service.indexOf('private fun userPickedGalleryIcon'),service.indexOf('/** Live prayer timer'));
assert(sharedGroups.includes('private fun galleryGroupsFor(command: String)'), 'All gallery service keys must live in one shared resolver');
assert(loadResolver.includes('val groups = galleryGroupsFor(command)')&&pickedResolver.includes('val groups = galleryGroupsFor(command)'), 'Rendering and saved-selection detection must use the same shared service mapping');
for (const command of ['khatma','bookmark','search','favorite','notes','tasks','family','analytics','downloads','audio','themes','backup','more','about','tafsir']) {
  assert(pickedResolver.includes('"'+command+'"'), 'Saved gallery artwork must override native glyphs for '+command);
}
console.log('NOOR static icon pack passed: 180 prepared illustrations, 36 service slots × 5 designs.');
assert(service.includes('scaleType = ImageView.ScaleType.FIT_CENTER'), 'Trimmed gallery artwork must preserve its complete illustration without center-cropping details');
assert(service.includes('val inset = if (useNativeGlyph) (1.5f*d).toInt() else 0'), 'Gallery artwork must not lose tile area to unnecessary padding');
assert(service.includes('val useNativeGlyph = activeSideIconStyle >= 6 && !userPickedGalleryIcon(a.command)'), 'Native glyphs must retain their safe fit-center behavior');
assert(service.includes('BubbleVectorIcons.trimTransparent(decoded ?: Bitmap.createBitmap(96, 96, Bitmap.Config.ARGB_8888), 0.025f)'), 'Transparent margins in PNG assets must be removed before scaling');
assert(renderer.includes('internal fun trimTransparent(source: Bitmap, outerPadding: Float = 0.025f)'), 'Transparent margins in selected SVG artwork must be trimmed');
assert(renderer.includes('val fitted = trimTransparent(source, 0.025f)'), 'SVG rasterization must cache the tightly fitted artwork');
assert(renderer.includes('if (fitted !== source && !source.isRecycled) source.recycle()'), 'Uncropped SVG raster must be released after creating the fitted bitmap');
assert(renderer.includes('val previous = bitmapCache.putIfAbsent(cacheKey, fitted)'), 'Concurrent icon renders must use an atomic cache insert');
assert(renderer.includes('if (previous !== fitted && !fitted.isRecycled) fitted.recycle()'), 'Losing concurrent raster must be recycled instead of leaked');
assert(renderer.includes('var sourceBitmap: Bitmap? = null')&&renderer.includes('var fittedBitmap: Bitmap? = null')&&renderer.includes('if (fittedBitmap != null && !fittedBitmap.isRecycled) fittedBitmap.recycle()')&&renderer.includes('if (sourceBitmap != null && sourceBitmap !== fittedBitmap && !sourceBitmap.isRecycled) sourceBitmap.recycle()'), 'Partially rendered SVG bitmaps must be released if parsing, rasterization or trimming fails');
assert(renderer.includes('private const val MAX_CACHED_BITMAPS = 96')&&renderer.includes('private fun trimCache(protectedKey: String)')&&renderer.includes('trimCache(cacheKey)'), 'Tint changes must not grow the selected SVG bitmap cache without bound');
assert(renderer.includes('if (key != protectedKey) bitmapCache.remove(key)'), 'Cache eviction must preserve the just-rendered entry and avoid recycling bitmaps still referenced by views');
assert(service.includes('val prayerIconSize = (36*density).toInt()'), 'Prayer orbit icon must be enlarged consistently');
assert(service.includes('c.scale(1.12f, 1.12f, 50f, 50f)'), 'Native vector glyphs must expand around their centre to reduce empty margins');
