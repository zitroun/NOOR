/* NOOR — extra Warsh tajweed rules, Dar al-Maarifa-style palette and per-rule toggles.
   Works on top of Quran Tajweed Engine (MIT) and the KFGQPC Warsh text. Automatic colouring: needs expert review. */
(function(){'use strict';
// [id, label, group, defaultOn, light, dark, editions(h=hafs,w=warsh)]
var C=[
['maddNatural','مد طبيعي (حركتان)','m',1,'#e0a800','#ffd23f','hw'],['maddNaturalMiniature','مد طبيعي صغير','m',1,'#a07c00','#b5a642','hw'],
['maddSukoon','مد عارض للسكون','m',1,'#d4500c','#ff7a3d','hw'],['madd_leen','مد اللين','m',1,'#f28c1c','#ffa24a','w'],
['maddSeparated','مد منفصل','m',1,'#f0455f','#ff7388','hw'],['maddConnected','مد متصل','m',1,'#e5198a','#ff5cb3','hw'],
['silah_meem','صلة ميم الجمع','m',1,'#bf3fc4','#e080ea','w'],['maddNecessary','مد لازم','m',1,'#8e0f4d','#d63a86','hw'],
['idghamGhunnah','إدغام بغنة','n',1,'#0b9f55','#34d98a','hw'],['generalGhunnah','غنة','n',1,'#55b82a','#8fe05a','hw'],
['ikhfaaLight','إخفاء (مرقق)','n',1,'#12a69a','#4fe0d0','hw'],['ikhfaaHeavy','إخفاء (مفخم)','n',1,'#0b6b3f','#2fa86a','hw'],
['iqlaab','إقلاب','n',1,'#b7c92a','#dcec5e','hw'],
['tafkhim','تفخيم','b',1,'#0b6aa2','#4aa8e8','hw'],['lam_mughallazah','اللام المغلظة','b',1,'#3b4fc9','#8da0ff','w'],['qalqalah','قلقلة','b',1,'#19b0f0','#7fd8ff','hw'],
['raa_muraqqaqah','ترقيق الراء','r',1,'#000000','#ffffff','w'],['izhar','إظهار (حلقي وشفوي)','r',1,'#0d2a73','#9ec5ff','w'],
['idghamMutamathilayn','إدغام المتماثلين','r',1,'#0b4a3a','#b8f0d8','w'],['maddIwad','مد العوض','r',1,'#5a2a0a','#ffd9b3','w'],['madd_badal','مد البدل','r',1,'#3a0f5c','#e3c7ff','w'],
['idghamBilaGhunnah','إدغام بلا غنة','s',1,'#7d8494','#6f778c','hw'],['idgham','إدغام (ورش)','s',1,'#7d8494','#6f778c','w'],
['lamShamsiyyah','اللام الشمسية','s',1,'#a3a8b3','#8c93a6','w'],['lamShamsiyah','لام شمسية','s',1,'#a3a8b3','#8c93a6','h'],
['alifTafriq','ألف التفريق (واو الجماعة)','s',1,'#b8a99a','#b3a592','w'],['droppedLetter','حرف غير منطوق','s',1,'#b8a99a','#b3a592','h'],
['idghamMutajanisayn','إدغام المتجانسين','s',1,'#8fa3ad','#7fa0ad','w'],['idghamMutaqaribayn','إدغام المتقاربين','s',1,'#b0a3c0','#a79bc2','w'],
['hamzatWasl','همزة الوصل في «أل» (عند الوصل)','s',0,'#c4c8d0','#5f6680','w'],['hamzatWaslSilent','همزة وصل','s',1,'#c4c8d0','#5f6680','h'],
['khilaf_harf','الحرف المخالف لحفص','w',1,'#8e3fc7','#c49cf5','w'],['taqlil','التقليل','w',1,'#8a3f26','#d99a7a','w']];
var G=[['m','المدود (الأحمر بتدرجاته)'],['n','الغنّة (الأخضر)'],['b','التفخيم والقلقلة (الأزرق)'],['r','الأسود: ترقيق وإظهار وعوض وبدل'],['s','ما لا يُلفظ (الرمادي)'],['w','مواضع خاصة بورش']];
var WARSH_ONLY=['khilaf_harf','idgham','taqlil','madd_badal','raa_muraqqaqah','lam_mughallazah','madd_leen','silah_meem'];
var KEY='noor_quran_tj_v2',KUL='noor_quran_tj_ul_v1',ON={},LABEL={};
C.forEach(function(c){ON[c[0]]=!!c[3];LABEL[c[0]]=c[1]});
try{var s=JSON.parse(localStorage.getItem(KEY)||'null');if(s)for(var k in s)if(k in ON)ON[k]=!!s[k]}catch(_){}
function save(){try{localStorage.setItem(KEY,JSON.stringify(ON))}catch(_){}}
function ensureEnabled(){var any=false;for(var k in ON)if(ON[k]){any=true;break}if(!any){C.forEach(function(c){ON[c[0]]=true});save()}return any||C.length>0}
function ul(){try{return localStorage.getItem(KUL)==='1'}catch(_){return false}}
function setUl(v){try{localStorage.setItem(KUL,v?'1':'0')}catch(_){}}
function inEd(c,ed){return c[6].indexOf(ed==='warsh'?'w':'h')>=0}
function legendHtml(ed){if(ed==='qte'){return '<div class="qtj-presets"><button type="button" data-qtj-preset="all">الكل</button><button type="button" data-qtj-preset="none">بلا تلوين</button></div><h4>أحكام ورش — QTE</h4><div class="qtj-grid">'+C.filter(function(rule){return WARSH_ONLY.indexOf(rule[0])>=0}).map(function(rule){return '<button type="button" class="qtj-chip" data-qtj="'+rule[0]+'" aria-pressed="'+ON[rule[0]]+'"><i style="background:var(--k-'+rule[0]+')"></i>'+rule[1]+'</button>'}).join('')+'</div>'}ed=ed==='warsh'?'warsh':'hafs';
 var h='<div class="qtj-presets"><button type="button" data-qtj-preset="all">الكل</button>'+(ed==='warsh'?'<button type="button" data-qtj-preset="warsh">أحكام ورش فقط</button>':'')+'<button type="button" data-qtj-preset="none">بلا تلوين</button><button type="button" data-qtj-ul="1" aria-pressed="'+ul()+'">تسطير</button></div>';
 G.forEach(function(g){var it=C.filter(function(c){return c[2]===g[0]&&inEd(c,ed)});if(!it.length)return;
  h+='<h4>'+g[1]+'</h4><div class="qtj-grid">'+it.map(function(c){return '<button type="button" class="qtj-chip" data-qtj="'+c[0]+'" aria-pressed="'+ON[c[0]]+'"><i style="background:var(--k-'+c[0]+')"></i>'+c[1]+'</button>'}).join('')+'</div>'});
 return h}
var THROAT={};'ءأإؤئهعحغخ'.split('').forEach(function(c){THROAT[c]=1});
function apply(text,m,clusters){
 var re=/\s+|[^\s]+/gu,mt,L=[],w=0;
 while((mt=re.exec(text))){var tk=mt[0];if(/^\s+$/u.test(tk)||/^[\u0660-\u0669\u06f0-\u06f9\d]+$/u.test(tk))continue;var cur=0;
  clusters(tk).forEach(function(c){if(c.letter)L.push({t:c.text,s:mt.index+cur,w:w});cur+=c.text.length});w++}
 var lw=w-1;
 function paint(c,cat,force){var allowed=false;for(var z=0;z<C.length;z++)if(C[z][0]===cat&&inEd(C[z],'warsh')){allowed=true;break}if(!allowed||!ON[cat])return;for(var p=c.s;p<c.s+c.t.length;p++){var current=m[p];if(!current)m[p]=[cat];else{if(!Array.isArray(current))current=m[p]=[current];if(current.indexOf(cat)<0)current.push(cat)}}}
 for(var i=0;i<L.length;i++){var c=L[i],nx=L[i+1],b=c.t.charAt(0),nb=nx?nx.t.charAt(0):'',sk=/[\u0652\u06e1]/.test(c.t)&&c.t.indexOf('\u0651')<0,tw=/[\u064b-\u064d\u08f0-\u08f2]/.test(c.t);
  if(nx&&((b==='ن'&&sk&&THROAT[nb])||(b==='م'&&sk&&nb!=='ب'&&nb!=='م')||(tw&&THROAT[nb]))){paint(c,'izhar');if(tw&&b==='ا'&&i>0&&L[i-1].w===c.w)paint(L[i-1],'izhar')}
  if(c.w===lw&&(!nx||nx.w!==c.w)&&b==='ا'&&c.t.indexOf('\u064b')>=0)paint(c,'maddIwad',true);
  if(b==='ا'&&L[i-1]&&L[i-1].w===c.w&&L[i-1].t.charAt(0)==='و'&&c.t.indexOf('\u0652')>=0&&(!nx||nx.w!==c.w))paint(c,'alifTafriq');
  if(nx&&nx.w===c.w&&(b==='ا'||b==='ٱ')&&nb==='ل'&& !/[\u0652\u06e1]/.test(nx.t)&&L[i+2]&&L[i+2].w===c.w&&L[i+2].t.indexOf('\u0651')>=0&&'تثدذرزسشصضطظلن'.indexOf(L[i+2].t.charAt(0))>=0)paint(nx,'lamShamsiyyah');
  if(b==='ا'&&c.t.indexOf('\u06ec')>=0&&(c.w>0||(i>0&&L[i-1].w===c.w)))paint(c,'hamzatWasl');
  if(nx&&nx.t.indexOf('\u0651')>=0&&!/[\u064b-\u0652\u06e1\u0670\u08f0-\u08f2]/.test(c.t)&&!(b==='ل'&&L[i-1]&&L[i-1].w===c.w&&(L[i-1].t.charAt(0)==='ا'||L[i-1].t.charAt(0)==='ٱ'))){
   var pr=b+nb;
   if(b===nb&&'نموياا'.indexOf(b)<0)paint(c,'idghamMutamathilayn');
   else if(['تد','تط','دت','طت','ذظ','ثذ','بم'].indexOf(pr)>=0)paint(c,'idghamMutajanisayn');
   else if(pr==='لر'||pr==='قك')paint(c,'idghamMutaqaribayn')}}
}
function css(){var L='',D='',R='';
 C.forEach(function(c){L+='--k-'+c[0]+':'+c[4]+';';D+='--k-'+c[0]+':'+c[5]+';';R+='#quranReader.quran-palette-given .quran-tajweed.quran-tajweed-'+c[0]+'{color:var(--k-'+c[0]+')!important;-webkit-text-fill-color:var(--k-'+c[0]+')!important}'});
 var st=document.createElement('style');st.id='noorTajweedExtraCss';
 st.textContent='#quranReader{'+L+'}#quranReader.quran-dark,#quranReader.quran-theme-night{'+D+'}'+R;document.head.appendChild(st)}
css();
window.NOOR_TAJWEED_EXTRA={labels:LABEL,isOn:function(r){return r in ON?ON[r]:true},
 toggle:function(r){if(r in ON){ON[r]=!ON[r];save()}},
 preset:function(p){C.forEach(function(c){ON[c[0]]=p==='all'?true:p==='none'?false:WARSH_ONLY.indexOf(c[0])>=0});save()},
 ul:ul,setUl:setUl,legendHtml:legendHtml,apply:apply,ensureEnabled:ensureEnabled,colorVar:function(r){return C.some(function(c){return c[0]===r})?'var(--k-'+r+')':null}};
})();