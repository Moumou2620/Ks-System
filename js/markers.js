// ── SIDEBAR ──
function bFagG(){
  document.getElementById('fagGrid').innerHTML=FAGS.map(f=>
    `<div class="fo${A.sF===f.id?' on':''}" data-f="${f.id}" onclick="sF('${f.id}')"><span class="fo-em">${f.emoji}</span><span class="fo-nm">${f.navn}</span>${fCode(f)}</div>`
  ).join('');
}
function bStG(){
  document.getElementById('stGrid').innerHTML=STS.map(s=>
    `<div class="sto${A.sS===s.id?' on':''}" data-s="${s.id}" onclick="sS('${s.id}')">${stSvg(s.id,22)}${s.navn}</div>`
  ).join('');
}
function bFagF(){
  const all=fEl('all','all','Alle punkter','',CMkrs.length,'');
  document.getElementById('fagList').innerHTML=all+FAGS.map(f=>
    fEl('fag',f.id,`${f.emoji} ${f.navn}`,fCode(f),CMkrs.filter(m=>m.fag===f.id).length,f.desc)
  ).join('');
}
function bStF(){
  const all=fEl('all','all','Alle punkter','',CMkrs.length,'');
  document.getElementById('stList').innerHTML=all+STS.map(s=>
    fEl('st',s.id,s.navn,stSvg(s.id,22),CMkrs.filter(m=>m.status===s.id).length,'')
  ).join('');
}
function fEl(mode,val,lbl,ico,cnt,sub){
  const on=(mode==='all'&&A.fM==='all')||(A.fM===mode&&A.fV===val);
  return `<div class="fi${on?' on':''}" onclick="setF('${mode}','${val}')">${ico}<div class="fi-lbl">${lbl}${sub?`<span class="fi-sub">${sub}</span>`:''}</div><span class="fi-cnt">${cnt}</span></div>`;
}
function bStB(){
  const act=FAGS.filter(f=>CMkrs.some(m=>m.fag===f.id));
  const pi=A.tP>1?`<span class="ss" style="margin-left:auto;color:var(--accent);font-weight:600">${esc(pgNm(A.cP))} (${A.cP}/${A.tP})</span>`:'';
  document.getElementById('stBar').innerHTML=`<span class="ss">Total: ${CMkrs.length}</span>`+
    act.map(f=>`<span class="ss">${fCode(f)} ${f.navn}: ${CMkrs.filter(m=>m.fag===f.id).length}</span>`).join('')+pi;
}
function sbTab(t){
  const ts=['fag','status','liste'];
  document.querySelectorAll('.sb-tab').forEach((el,i)=>el.classList.toggle('active',ts[i]===t));
  document.querySelectorAll('.sb-panel').forEach(p=>p.classList.remove('active'));
  document.getElementById('sbp-'+t).classList.add('active');
}
function setF(m,v){A.fM=m;A.fV=v;bFagF();bStF();rdDots();rdML();}
function mFit(m){
  if(A.fM==='all')return true;
  if(A.fM==='fag')return m.fag===A.fV;
  if(A.fM==='st')return m.status===A.fV;
  return true;
}
function sF(id){
  A.sF=id;
  document.querySelectorAll('.fo').forEach(el=>el.classList.toggle('on',el.dataset.f===id));
}
function sS(id){
  A.sS=id;
  document.querySelectorAll('.sto').forEach(el=>el.classList.toggle('on',el.dataset.s===id));
}

// ── MARKERS ──
function setMode(m){
  if(m==='add'&&!can('add'))m='select';
  A.mode=m;
  document.querySelectorAll('.m-btn').forEach(b=>b.classList.remove('on'));
  document.getElementById('m'+m[0].toUpperCase()+m.slice(1)).classList.add('on');
  const pc=document.getElementById('planCont');
  if(pc)pc.style.cursor=m==='add'&&can('add')?'crosshair':'default';
}

function handleClick(e){
  if(A.mode!=='add'||!can('add'))return;
  if(e.target.classList.contains('map-dot')||e.target.classList.contains('dot-icon'))return;
  const cv=document.getElementById('planCv');
  const rect=cv.getBoundingClientRect();
  A.pC={px:(e.clientX-rect.left)/cv.clientWidth,py:(e.clientY-rect.top)/cv.clientHeight,page:A.cP};
  A.eMId=null;A.mPh=[];
  sF(A.sF);sS(A.sS);
  document.getElementById('mTit').value='';
  document.getElementById('mDes').value='';
  document.getElementById('mPhG').innerHTML='';
  document.getElementById('mMT').textContent='Tilføj punkt';
  document.getElementById('mModal').classList.add('open');
  document.querySelector('#mModal .modal').scrollTop=0;
  if(!erTouch())setTimeout(()=>document.getElementById('mTit').focus(),100); // på telefon ville tastaturet dække fag og status
}

function closeMM(){
  document.getElementById('mModal').classList.remove('open');
  A.pC=null;A.eMId=null;
}

function pickPh(){
  const i=document.createElement('input');
  i.type='file';i.accept='image/*';i.multiple=true;
  i.onchange=async e=>{
    const liste=A.mPh; // fotos hører til det punkt, der var åbent, da de blev valgt
    for(const f of Array.from(e.target.files)){liste.push(await rdFoto(f));if(A.mPh===liste)rdMPh();}
  };
  i.click();
}

function rdMPh(){
  document.getElementById('mPhG').innerHTML=A.mPh.map((s,i)=>
    `<div class="ph-th"><img src="${bSrc(s)}"><button class="ph-del" onclick="delPh(${i})">✕</button></div>`
  ).join('');
}
function delPh(i){A.mPh.splice(i,1);rdMPh();}

async function saveMrk(){
  const tit=document.getElementById('mTit').value.trim();
  if(!tit){document.getElementById('mTit').focus();return;}
  const btn=document.querySelector('#mModal .btn-p');
  btn.disabled=true;btn.textContent='Gemmer...';
  try{
    if(A.eMId!==null){
      const m=CMkrs.find(m=>m.id===A.eMId);
      if(m){
        const ok=can('edit_any')||(can('edit_own')&&m.created_by===CU.id);
        if(!ok){alert('Du kan kun redigere egne punkter.');btn.disabled=false;btn.textContent='Gem punkt';return;}
        const upd={fag:A.sF,status:A.sS,title:tit,note:document.getElementById('mDes').value,photos:A.mPh,updated_at:new Date().toISOString(),updated_by:CU.id};
        if(!gemt(await sb.from('markers').update(upd).eq('id',A.eMId).select('id'),'Punktet blev ikke gemt.')){btn.disabled=false;btn.textContent='Gem punkt';return;}
        Object.assign(m,upd);
      }
    }else{
      if(!can('add')){alert('Du har ikke adgang.');btn.disabled=false;btn.textContent='Gem punkt';return;}
      const ins={project_id:CP.id,page_num:A.pC.page,fag:A.sF,status:A.sS,title:tit,note:document.getElementById('mDes').value,photos:A.mPh,px:A.pC.px,py:A.pC.py,created_by:CU.id,godkendt:false};
      const {data,error}=await sb.from('markers').insert(ins).select().single();
      if(error){alert('Fejl: '+error.message);btn.disabled=false;btn.textContent='Gem punkt';return;}
      CMkrs.push(data);
      if(data.page_num>A.tP){A.tP=data.page_num;bPgT();}
    }
    btn.disabled=false;btn.textContent='Gem punkt';
    closeMM();rdDots();rdML();bFagF();bStF();bStB();bPgT();
  }catch(e){
    alert('Fejl: '+e.message);btn.disabled=false;btn.textContent='Gem punkt';
  }
}

async function godkend(id){
  if(!can('approve')){alert('Kun admin kan godkende.');return;}
  const upd={godkendt:true,godkendt_af:CU.display_name,godkendt_dato:tod(),status:'godkendt'};
  if(!gemt(await sb.from('markers').update(upd).eq('id',id).select('id'),'Ændringen blev ikke gemt.'))return;
  const m=CMkrs.find(m=>m.id===id);if(m)Object.assign(m,upd);
  rdDots();rdML();bFagF();bStF();bStB();bPgT();openInfo(id);
}

async function afvis(id){
  if(!can('approve'))return;
  const upd={godkendt:false,godkendt_af:null,godkendt_dato:null};
  if(!gemt(await sb.from('markers').update(upd).eq('id',id).select('id'),'Ændringen blev ikke gemt.'))return;
  const m=CMkrs.find(m=>m.id===id);if(m)Object.assign(m,upd);
  rdDots();rdML();openInfo(id);
}

function rdDots(){
  const lyr=document.getElementById('dotsLyr');lyr.innerHTML='';
  const cv=document.getElementById('planCv');
  CMkrs.filter(m=>(m.page_num||1)===A.cP&&mFit(m)).forEach(m=>{
    const f=gF(m.fag);
    const d=document.createElement('div');
    d.className='map-dot'+(A.sM===m.id?' on':'');
    d.dataset.id=m.id;d.textContent=m.id;
    d.style.cssText=`background:${f.farve};color:${onCol(f.farve)};text-shadow:none;left:${m.px*cv.clientWidth}px;top:${m.py*cv.clientHeight}px;pointer-events:all;`;
    const ic=document.createElement('span');
    ic.className='dot-icon';
    ic.innerHTML=stSvg(stOf(m),18);
    d.appendChild(ic);
    const kd=document.createElement('span');
    kd.className='dot-code';kd.textContent=f.kode;
    d.appendChild(kd);
    d.onclick=e=>{e.stopPropagation();selMrk(m.id);};
    d.onmouseenter=e=>showTip(e,`#${m.id} ${f.emoji} ${f.navn}\n${gS(stOf(m)).navn}\n${m.title}`);
    d.onmouseleave=hideTip;
    lyr.appendChild(d);
  });
}

function selMrk(id){A.sM=id;rdDots();rdML();openInfo(id);}

function openInfo(id){
  const m=CMkrs.find(m=>m.id===id);if(!m)return;
  const f=gF(m.fag);const s=gS(m.status);
  document.getElementById('ipT').textContent=`#${m.id} — ${f.emoji} ${f.navn}`;
  const cn=CPrf[m.created_by]||'?';
  const phs=m.photos&&m.photos.length
    ? `<div><div class="ifl">Fotos (${m.photos.length})</div><div class="iphot">${m.photos.map(p=>`<div class="ipho" onclick="openLb(this.firstChild.src)"><img src="${bSrc(p)}"></div>`).join('')}</div></div>`
    : '';
  const gst=m.godkendt?`<span class="gstamp">✅ Godkendt af ${esc(m.godkendt_af)} — ${esc(m.godkendt_dato)}</span>`:'';
  stopSpeak();
  document.getElementById('ipB').innerHTML=`${canSpeak?`<button class="btn btn-g spk" style="justify-content:center" onclick="speakMrk(${m.id},this)">🔊 Læs op</button>`:''}<div><div class="ifl">Faggruppe</div>${fTag(f)}<div style="font-size:calc(13px*var(--fs));color:var(--text-dim);margin-top:3px">${f.desc}</div></div><div><div class="ifl">Status</div>${sTag(s.id)}</div>${gst}<div><div class="ifl">Beskrivelse</div><div class="ifv" style="font-weight:600">${esc(m.title)}</div></div>${m.note?`<div><div class="ifl">Bemærkninger</div><div class="ifv" style="font-size:calc(13px*var(--fs));line-height:1.5;color:var(--text-dim)">${esc(m.note)}</div></div>`:''}${phs}<div style="display:flex;gap:12px;flex-wrap:wrap">${A.tP>1?`<div><div class="ifl">Side</div><div class="ifv" style="font-size:calc(13px*var(--fs));font-family:var(--font)">${esc(pgNm(m.page_num||1))}</div></div>`:''}<div><div class="ifl">Oprettet af</div><div class="ifv" style="font-size:calc(13px*var(--fs));font-family:var(--font)">${esc(cn)}</div></div><div><div class="ifl">Dato</div><div class="ifv" style="font-size:calc(13px*var(--fs));font-family:var(--font)">${new Date(m.created_at).toLocaleDateString('da-DK')}</div></div></div>`;
  const canE=can('edit_any')||(can('edit_own')&&m.created_by===CU.id);
  document.getElementById('ipF').innerHTML=
    (can('approve')&&!m.godkendt?`<button class="btn btn-s btn-sm" onclick="godkend(${m.id})">✅ Godkend</button>`:'')+
    (can('approve')&&m.godkendt?`<button class="btn btn-g btn-sm" onclick="afvis(${m.id})">↩ Fortryd</button>`:'')+
    (canE?`<button class="btn btn-g btn-sm" style="flex:1" onclick="editMrk(${m.id})">✏️ Redigér</button>`:'<div style="flex:1"></div>')+
    (can('delete')?`<button class="btn btn-d btn-sm" onclick="delMrk(${m.id})">🗑️ Slet</button>`:'');
  document.getElementById('infoPanel').classList.add('open');
}

function closeInfo(){
  stopSpeak();
  document.getElementById('infoPanel').classList.remove('open');
  A.sM=null;rdDots();
}

function editMrk(id){
  const m=CMkrs.find(m=>m.id===id);if(!m)return;
  A.eMId=m.id;A.mPh=[...(m.photos||[])];A.sF=m.fag;A.sS=m.status;
  bFagG();bStG();
  document.getElementById('mTit').value=m.title;
  document.getElementById('mDes').value=m.note||'';
  document.getElementById('mMT').textContent='Redigér punkt #'+m.id;
  rdMPh();
  document.getElementById('mModal').classList.add('open');
}

async function delMrk(id){
  if(!can('delete')){alert('Kun admin kan slette.');return;}
  if(!confirm('Slet punkt?'))return;
  if(!gemt(await sb.from('markers').delete().eq('id',id).select('id'),'Punktet blev ikke slettet.'))return;
  CMkrs=CMkrs.filter(m=>m.id!==id);A.sM=null;
  closeInfo();rdDots();rdML();bFagF();bStF();bStB();bPgT();
}

function rdML(){
  const list=document.getElementById('mList');
  const fil=CMkrs.filter(m=>mFit(m));
  if(!fil.length){
    list.innerHTML='<div style="padding:20px;text-align:center;color:var(--text-dim);font-size:calc(13px*var(--fs))">Ingen punkter</div>';
    return;
  }
  const pgs=[...new Set(fil.map(m=>m.page_num||1))].sort((a,b)=>a-b);
  list.innerHTML=pgs.map(pg=>{
    const lbl=A.tP>1?`<div class="pg-lbl">${esc(pgNm(pg))}</div>`:'';
    const cards=fil.filter(m=>(m.page_num||1)===pg).map(m=>{
      const f=gF(m.fag);const s=gS(m.status);const cn=CPrf[m.created_by]||'';
      return `<div class="mc${A.sM===m.id?' on':''}" onclick="jmpTo(${m.id})"><div class="mc-h"><div class="mc-id">#${m.id}</div>${A.tP>1?`<div class="mc-pg">${esc(pgNm(m.page_num||1))}</div>`:''}</div><div class="mc-tit">${esc(m.title)}${m.godkendt?' ✅':''}</div><div class="mc-tags">${fTag(f)}${sTag(s.id)}</div><div class="mc-meta"><span>${new Date(m.created_at).toLocaleDateString('da-DK')}</span>${cn?`<span>👤 ${esc(cn)}</span>`:''}</div></div>`;
    }).join('');
    return lbl+cards;
  }).join('');
}

async function jmpTo(id){
  const m=CMkrs.find(m=>m.id===id);if(!m)return;
  if((m.page_num||1)!==A.cP)await swPg(m.page_num||1);
  selMrk(id);
}
