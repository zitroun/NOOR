/* Dar Al-Ma'arifah Warsh 28-rule colour key.
 * Taxonomy: official Al-Muneer 28-sector wheel.
 * Swatches: sampled from the printed Warsh PDF colour key; RGB values are approximate screen samples.
 * The reader uses this wheel as the visible palette for automatic engine-assisted marks; the 70-span publisher atlas remains the exact visual-validation subset.
 */
(function(){
 'use strict';
 var colors={
  madd_6_lazim:{label:'مد 6 حركات لزوماً',color:'#E00070'},
  madd_wajib_4_5:{label:'مد واجب 4 أو 5 حركات',color:'#E00070'},
  madd_2_4_6_jaiz:{label:'مد 2 أو 4 أو 6 جوازاً',color:'#E08000'},
  madd_2:{label:'مد حركتان',color:'#D0B000'},
  ikhfa_ghunna:{label:'إخفاء ومواقع الغنة (حركتان)',color:'#00A050'},
  idgham_silent:{label:'إدغام، وما لا يلفظ',color:'#A0A0A0'},
  tafkhim:{label:'تفخيم',color:'#006090'},
  qalqalah:{label:'قلقلة',color:'#00A0E0'},
  default_ink:{label:'لون الحبر الأصلي',color:'#171717'}
 };
 var rules=[
  ['wheel01','مد اللين','madd_2_4_6_jaiz'],
  ['wheel02','مد العارض للسكون','madd_2_4_6_jaiz'],
  ['wheel03','مد الصلة الكبرى','madd_wajib_4_5'],
  ['wheel04','المد الواجب المنفصل (اختيار الشاطبي)','madd_wajib_4_5'],
  ['wheel05','المد الواجب المتصل','madd_wajib_4_5'],
  ['wheel06','مد الفرق','madd_6_lazim'],
  ['wheel07','المد اللازم الحرفي','madd_6_lazim'],
  ['wheel08','المد اللازم الكلمي المثقل','madd_6_lazim'],
  ['wheel09','مد الصلة الصغرى','madd_2'],
  ['wheel10','الألف الخنجرية','madd_2'],
  ['wheel11','اللام الشمسية','idgham_silent'],
  ['wheel12','ألف التفريق (الجماعة)','idgham_silent'],
  ['wheel13','همزة الوصل','idgham_silent'],
  ['wheel14','اللام القمرية','default_ink'],
  ['wheel15','الإدغام الكامل (بلا غنة)','idgham_silent'],
  ['wheel16','الإدغام المتجانس','idgham_silent'],
  ['wheel17','الإدغام المتقارب','idgham_silent'],
  ['wheel18','الإقلاب','ikhfa_ghunna'],
  ['wheel19','غنة الإخفاء','ikhfa_ghunna'],
  ['wheel20','النون المشددة','ikhfa_ghunna'],
  ['wheel21','الميم المشددة','ikhfa_ghunna'],
  ['wheel22','الإدغام بغنة','ikhfa_ghunna'],
  ['wheel23','الإدغام المتماثل','default_ink'],
  ['wheel24','القلقلة','qalqalah'],
  ['wheel25','التفخيم','tafkhim'],
  ['wheel26','ترقيق الراء','default_ink'],
  ['wheel27','الإظهار','default_ink'],
  ['wheel28','مد البدل','default_ink']
 ].map(function(r,i){return {id:r[0],order:i+1,name:r[1],colorKey:r[2],color:colors[r[2]].color,colorLabel:colors[r[2]].label}});
 window.NOOR_DAR_ALMAARIFAH_WARSH_CATALOG={
  schema:'noor.dar-almaarifah.warsh-28-rule-catalog.v1',
  source:'https://almuneerquran.com/wp-content/uploads/2024/12/TheColorCircule.jpg',
  printedPages:604,pdfPages:606,preliminaryPdfPages:2,
  colors:colors,rules:rules,
  occurrenceMapStatus:'verified-subset-plus-automatic-engine-fallback',
  verifiedLetterSpans:70,
  automaticFallback:'Quran Tajweed Engine + Warsh-specific annotations mapped to the Dar al-Ma\'arifah 28-rule color wheel; automatic locations are not publisher-glyph verified.',
  note:'The 70 publisher-atlas glyph spans remain the exact visually verified subset. Uncovered letters now receive a clearly identified automatic fallback using the same Dar color families, so the selected Dar palette is visible throughout the mushaf while exact publisher mapping can continue independently.'
 };
})();
