/* NOOR side-bubble appearance picker: 17 presets synchronized with Android. */
(function () {
  'use strict';
  var names=['الكلاسيكي','الإسلامي','الطبيعة','الليلي','المتدرج','الذهبي','الخطوط الملكية','العصري','الزجاج الملوّن','الفجر','الزجاج الشفاف','السداسي','نجمة الرُّبع','المربع الناعم','الرمال','الشفق','الإطار الواضح'];
  var palettes=[['#2b8f78','#fff','#fff'],['#07533d','#efc55c','#f5d375'],['#e8f8ed','#75be89','#238452'],['#0d1836','#40cdff','#74e2ff'],['#694ceb','#fff','#fff'],['#18140c','#e1b143','#f6c75b'],['#1c233d','#ffd370','#fff'],['#ebf8f5','#13997e','#1c2f45'],['#fff5e0','#ffb24a','#1c2f45'],['#e25078','#ffd6aa','#fff'],['#0f172a','#fff','#fff'],['#085c48','#efc55c','#fff'],['#0a4e3c','#efc55c','#fff'],['#dcefe3','#96c8aa','#125c48'],['#deaa50','#b8802c','#583812'],['#6234a8','#78e6d6','#baffeb'],['#061816','#fff','#fff']];
  var host,select;
  function sync(){if(!host||!select)return;Array.prototype.forEach.call(host.querySelectorAll('[data-bubble-style]'),function(b){var on=b.getAttribute('data-bubble-style')===String(select.value);b.classList.toggle('selected',on);b.setAttribute('aria-checked',on?'true':'false')})}
  function init(){
    select=document.getElementById('bubbleSideIconStyle');if(!select||document.getElementById('noorBubbleStylePicker'))return;
    host=document.createElement('div');host.id='noorBubbleStylePicker';host.className='noor-bubble-style-picker';host.setAttribute('role','radiogroup');host.setAttribute('aria-label','اختر شكل ولون الفقاعات الجانبية');
    host.innerHTML='<div class="noor-bubble-style-heading"><strong>معاينة أنماط الفقاعات</strong><span>17 نمطًا</span></div><div class="noor-bubble-style-grid">'+names.map(function(n,i){var p=palettes[i];return '<button type="button" class="noor-bubble-style" role="radio" aria-checked="false" data-bubble-style="'+i+'"><span class="noor-bubble-preview shape-'+i+'" style="--bubble-fill:'+p[0]+';--bubble-line:'+p[1]+';--bubble-icon:'+p[2]+'"><span>✦</span></span><span class="noor-bubble-style-name">'+n+'</span></button>'}).join('')+'</div>';
    var field=select.closest?select.closest('.field'):select.parentNode;if(field&&field.parentNode)field.parentNode.insertBefore(host,field.nextSibling);
    host.addEventListener('click',function(e){var b=e.target.closest?e.target.closest('[data-bubble-style]'):null;if(!b)return;select.value=b.getAttribute('data-bubble-style');select.dispatchEvent(new Event('change',{bubbles:true}));sync()});
    select.addEventListener('change',sync);sync();
  }
  window.NOORBubbleStyles={sync:sync,count:names.length};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();