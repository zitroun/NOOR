const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../app/src/main/assets/index.html'),'utf8');
const nav=fs.readFileSync(path.join(__dirname,'../app/src/main/assets/js/more.js'),'utf8');
const main=fs.readFileSync(path.join(__dirname,'../app/src/main/assets/js/main.js'),'utf8');
assert(html.includes('<script src="js/more.js"></script>'),'navigation glue must be loaded');
assert(nav.includes("document.addEventListener('click'"),'navigation must use delegated capture-phase clicks');
assert(nav.includes("'.more-card[data-go],#openBubbleCustomization,.back-link,#openSettings,#openMore,[data-noor-tab]'"),'all More and bubble navigation entry points must be covered');
assert(nav.includes('window.NOORNavigateTo=navigate'),'native/bubble entry points must have a stable navigation bridge');
assert(nav.includes("document.querySelectorAll('.view').forEach"),'fallback navigation must activate exactly the requested view');
assert(main.includes('function applyTabState(n)'),'main tab router must remain the canonical navigation path');
assert(main.includes("v.style.removeProperty('display')"),'tab changes must clear stale inline display overrides left by native overlay windows');
assert(main.includes("v.classList.toggle('active',v.id===n)"),'tab changes must deactivate every old view before activating the target');
for(const id of ['prayer','adhkar','quran','worship','calendar','qibla','zakat','assistant','content','settings','bubbleCustomize']){
 assert(html.includes('id="'+id+'"'), 'target view must exist: '+id);
}
console.log('NOOR navigation regression PASS: More cards, back links, settings, customization and bubble navigation route to views.');
