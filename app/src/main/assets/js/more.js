/* Navigation glue: "More" grid, back links, Hijri date, floating-button behaviour, row toggles. */
(function(){
  'use strict';
  var A=window.ALI,$=function(s){return document.querySelector(s)};
  if(!A)return;
  // Capture navigation taps before feature-level handlers can swallow them.
  // This is especially important inside Android's WebView and floating-bubble entry points.
  function navigate(id){
    id=String(id||'').trim();
    var target=id&&document.getElementById(id);
    if(!target){id='more';target=document.getElementById('more')}
    if(typeof A.tab==='function')A.tab(id);
    else if(target){
      document.querySelectorAll('.view').forEach(function(v){v.classList.toggle('active',v===target)});
      document.body.setAttribute('data-view',id);
      try{window.scrollTo(0,0)}catch(_){}
    }
    return !!target;
  }
  window.NOORNavigateTo=navigate;
  document.addEventListener('click',function(event){
    var node=event.target&&event.target.closest?event.target.closest(
      '.more-card[data-go],#openBubbleCustomization,.back-link,#openSettings,#openMore,[data-noor-tab]'
    ):null;
    if(!node)return;
    var id=node.getAttribute('data-go')||node.getAttribute('data-noor-tab');
    if(node.id==='openBubbleCustomization')id='bubbleCustomize';
    else if(node.id==='openSettings')id='settings';
    else if(node.id==='openMore'||node.classList.contains('back-link'))id='more';
    if(!id)return;
    event.preventDefault();
    event.stopImmediatePropagation();
    navigate(id);
  },true);
  document.querySelectorAll('.more-card[data-go]').forEach(function(b){b.onclick=function(){navigate(b.dataset.go)}});
  var os=$('#openSettings');if(os)os.onclick=function(){A.tab('settings')};
  var om=$('#openMore');if(om)om.onclick=function(){A.tab('more')};
  var bc=$('#openBubbleCustomization');if(bc)bc.onclick=function(){A.tab('bubbleCustomize')};
  ['adhkar','quran','qibla','worship','calendar','content','report','focustimer','assistant','behavior','settings','bubbleCustomize'].forEach(function(id){
    var v=document.getElementById(id);if(!v)return;
    var b=document.createElement('button');b.type='button';b.className='back-link';b.textContent='‹ المزيد';b.onclick=function(){A.tab('more')};
    v.insertBefore(b,v.firstChild);
  });
  var d=$('#date');
  if(d&&window.ALI_HIJRI){var h=ALI_HIJRI.text(new Date());if(h&&!d.dataset.h){d.dataset.h='1';d.textContent=d.textContent+' · '+h}}
  document.addEventListener('click',function(e){
    var row=e.target.closest&&e.target.closest('.toggle-row');
    if(!row||e.target.closest('input,button,a,select,label,textarea'))return;
    var i=row.querySelector('input[type=checkbox]');if(i&&!i.disabled)i.click();
  });
  var lastY=0;
  window.addEventListener('scroll',function(){
    var f=$('#alislahFloat');if(!f)return;var y=window.scrollY||0;
    if(y>lastY+8&&y>120)f.classList.add('fab-hide');else if(y<lastY-8)f.classList.remove('fab-hide');
    lastY=y;
  },{passive:true});
  document.addEventListener('alislah:tab',function(){var f=$('#alislahFloat');if(f)f.classList.remove('fab-hide')});
})();
