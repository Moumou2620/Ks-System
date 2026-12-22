// ── FILE LOADING ──
async function loadFile(e){
  if(!can('upload'))return;
  const file=e.target.files[0];if(!file)return;
  showLoad('Uploader...');
  try{
    const b64=await rdDU(file);
    const isPdf=file.type==='application/pdf';
    await sb.from('projects').update({plan_data:b64,plan_type:isPdf?'pdf':'image'}).eq('id',CP.id);
    CP.plan_data=b64;CP.plan_type=isPdf?'pdf':'image';
    await loadPlan();
  }catch(err){showEmpty('Fejl: '+err.message);}
  e.target.value='';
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
    A.pdfd=await pdfjs.getDocument({data}).promise;
    A.tP=A.pdfd.numPages;A.cP=1;
    bPgT();await rdPdf(1);
  }else{
    A.tP=1;A.cP=1;bPgT();await rdImgS(src);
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
  document.getElementById('eState').style.display='flex';
  if(m)document.getElementById('eState').querySelector('.e-sub').textContent=m;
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
    t.innerHTML=`<div class="ptab-lbl">${pgNm(i)}${c?`<span class="tbadge" title="Fejl og mangler">! ${c}</span>`:''}</div>${can('rename')?`<div class="ren-btn" onclick="openRen(event,${i})">✏️</div>`:''}`;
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
    CPgN[A.rPg]=v;
    await sb.from('page_names').upsert({project_id:CP.id,page_num:A.rPg,name:v});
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
  const mw=document.getElementById('cWrap').clientWidth-60;
  const vp0=pg.getViewport({scale:1});
  const vp=pg.getViewport({scale:Math.min(mw/vp0.width,2)*A.zoom});
  const cv=document.getElementById('planCv');
  cv.width=vp.width;cv.height=vp.height;
  const ctx=cv.getContext('2d');
  ctx.fillStyle='#fff';ctx.fillRect(0,0,cv.width,cv.height);
  await pg.render({canvasContext:ctx,viewport:vp}).promise;
  showCv();A.pgR=false;
}

async function rdImgS(src){
  return new Promise(res=>{
    const img=new Image();img.crossOrigin='anonymous';
    img.onload=()=>{
      const mw=document.getElementById('cWrap').clientWidth-60;
      const base=Math.min(mw/img.width,1);
      const cv=document.getElementById('planCv');
      cv.width=img.width*base*A.zoom;cv.height=img.height*base*A.zoom;
      cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height);
      showCv();res();
    };
    img.src=src;
  });
}

async function zIn(){A.zoom=Math.min(4,A.zoom+.25);await apZ();}
async function zOut(){A.zoom=Math.max(.25,A.zoom-.25);await apZ();}
async function zRst(){A.zoom=1;await apZ();}

async function apZ(){
  document.getElementById('zLbl').textContent=Math.round(A.zoom*100)+'%';
  showLoad('');
  if(A.pdfd)await rdPdf(A.cP);
  else if(CP.plan_data||CP.plan_url)await rdImgS(CP.plan_data||CP.plan_url);
  rdDots();
}
