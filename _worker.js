/**
 * QULUP Cloudflare Worker with Static Assets and isolated branch Previews.
 * Canonical HTTPS host plus WCAG 2.2 AA accessibility enhancements.
 */
const CANONICAL_HOST = "qulups.ge";
// Cloudflare Worker Preview host: <preview-name>-qulups.<account-subdomain>.workers.dev
// Keep the stable production workers.dev hostname redirected to the canonical domain.
const PREVIEW_HOST_SUFFIX = "-qulups.l-maisuradze385.workers.dev";
const IMMUTABLE_ASSET_PATH = /^\/assets\/k1-[a-f0-9]{16}\.webp$/i;
const A11Y_STYLE = `:where(button,a,input,select,textarea,[tabindex]:not([tabindex="-1"]),[role="button"]):focus-visible{outline:3px solid #075fc7!important;outline-offset:3px!important;box-shadow:0 0 0 2px #fff!important}.muted,.small,.hint,.subtle,.text-muted{color:#526174!important}input::placeholder,textarea::placeholder{color:#596579!important;opacity:1}
@media(prefers-reduced-motion:reduce){*,*::before,*::after{scroll-behavior:auto!important;animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}}`;
const A11Y_SCRIPT = `(()=>{'use strict';
const F='a[href],input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),button:not([disabled]),iframe,[tabindex]:not([tabindex="-1"]),[contenteditable=true]',opened=new Map();let previous=null;
const visible=e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden';
function label(){document.querySelectorAll('input,select,textarea').forEach(e=>{if(e.type==='hidden'||e.labels?.length||e.hasAttribute('aria-label')||e.hasAttribute('aria-labelledby'))return;if(e.placeholder)e.setAttribute('aria-label',e.placeholder);else if(e.type==='search')e.setAttribute('aria-label','ძიება')})}
function open(e){if(opened.has(e))return;const d=e.matches('[role=dialog],[aria-modal=true]')?e:e.querySelector('[role=dialog],[aria-modal=true]')||e;previous=document.activeElement;if(!d.hasAttribute('aria-labelledby')&&!d.hasAttribute('aria-label')){const h=d.querySelector('h1,h2,h3');if(h){if(!h.id)h.id='a11y-dialog-heading';d.setAttribute('aria-labelledby',h.id)}else d.setAttribute('aria-label','დიალოგური ფანჯარა')}d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');const bg=[...document.body.children].filter(n=>n!==e&&!n.contains(e)&&!n.matches('script,style,link'));bg.forEach(n=>{n.dataset.a11yInert=n.inert?'1':'0';n.inert=true});opened.set(e,{d,bg});const f=[...d.querySelectorAll(F)].filter(visible);(f[0]||d).focus?.({preventScroll:true})}
function close(e){const x=opened.get(e);if(!x)return;x.bg.forEach(n=>{n.inert=n.dataset.a11yInert==='1';delete n.dataset.a11yInert});opened.delete(e);if(previous?.isConnected)previous.focus({preventScroll:true});previous=null}
function scan(){label();document.querySelectorAll('[role=dialog],[aria-modal=true],.modal-overlay,.q22-overlay,.overlay').forEach(e=>{const c=getComputedStyle(e),shown=c.display!=='none'&&c.visibility!=='hidden'&&!e.hidden&&(e.classList.contains('open')||e.classList.contains('is-open')||e.classList.contains('show')||e.classList.contains('active')||e.getAttribute('aria-hidden')==='false'||(e.classList.contains('overlay')&&c.opacity!=='0'));shown?open(e):close(e)})}
document.addEventListener('keydown',e=>{const x=[...opened.entries()].at(-1);if(!x)return;const [el,{d}]=x;if(e.key==='Escape'){const b=el.querySelector('[aria-label="დახურვა"],.close,.q22-close,.modal-close,button[onclick*="Close"]');if(b){e.preventDefault();b.click()}return}if(e.key!=='Tab')return;const f=[...d.querySelectorAll(F)].filter(visible);if(!f.length){e.preventDefault();d.focus();return}if(e.shiftKey&&(document.activeElement===f[0]||!d.contains(document.activeElement))){e.preventDefault();f.at(-1).focus()}else if(!e.shiftKey&&(document.activeElement===f.at(-1)||!d.contains(document.activeElement))){e.preventDefault();f[0].focus()}});
function init(){document.querySelectorAll('.brand[role=button]').forEach(e=>e.addEventListener('keydown',x=>{if(x.key==='Enter'||x.key===' '){x.preventDefault();e.click()}}));const t=document.getElementById('toast');if(t){t.setAttribute('role','status');t.setAttribute('aria-live','polite');t.setAttribute('aria-atomic','true')}const r=document.getElementById('q22SearchResults');if(r){r.setAttribute('role','region');r.setAttribute('aria-live','polite');r.setAttribute('aria-label','ძიების შედეგები')}const s=document.getElementById('q22SearchInput');if(s)s.setAttribute('aria-label','დავალებებისა და საჩუქრების ძიება');const p=document.getElementById('qPartnerDetailOverlay'),pd=p?.querySelector('.modal-content');if(pd){pd.setAttribute('role','dialog');pd.setAttribute('aria-modal','true');const h=pd.querySelector('h1,h2,h3');if(h&&!pd.hasAttribute('aria-labelledby')){if(!h.id)h.id='qPartnerDetailTitle';pd.setAttribute('aria-labelledby',h.id)}else if(!h)pd.setAttribute('aria-label','პარტნიორის დეტალები')}scan();new MutationObserver(scan).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['class','style','hidden','aria-hidden','open']});window.addEventListener('pageshow',scan)}
document.readyState==='loading'?document.addEventListener('DOMContentLoaded',init,{once:true}):init();
})();`;
export default {
 async fetch(request, env) {
  const url = new URL(request.url);
  const hostname = url.hostname.toLowerCase();
  const isPreviewHost = hostname.endsWith(PREVIEW_HOST_SUFFIX);

  // Preview builds are served on an isolated workers.dev hostname. Do not send
  // those requests to Production; all other non-canonical hosts keep the 301.
  if (!isPreviewHost && (hostname !== CANONICAL_HOST || url.protocol !== "https:")) {
   url.protocol = "https:";
   url.hostname = CANONICAL_HOST;
   url.port = "";
   return Response.redirect(url.toString(), 301);
  }

  const response = await env.ASSETS.fetch(request);
  const headers = new Headers(response.headers);

  if (isPreviewHost) headers.set("X-Robots-Tag", "noindex");

  if (response.ok && (request.method === "GET" || request.method === "HEAD") && IMMUTABLE_ASSET_PATH.test(url.pathname)) {
   headers.set("Cache-Control", "public, max-age=31536000, immutable");
   return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
  }

  const type = response.headers.get("content-type") || "";
  if (!type.includes("text/html") || request.method !== "GET") {
   if (isPreviewHost) return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
   return response;
  }

  const rewritten = new HTMLRewriter()
   .on("head", { element(el) { el.append("<style id=\"qulup-a11y-wcag22\">"+A11Y_STYLE+"</style>", {html:true}); } })
   .on("body", { element(el) { el.append("<script id=\"qulup-a11y-wcag22-runtime\">"+A11Y_SCRIPT+"</script>", {html:true}); } })
   .transform(response);
  const htmlHeaders = new Headers(rewritten.headers);
  // HTML is always revalidated; only content-hashed WebP assets are immutable.
  htmlHeaders.set("Cache-Control", "public, max-age=0, must-revalidate");
  if (isPreviewHost) htmlHeaders.set("X-Robots-Tag", "noindex");
  return new Response(rewritten.body, { status: rewritten.status, statusText: rewritten.statusText, headers: htmlHeaders });
 }
};
