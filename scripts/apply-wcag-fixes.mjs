import fs from "node:fs";

const path = "index.html";
let html = fs.readFileSync(path, "utf8");
const changes = [];

function replaceOnce(from, to, label) {
  const count = html.split(from).length - 1;
  if (count !== 1) {
    throw new Error(label + ": expected exactly one match, found " + count);
  }
  html = html.replace(from, to);
  changes.push(label);
}

replaceOnce(
  '<input class="q22-search-input" id="q22SearchInput" type="search"',
  '<input class="q22-search-input" id="q22SearchInput" type="search" aria-label="სწრაფი ძიება"',
  "label quick search"
);
replaceOnce(
  '<label style="display:block;margin-top:14px">შესრულების ფოტო</label><input id="qBusinessProofFile" type="file" accept="image/jpeg,image/png,image/webp"><label style="display:block;margin-top:12px">აღწერა / კომენტარი</label><textarea id="qBusinessProofDescription"',
  '<label for="qBusinessProofFile" style="display:block;margin-top:14px">შესრულების ფოტო</label><input id="qBusinessProofFile" type="file" accept="image/jpeg,image/png,image/webp"><label for="qBusinessProofDescription" style="display:block;margin-top:12px">აღწერა / კომენტარი</label><textarea id="qBusinessProofDescription"',
  "associate business proof labels"
);

for (const [from, to, label] of [
  ['<input data-welcome-field="title"', '<input aria-label="სლაიდის სათაური" data-welcome-field="title"', "label welcome slide title"],
  ['<input data-welcome-field="subtitle"', '<input aria-label="სლაიდის ქვესათაური" data-welcome-field="subtitle"', "label welcome slide subtitle"],
  ['<textarea data-welcome-field="description"', '<textarea aria-label="სლაიდის აღწერა" data-welcome-field="description"', "label welcome slide description"],
  ['<input data-welcome-field="image_url"', '<input aria-label="სლაიდის ფონის ფოტოს HTTPS ბმული" data-welcome-field="image_url"', "label welcome slide image URL"],
  ['<input data-banner="title" data-i="\${i}"', '<input aria-label="სლაიდი \${i+1}: სათაური" data-banner="title" data-i="\${i}"', "label banner title"],
  ['<input data-banner="subtitle" data-i="\${i}"', '<input aria-label="სლაიდი \${i+1}: მეორე ხაზი" data-banner="subtitle" data-i="\${i}"', "label banner subtitle"],
  ['<textarea data-banner="description" data-i="\${i}"', '<textarea aria-label="სლაიდი \${i+1}: აღწერა" data-banner="description" data-i="\${i}"', "label banner description"],
  ['<input data-banner="button_text" data-i="\${i}"', '<input aria-label="სლაიდი \${i+1}: ღილაკის წარწერა" data-banner="button_text" data-i="\${i}"', "label banner button text"],
  ['<select data-banner="button_page" data-i="\${i}"', '<select aria-label="სლაიდი \${i+1}: ღილაკის მოქმედება" data-banner="button_page" data-i="\${i}"', "label banner action"],
  ['<input data-banner="image_url" data-i="\${i}"', '<input aria-label="სლაიდი \${i+1}: ფოტოს HTTPS ბმული" data-banner="image_url" data-i="\${i}"', "label banner image URL"]
]) {
  replaceOnce(from, to, label);
}

replaceOnce(
  "const o=document.createElement('div');o.id='qBusinessSubmitOverlay';o.style.cssText='position:fixed;inset:0;background:#061426bb;z-index:100000;display:grid;place-items:center;padding:16px';",
  "const o=document.createElement('div');o.id='qBusinessSubmitOverlay';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-labelledby','qBusinessSubmitTitle');o.tabIndex=-1;o.style.cssText='position:fixed;inset:0;background:#061426bb;z-index:100000;display:grid;place-items:center;padding:16px';",
  "add business submission dialog semantics"
);
replaceOnce(
  "<button onclick=\\\"document.getElementById('qBusinessSubmitOverlay')?.remove()\\\" style=\\\"float:right\\\">✕</button><h2>შესრულების გაგზავნა</h2>",
  "<button type=\\\"button\\\" aria-label=\\\"დახურვა\\\" onclick=\\\"document.getElementById('qBusinessSubmitOverlay')?.remove()\\\" style=\\\"float:right\\\">✕</button><h2 id=\\\"qBusinessSubmitTitle\\\">შესრულების გაგზავნა</h2>",
  "name business close button and dialog heading"
);

replaceOnce(
  'button:focus-visible,input:focus-visible,textarea:focus-visible,select:focus-visible{outline:3px solid #8dc5ff;outline-offset:2px}',
  'button:focus-visible,input:focus-visible,textarea:focus-visible,select:focus-visible,a:focus-visible,[tabindex]:focus-visible{outline:3px solid #8dc5ff;outline-offset:2px}',
  "visible focus on links and tabindex controls"
);
replaceOnce(
  'document.addEventListener("keydown",e=>{if(e.key==="Escape")document.querySelectorAll(".overlay.open").forEach(o=>closeModal(o.id))});',
  'document.addEventListener("keydown",e=>{if(e.key==="Escape"){const openOverlays=[...document.querySelectorAll(".overlay.open")];const top=openOverlays.at(-1);if(top)closeModal(top.id)}});',
  "close only topmost standard modal"
);

const focusManager = [
'<script id="q-wcag-dialog-focus">',
'(function(){',
"  const selector='[role=\"dialog\"][aria-modal=\"true\"]';",
'  let activeDialog=null;',
'  let returnFocus=null;',
'  const lastFocus=new WeakMap();',
"  const isVisible=el=>!!el&&el.isConnected&&el.getClientRects().length>0&&getComputedStyle(el).visibility!=='hidden';",
'  const visibleDialogs=()=>[...document.querySelectorAll(selector)].filter(isVisible);',
"  const focusables=dialog=>[...dialog.querySelectorAll('a[href],area[href],button:not([disabled]),input:not([disabled]):not([type=\"hidden\"]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex=\"-1\"])')]",
"    .filter(el=>isVisible(el)&&!el.closest('[aria-hidden=\"true\"]')&&!el.closest('[inert]'));",
'  function focusDialog(dialog){',
"    const labelId=dialog.getAttribute('aria-labelledby');",
'    const label=labelId?document.getElementById(labelId):null;',
'    const target=label&&dialog.contains(label)?label:dialog;',
"    if(!target.hasAttribute('tabindex'))target.setAttribute('tabindex','-1');",
'    target.focus({preventScroll:true});',
'  }',
'  function sync(){',
'    const stack=visibleDialogs();',
'    const next=stack.at(-1)||null;',
'    if(next===activeDialog)return;',
'    if(activeDialog)lastFocus.set(activeDialog,document.activeElement);',
'    if(!activeDialog&&next)returnFocus=document.activeElement instanceof HTMLElement?document.activeElement:null;',
'    activeDialog=next;',
'    if(next){',
'      const previous=lastFocus.get(next);',
'      requestAnimationFrame(()=>{',
'        if(activeDialog!==next)return;',
'        if(previous&&previous.isConnected&&next.contains(previous))previous.focus({preventScroll:true});',
'        else focusDialog(next);',
'      });',
'    }else if(returnFocus&&returnFocus.isConnected&&!returnFocus.disabled){',
'      const target=returnFocus;returnFocus=null;',
'      requestAnimationFrame(()=>target.focus({preventScroll:true}));',
'    }else returnFocus=null;',
'  }',
"  document.addEventListener('keydown',event=>{",
'    sync();',
'    const dialog=activeDialog;',
'    if(!dialog)return;',
"    if(event.key==='Escape'){",
'      event.preventDefault();event.stopPropagation();event.stopImmediatePropagation();',
"      const customRoot=dialog.closest('#qEditTaskRequirementsOverlay,#qBusinessSubmitOverlay');",
"      const standard=dialog.closest('.overlay.open');",
"      const utility=dialog.closest('.q22-overlay.is-open');",
"      if(standard&&typeof window.closeModal==='function')window.closeModal(standard.id);",
"      else if(utility&&typeof window.q22CloseOverlay==='function')window.q22CloseOverlay(utility.id);",
'      else if(customRoot)customRoot.remove();',
'      else dialog.remove();',
'      return;',
'    }',
"    if(event.key!=='Tab')return;",
'    const items=focusables(dialog);',
'    if(!items.length){event.preventDefault();focusDialog(dialog);return;}',
'    const first=items[0],last=items[items.length-1];',
'    if(event.shiftKey&&(document.activeElement===first||!dialog.contains(document.activeElement))){',
'      event.preventDefault();last.focus();',
'    }else if(!event.shiftKey&&document.activeElement===last){',
'      event.preventDefault();first.focus();',
'    }',
'  },true);',
"  document.addEventListener('focusin',event=>{",
'    if(!activeDialog||activeDialog.contains(event.target))return;',
'    const items=focusables(activeDialog);',
'    (items[0]||activeDialog).focus({preventScroll:true});',
'  },true);',
'  const observer=new MutationObserver(sync);',
"  observer.observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['class','style','hidden','aria-hidden']});",
'  sync();',
'})();',
'</script>',
].join("\n");

if (!html.includes("</body>")) throw new Error("Missing closing body tag");
if (html.includes('id="q-wcag-dialog-focus"')) throw new Error("Dialog focus manager already present");
const bodyClose = html.lastIndexOf("</body>");
html = html.slice(0, bodyClose) + focusManager + html.slice(bodyClose);
fs.writeFileSync(path, html, "utf8");
console.log("Applied " + changes.length + " WCAG accessibility patches to " + path + ":");
for (const change of changes) console.log("- " + change);
