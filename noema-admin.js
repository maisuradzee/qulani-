(function(){
 'use strict';
 if(window.__QULUP_NOEMA_ADMIN__)return;
 window.__QULUP_NOEMA_ADMIN__=true;

 const CATALOGUE_URL='https://raw.githubusercontent.com/maisuradzee/bibmom/main/data/research.json';
 const REPOSITORY_BLOB='https://github.com/maisuradzee/bibmom/blob/main/';
 const POLL_INTERVAL_MS=5*60*1000;
 let rows=[];
 let hiddenIds=new Set();
 let pollTimer=null;
 let loading=false;
 let lastSynced=null;

 const byId=id=>document.getElementById(id);
 const escapeHtml=value=>String(value??'').replace(/[&<>"']/g,c=>({
  '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
 }[c]));

 function isAdmin(){
  return !!(window.qClient&&window.qUser&&window.qAdminStatus==='admin');
 }
 function currentPageIsNoema(){
  return !!byId('page-noema')?.classList.contains('active');
 }
 function setStatus(message,isError){
  const node=byId('qNoemaSync');
  if(!node)return;
  node.textContent=message;
  node.style.color=isError?'#b4232b':'#64748b';
 }
 function formatDate(value){
  if(!value)return 'თარიღი მითითებული არ არის';
  const date=new Date(value);
  if(Number.isNaN(date.getTime()))return escapeHtml(value);
  return new Intl.DateTimeFormat('ka-GE',{
   day:'2-digit',month:'short',year:'numeric'
  }).format(date);
 }
 function statusMarkup(value){
  const status=String(value||'').toLowerCase();
  if(status==='published')return '<span class="q-noema-pill published">გამოქვეყნებული</span>';
  if(status==='preliminary')return '<span class="q-noema-pill preliminary">წინასწარი ვერსია</span>';
  if(status==='archived')return '<span class="q-noema-pill">არქივი</span>';
  return '<span class="q-noema-pill">'+escapeHtml(value||'სტატუსი უცნობია')+'</span>';
 }
 function sourceHref(row){
  const path=String(row.file||'');
  const parts=path.split('/');
  if(!path.startsWith('research/')||parts.length<3||
     parts.some(part=>!part||part==='.'||part==='..'||!/^[A-Za-z0-9._-]+$/.test(part))){
   return '';
  }
  return REPOSITORY_BLOB+parts.map(encodeURIComponent).join('/');
 }
 function updateCategories(){
  const select=byId('qNoemaCategory');
  if(!select)return;
  const selected=select.value;
  const categories=Array.from(new Set(rows.map(row=>String(row.category||'სხვა'))))
   .sort((a,b)=>a.localeCompare(b,'ka'));
  select.innerHTML='<option value="">ყველა მიმართულება</option>'+
   categories.map(category=>'<option value="'+escapeHtml(category)+'">'+escapeHtml(category)+'</option>').join('');
  if(categories.includes(selected))select.value=selected;
 }
 function render(){
  const root=byId('qNoemaList');
  if(!root)return;
  const query=String(byId('qNoemaSearch')?.value||'').trim().toLocaleLowerCase('ka');
  const category=String(byId('qNoemaCategory')?.value||'');
  const visible=rows.filter(row=>{
   if(category&&String(row.category||'სხვა')!==category)return false;
   if(!query)return true;
   return [row.id,row.title,row.category,row.summary]
    .some(value=>String(value||'').toLocaleLowerCase('ka').includes(query));
  });
  if(byId('qNoemaVisibleCount'))byId('qNoemaVisibleCount').textContent=String(visible.length);
  if(!visible.length){
   root.innerHTML='<div class="q-noema-empty">ამ საძიებო პირობებით კვლევა ვერ მოიძებნა.</div>';
   return;
  }
  root.innerHTML=visible.map(row=>{
   const href=sourceHref(row);
   const canRead=!!href;
   const version=row.version?'v'+String(row.version):'ვერსია მითითებული არ არის';
   const source=href
    ?'<a class="q-noema-source-link" href="'+escapeHtml(href)+'" target="_blank" rel="noopener noreferrer">GitHub-ზე გახსნა ↗</a>'
    :'<span class="q-noema-source-link">ფაილის ბმული მიუწვდომელია</span>';
   return '<article class="q-noema-card" data-q-noema-card="'+escapeHtml(row.id)+'">'+
    '<div class="q-noema-card-top"><span class="q-noema-id">'+escapeHtml(row.id)+'</span>'+
     '<span class="q-noema-version">'+escapeHtml(version)+'</span></div>'+
    '<h2>'+escapeHtml(row.title||'უსათაურო კვლევა')+'</h2>'+
    '<div class="q-noema-summary">'+escapeHtml(row.summary||'კვლევის მოკლე აღწერა კატალოგში არ არის.')+'</div>'+
    '<div class="q-noema-card-meta"><span class="q-noema-pill">'+escapeHtml(row.category||'სხვა მიმართულება')+'</span>'+
     '<span>'+formatDate(row.date)+'</span>'+statusMarkup(row.status)+'</div>'+
    '<div class="q-noema-card-actions">'+source+
     (canRead?'<button type="button" class="q-noema-read" data-q-noema-read="'+escapeHtml(row.id)+'">სრული ტექსტი</button>':'')+
     '<button type="button" class="q-noema-remove" data-q-noema-remove="'+escapeHtml(row.id)+'">QULUP-დან წაშლა</button></div>'+
    '</article>';
  }).join('');
  root.querySelectorAll('[data-q-noema-remove]').forEach(button=>{
   button.addEventListener('click',()=>removeProject(button.getAttribute('data-q-noema-remove')));
  });
  root.querySelectorAll('[data-q-noema-read]').forEach(button=>{
   button.addEventListener('click',()=>loadFullText(button.getAttribute('data-q-noema-read'),button));
  });
 }

 async function loadFullText(projectId,button){
  if(!isAdmin())return;
  const row=rows.find(item=>String(item.id)===String(projectId));
  const fileUrl=sourceHref(row||{});
  if(!row||!fileUrl)return;
  const card=button.closest('.q-noema-card');
  if(!card)return;
  const existing=card.querySelector('.q-noema-fulltext');
  if(existing){
   existing.hidden=!existing.hidden;
   button.textContent=existing.hidden?'სრული ტექსტი':'ტექსტის დამალვა';
   return;
  }
  const panel=document.createElement('div');
  panel.className='q-noema-fulltext';
  panel.textContent='სრული ნაშრომი იტვირთება…';
  card.appendChild(panel);
  button.disabled=true;
  button.textContent='იტვირთება…';
  try{
   const rawUrl=fileUrl.replace('https://github.com/','https://raw.githubusercontent.com/').replace('/blob/','/');
   const response=await fetch(rawUrl+'?nocache='+Date.now(),{cache:'no-store'});
   if(!response.ok)throw new Error('კვლევითი ფაილის პასუხია HTTP '+response.status+'.');
   const markdown=await response.text();
   const pre=document.createElement('pre');
   pre.textContent=markdown;
   panel.replaceChildren(pre);
   button.textContent='ტექსტის დამალვა';
  }catch(error){
   panel.textContent='ნაშრომის ჩატვირთვა ვერ მოხერხდა: '+(error.message||'უცნობი შეცდომა');
   button.textContent='ხელახლა ცდა';
   button.disabled=false;
   button.onclick=()=>loadFullText(projectId,button);
   return;
  }
  button.disabled=false;
 }
 async function loadCatalogue(silent){
  if(!isAdmin()){
   setStatus('წვდომა შეზღუდულია — საჭიროა QULUP-ის ადმინისტრატორის ანგარიში.',true);
   return;
  }
  if(loading)return;
  loading=true;
  const refresh=byId('qNoemaRefresh');
  if(refresh){refresh.disabled=true;refresh.textContent='იტვირთება…';}
  if(!silent)setStatus('NOEMA-ს უახლესი კატალოგი იტვირთება…',false);
  try{
   const response=await fetch(CATALOGUE_URL+'?nocache='+Date.now(),{
    cache:'no-store',headers:{Accept:'application/json'}
   });
   if(!response.ok)throw new Error('NOEMA-ს კატალოგის პასუხია HTTP '+response.status+'.');
   const catalogue=await response.json();
   if(!catalogue||!Array.isArray(catalogue.research))
    throw new Error('NOEMA-ს კატალოგის ფორმატი არასწორია.');

   const deletionResult=await window.qClient
    .from('qulup_noema_project_deletions')
    .select('project_id');
   if(deletionResult.error)throw deletionResult.error;

   hiddenIds=new Set((deletionResult.data||[]).map(item=>String(item.project_id)));
   rows=catalogue.research.filter(row=>
    row&&/^NOEMA-[0-9]{4}-[0-9]{3}$/.test(String(row.id||''))&&
    !hiddenIds.has(String(row.id))
   );
   rows.sort((a,b)=>
    String(b.date||'').localeCompare(String(a.date||''))||
    String(b.id||'').localeCompare(String(a.id||''))
   );
   lastSynced=new Date();

   if(byId('qNoemaTotalCount'))byId('qNoemaTotalCount').textContent=String(catalogue.research.length);
   if(byId('qNoemaHiddenCount'))byId('qNoemaHiddenCount').textContent=String(hiddenIds.size);
   if(byId('qNoemaCatalogueDate'))byId('qNoemaCatalogueDate').textContent=formatDate(catalogue.updated_at);
   updateCategories();
   render();
   setStatus('კატალოგი სინქრონიზებულია '+
    new Intl.DateTimeFormat('ka-GE',{hour:'2-digit',minute:'2-digit',day:'2-digit',month:'short'}).format(lastSynced)+
    '-ზე · ავტომატური განახლება ყოველ 5 წუთში.',false);
  }catch(error){
   console.error('[QULUP NOEMA] Catalogue load failed:',error);
   setStatus('განახლება ვერ მოხერხდა: '+(error.message||'უცნობი შეცდომა')+
    (lastSynced?' · ნაჩვენებია ბოლოს ჩატვირთული მონაცემები.':''),true);
   if(!lastSynced&&byId('qNoemaList')){
    byId('qNoemaList').innerHTML='<div class="q-noema-empty">NOEMA-ს კატალოგის ჩატვირთვა ვერ მოხერხდა. შეამოწმე ინტერნეტკავშირი და განაახლე გვერდი.</div>';
   }
  }finally{
   loading=false;
   if(refresh){refresh.disabled=false;refresh.textContent='↻ განახლება';}
  }
 }
 async function removeProject(projectId){
  if(!isAdmin())return;
  const row=rows.find(item=>String(item.id)===String(projectId));
  if(!row)return;
  const approved=window.confirm(
   'QULUP-ის NOEMA ბიბლიოთეკიდან სრულად წავშალოთ "'+String(row.title||row.id)+'"? '+
   'პროექტი გაქრება QULUP-ის სიიდან და ჩაიწერება ადმინისტრაციულ ჟურნალში. '+
   'NOEMA-ს მთავარ არქივში ორიგინალი კვლევითი ფაილი უცვლელი დარჩება.'
  );
  if(!approved)return;
  const button=byId('qNoemaList')?.querySelector('[data-q-noema-remove="'+CSS.escape(String(projectId))+'"]');
  if(button){button.disabled=true;button.textContent='მუშავდება…';}
  try{
   const result=await window.qClient.from('qulup_noema_project_deletions').insert({
    project_id:String(row.id),
    project_title:String(row.title||row.id),
    deleted_by:window.qUser.id
   });
   if(result.error)throw result.error;
   hiddenIds.add(String(row.id));
   rows=rows.filter(item=>String(item.id)!==String(row.id));
   if(byId('qNoemaHiddenCount'))byId('qNoemaHiddenCount').textContent=String(hiddenIds.size);
   updateCategories();
   render();
   setStatus('პროექტი QULUP-ის NOEMA ბიბლიოთეკიდან წაიშალა და აღირიცხა ადმინისტრაციულ ჟურნალში.',false);
  }catch(error){
   console.error('[QULUP NOEMA] Project removal failed:',error);
   window.alert('პროექტის წაშლა ვერ შესრულდა: '+(error.message||'უცნობი შეცდომა'));
   if(button){button.disabled=false;button.textContent='QULUP-დან წაშლა';}
  }
 }
 function stopPolling(){
  if(pollTimer){window.clearInterval(pollTimer);pollTimer=null;}
 }
 function startPolling(){
  stopPolling();
  pollTimer=window.setInterval(()=>{
   if(currentPageIsNoema()&&isAdmin())loadCatalogue(true);
   else stopPolling();
  },POLL_INTERVAL_MS);
 }

 const originalShowPage=window.showPage;
 if(typeof originalShowPage==='function'){
  window.showPage=function(name){
   const page=String(name||'').toLowerCase();
   if(page==='noema'&&!isAdmin()){
    stopPolling();
    if(typeof window.toast==='function')window.toast('NOEMA-ს გვერდი მხოლოდ ადმინისტრატორისთვის არის ხელმისაწვდომი.');
    return;
   }
   if(page!=='noema')stopPolling();
   const result=originalShowPage.apply(this,arguments);
   if(page==='noema'){
    loadCatalogue(false);
    startPolling();
   }
   return result;
  };
 }
 window.qNoemaLoadCatalogue=loadCatalogue;
 window.qNoemaRender=render;
 window.addEventListener('qAuthChanged',()=>{
  if(currentPageIsNoema()&&!isAdmin()){
   stopPolling();
   if(typeof originalShowPage==='function')originalShowPage.call(window,'home');
  }
 });
})();
