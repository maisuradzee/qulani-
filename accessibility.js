/* QULUP accessibility runtime — WCAG 2.2 AA support. */
(()=>{'use strict';
 const FOCUS='a[href],area[href],input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),button:not([disabled]),iframe,[tabindex]:not([tabindex="-1"]),[contenteditable="true"]';
 const activeDialogs=new Map(); let lastFocused=null;
 const visible=e=>!!(e&&e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden');
 function labelControls(root=document){
  root.querySelectorAll('input,select,textarea').forEach(el=>{
   if(el.type==='hidden'||el.hasAttribute('aria-label')||el.hasAttribute('aria-labelledby'))return;
   if(el.id&&root.querySelector('label[for="'+CSS.escape(el.id)+'"]'))return;
   const wrapping=el.closest('label'); if(wrapping)return;
   const placeholder=el.getAttribute('placeholder');
   if(placeholder)el.setAttribute('aria-label',placeholder);
   else if(el.type==='search')el.setAttribute('aria-label','ძიება');
  });
 }
 function getDialog(e){return e.matches('[role=dialog],[aria-modal=true]')?e:e.querySelector('[role=dialog],[aria-modal=true]')||e;}
 function focusables(el){return [...el.querySelectorAll(FOCUS)].filter(visible);}
 function openDialog(overlay){
  const dialog=getDialog(overlay); if(activeDialogs.has(overlay))return;
  lastFocused=document.activeElement;
  if(!dialog.hasAttribute('aria-label')&&!dialog.hasAttribute('aria-labelledby')){
   const h=dialog.querySelector('h1,h2,h3,[data-dialog-title]');
   if(h){if(!h.id)h.id='a11y-dialog-title-'+Math.random().toString(36).slice(2);dialog.setAttribute('aria-labelledby',h.id);}
   else dialog.setAttribute('aria-label','დიალოგური ფანჯარა');
  }
  dialog.setAttribute('role','dialog');dialog.setAttribute('aria-modal','true');
  const bg=[...document.body.children].filter(n=>n!==overlay&&!n.contains(overlay)&&!n.matches('script,style,link'));
  bg.forEach(n=>{if(!n.hasAttribute('data-a11y-old-inert'))n.setAttribute('data-a11y-old-inert',n.inert?'1':'0');n.inert=true;});
  activeDialogs.set(overlay,{dialog,bg});
  const f=focusables(dialog);(f[0]||dialog).focus?.({preventScroll:true});
  if(!f.length&&!dialog.hasAttribute('tabindex'))dialog.setAttribute('tabindex','-1');
 }
 function closeDialog(overlay){
  const data=activeDialogs.get(overlay);if(!data)return;
  data.bg.forEach(n=>{const old=n.getAttribute('data-a11y-old-inert');n.inert=old==='1';n.removeAttribute('data-a11y-old-inert');});
  activeDialogs.delete(overlay);
  if(lastFocused&&document.contains(lastFocused))lastFocused.focus({preventScroll:true});
  lastFocused=null;
 }
 function isOpen(el){
  const cs=getComputedStyle(el);
  return cs.display!=='none'&&cs.visibility!=='hidden'&&!el.hidden&&
   (el.classList.contains('open')||el.classList.contains('is-open')||el.classList.contains('show')||
    el.classList.contains('active')||el.getAttribute('aria-hidden')==='false'||el.matches(':popover-open')||
    (el.classList.contains('overlay')&&cs.opacity!=='0'));
 }
 function scan(){
  labelControls();
  document.querySelectorAll('[role=dialog],[aria-modal=true],.modal-overlay,.q22-overlay,.overlay').forEach(el=>{
   if(isOpen(el))openDialog(el);else closeDialog(el);
  });
 }
 document.addEventListener('keydown',e=>{
  const top=[...activeDialogs.entries()].at(-1);if(!top)return;
  const [overlay,{dialog}]=top;
  if(e.key==='Escape'){const close=overlay.querySelector('[aria-label="დახურვა"],.close,.q22-close,.modal-close,button[onclick*="Close"]');if(close){e.preventDefault();close.click();}return;}
  if(e.key!=='Tab')return;
  const f=focusables(dialog);if(!f.length){e.preventDefault();dialog.focus();return;}
  const first=f[0],last=f[f.length-1];
  if(e.shiftKey&&(document.activeElement===first||!dialog.contains(document.activeElement))){e.preventDefault();last.focus();}
  else if(!e.shiftKey&&(document.activeElement===last||!dialog.contains(document.activeElement))){e.preventDefault();first.focus();}
 });
 const obs=new MutationObserver(()=>scan());
 function init(){
  document.querySelectorAll('.brand[role=button]').forEach(el=>{
   el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();el.click();}});
  });
  const toast=document.getElementById('toast');
  if(toast){toast.setAttribute('role','status');toast.setAttribute('aria-live','polite');toast.setAttribute('aria-atomic','true');}
  const results=document.getElementById('q22SearchResults');
  if(results){results.setAttribute('role','region');results.setAttribute('aria-live','polite');results.setAttribute('aria-label','ძიების შედეგები');}
  const search=document.getElementById('q22SearchInput');
  if(search&&!search.hasAttribute('aria-label'))search.setAttribute('aria-label','დავალებებისა და საჩუქრების ძიება');
  const partner=document.getElementById('qPartnerDetailOverlay');
  if(partner){const d=partner.querySelector('.modal-content');if(d){d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-labelledby','qPartnerDetailTitle');}}
  labelControls();scan();obs.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['class','style','hidden','aria-hidden','open']});
  window.addEventListener('pageshow',scan);
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
 window.QULUP_A11Y={rescan:scan};
})();