// ── FILE LOADING ──
async function loadFile(e){
  if(!can('upload'))return;
  const file=e.target.files[0];if(!file)return;
  const p=CP,for_={plan_data:p.plan_data,plan_type:p.plan_type};
  const ikke='Tegningen blev IKKE gemt. ';
  let ok=false;
  try{
    showLoad('Åbner tegningen...');
    const b64=await rdDU(file);
    const d={name:file.name||'Tegning',plan_data:b64,plan_type:file.type==='application/pdf'?'pdf':'image'};
    // Vis den først, så en fil der ikke kan læses aldrig erstatter en god tegning
    p.plan_data=b64;p.plan_type=d.plan_type;
    let kanVises=true;
    try{await loadPlan();}catch(err){kanVises=false;alert(ikke+'Filen kan ikke læses. Brug en PDF, JPG eller PNG.');}
    if(kanVises){
      showLoad('Gemmer tegningen...');
      // Projektet har én tegning: erstat den, hvis den findes
      const old=await sb.from('drawings').select('id').eq('project_id',p.id).order('created_at',{ascending:false}).limit(1);
      if(old.error)throw old.error;
      const res=old.data.length
        ? await sb.from('drawings').update(d).eq('id',old.data[0].id).select('id')
        : await sb.from('drawings').insert({project_id:p.id,...d}).select('id');
      ok=gemt(res,ikke+'Prøv igen, eller brug en mindre fil.');
    }
  }catch(err){alert(ikke+'Prøv igen, eller brug en mindre fil.\n\n'+err.message);}
  e.target.value='';
  if(!ok)Object.assign(p,for_);
  if(CP!==p)return;
  if(ok)showCv();
  else if(p.plan_data)await visPlan();
  else{A.pdfd=null;A.tP=0;bPgT();showEmpty();}
}

// Hent projektets gemte tegning
async function hentPlan(p){
  showLoad('Henter tegningen...');
  const {data,error}=await sb.from('drawings').select('plan_data,plan_type').eq('project_id',p.id).order('created_at',{ascending:false}).limit(1);
  if(CP!==p)return;
  if(error){showEmpty('Tegningen kunne ikke hentes. Luk projektet, og åbn det igen.');return;}
  if(data&&data[0]&&data[0].plan_data){p.plan_data=data[0].plan_data;p.plan_type=data[0].plan_type;await visPlan();}
  else showEmpty();
}

async function visPlan(){
  try{await loadPlan();}catch(err){showEmpty('Tegningen kunne ikke vises. Brug en PDF, JPG eller PNG.');}
}

async function loadPlan(){
  const src=CP.plan_data||CP.plan_url;if(!src)return;
  if(CP.plan_type==='pdf'){
    showLoad('Indlæser PDF...');
    const pdfjs=await getPdfjs();
    let data;
    if(CP.plan_data&&CP.plan_data.startsWith('data:')){
      const b=atob(CP.plan_data.split(',')[1]);
      const by=new Uint8Array(b.length);
      for(let i=0;i<b.length;i++)by[i]=b.charCodeAt(i);
      data=by;
    }else{
      const r=await fetch(src);data=await r.arrayBuffer();
    }
    A.pdfd=await pdfjs.getDocument({data,isEvalSupported:false}).promise;
    A.tP=A.pdfd.numPages;A.cP=1;
    bPgT();await rdPdf(1);
  }else{
    A.pdfd=null;A.tP=1;A.cP=1;bPgT();await rdImgS(src);
  }
  rdDots();
}

function showLoad(t){
  document.getElementById('loadBox').style.display='flex';
  document.getElementById('eState').style.display='none';
  document.getElementById('planCont').style.display='none';
  document.getElementById('loadTxt').textContent=t||'Indlæser...';
}
function showEmpty(m){
  const e=document.getElementById('eState'),up=can('upload');
  e.style.display='flex';
  e.querySelector('.e-sub').textContent=m||(up?'Upload en PDF eller et billede.':'En admin skal lægge tegningen ind.');
  e.querySelector('.btn').style.display=up?'':'none';
  document.getElementById('planCont').style.display='none';
  document.getElementById('loadBox').style.display='none';
}
function showCv(){
  document.getElementById('loadBox').style.display='none';
  document.getElementById('eState').style.display='none';
  document.getElementById('planCont').style.display='block';
  document.getElementById('planCont').onclick=handleClick;
}

// ── PAGE TABS ──
const pgNm=p=>CPgN[p]||(A.tP>1?`Side ${p}`:'Tegning');

function bPgT(){
  const bar=document.getElementById('pgTabs');
  if(A.tP<=1){bar.style.display='none';return;}
  bar.style.display='flex';bar.innerHTML='';
  for(let i=1;i<=A.tP;i++){
    const c=CMkrs.filter(m=>(m.page_num||1)===i&&m.status==='fejl').length;
    const t=document.createElement('div');
    t.className='ptab'+(i===A.cP?' on':'');
    t.innerHTML=`<div class="ptab-lbl">${esc(pgNm(i))}${c?`<span class="tbadge" title="Fejl og mangler">! ${c}</span>`:''}</div>${can('rename')?`<div class="ren-btn" onclick="openRen(event,${i})">✏️</div>`:''}`;
    t.querySelector('.ptab-lbl').onclick=()=>swPg(i);
    bar.appendChild(t);
  }
}

async function swPg(p){
  if(p===A.cP||A.pgR)return;
  A.cP=p;closeInfo();
  showLoad(pgNm(p)+'...');
  if(A.pdfd)await rdPdf(p);
  bPgT();rdDots();rdML();bStB();
}

function openRen(e,p){
  e.stopPropagation();A.rPg=p;
  document.getElementById('renT').textContent='Omdøb: '+pgNm(p);
  document.getElementById('renInp').value=CPgN[p]||'';
  document.getElementById('renModal').classList.add('open');
  setTimeout(()=>document.getElementById('renInp').select(),100);
}
function closeRen(){document.getElementById('renModal').classList.remove('open');}
async function saveRen(){
  const v=document.getElementById('renInp').value.trim();
  if(v){
    if(!gemt(await sb.from('page_names').upsert({project_id:CP.id,page_num:A.rPg,name:v}).select(),'Navnet blev ikke gemt.'))return;
    CPgN[A.rPg]=v;
  }else{
    delete CPgN[A.rPg];
    await sb.from('page_names').delete().eq('project_id',CP.id).eq('page_num',A.rPg);
  }
  closeRen();bPgT();bStB();
}
async function clearPN(){
  delete CPgN[A.rPg];
  await sb.from('page_names').delete().eq('project_id',CP.id).eq('page_num',A.rPg);
  closeRen();bPgT();bStB();
}

// ── RENDER ──
async function rdPdf(pn){
  if(!A.pdfd)return;
  A.pgR=true;
  const pg=await A.pdfd.getPage(pn);
  const mw=document.getElementById('cWrap').clientWidth-(erMobil()?24:60);
  const vp0=pg.getViewport({scale:1});
  const sc=Math.min(mw/vp0.width,2)*A.zoom;
  const cv=document.getElementById('planCv');
  const vp=pg.getViewport({scale:sc*setCv(cv,vp0.width*sc,vp0.height*sc)});
  const ctx=cv.getContext('2d');
  ctx.fillStyle='#fff';ctx.fillRect(0,0,cv.width,cv.height);
  await pg.render({canvasContext:ctx,viewport:vp}).promise;
  showCv();A.pgR=false;
}

async function rdImgS(src){
  return new Promise((res,rej)=>{
    const img=new Image();img.crossOrigin='anonymous';
    img.onerror=()=>rej(new Error('Billedet kan ikke læses'));
    img.onload=()=>{
      const mw=document.getElementById('cWrap').clientWidth-(erMobil()?24:60);
      const base=Math.min(mw/img.width,1);
      const cv=document.getElementById('planCv');
      setCv(cv,img.width*base*A.zoom,img.height*base*A.zoom);
      cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height);
      showCv();res();
    };
    img.src=src;
  });
}

async function zIn(){A.zoom=Math.min(erMobil()?6:4,A.zoom+(erMobil()?.5:.25));await apZ();}
async function zOut(){A.zoom=Math.max(erMobil()?1:.25,A.zoom-(erMobil()?.5:.25));await apZ();}
async function zRst(){A.zoom=1;await apZ();}

async function apZ(){
  document.getElementById('zLbl').textContent=Math.round(A.zoom*100)+'%';
  showLoad('');
  if(A.pdfd)await rdPdf(A.cP);
  else if(CP.plan_data||CP.plan_url)await rdImgS(CP.plan_data||CP.plan_url);
  rdDots();
}
