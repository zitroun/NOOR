const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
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

assert(main.includes("$$('.tab').forEach"),'tab collection must use querySelectorAll, not querySelector');
assert(main.includes("const views=$$('.view');"),'view collection must use querySelectorAll, not querySelector');

const routerStart=main.indexOf('function applyTabState(n){');
const routerEnd=main.indexOf('\nfunction tab(n)',routerStart);
assert(routerStart>=0&&routerEnd>routerStart,'canonical applyTabState function must be extractable for execution');
const routerSource=main.slice(routerStart,routerEnd)+'\nthis.__applyTabState=applyTabState;';
function makeClassList(initial=[]){
 const values=new Set(initial);
 return {contains:x=>values.has(x),toggle:(x,on)=>{if(on)values.add(x);else values.delete(x)},add:x=>values.add(x),remove:x=>values.delete(x)};
}
const viewIds=['more','prayer','adhkar','quran','worship','calendar','qibla','assistant','settings','bubbleCustomize','behavior','content','dashboard','report','tasks','habits'];
const views=viewIds.map(id=>({id,classList:makeClassList(id==='more'?['active']:[]),style:{removeProperty(){}},dataset:{},setAttribute(){},removeAttribute(){}}));
const tabs=['prayer','adhkar','worship','calendar','qibla','assistant','more'].map(id=>({dataset:{tab:id},classList:makeClassList(),setAttribute(){},removeAttribute(){}}));
const byId=new Map(views.map(v=>[v.id,v]));
const documentStub={
 getElementById:id=>byId.get(id)||null,
 querySelectorAll:selector=>selector==='.tab'?tabs:selector==='.view'?views:[],
 body:{dataset:{}},
 dispatchEvent(){},
 createElement(){return {style:{},className:'',textContent:'',id:'',classList:makeClassList(),setAttribute(){},removeAttribute(){}}},
};
const context={document:documentStub,window:{scrollTo(){}},PRIMARY:['prayer','adhkar','worship','calendar','qibla','assistant'],$:()=>null,$$:selector=>documentStub.querySelectorAll(selector),renderNative(){},CustomEvent:function(type,init){this.type=type;this.detail=init&&init.detail}};
vm.runInNewContext(routerSource,context);
for(const id of ['prayer','adhkar','quran','settings','bubbleCustomize','more']){
 const result=context.__applyTabState(id);
 assert.equal(result,id,'router must return requested view '+id);
 assert.equal(views.filter(v=>v.classList.contains('active')).length,1,'exactly one view must be active after navigating to '+id);
 assert.equal(byId.get(id).classList.contains('active'),true,'requested view must be active: '+id);
 assert.equal(documentStub.body.dataset.view,id,'body view state must match '+id);
}
console.log('NOOR navigation runtime regression PASS: repeated navigation activates only the requested view.');
