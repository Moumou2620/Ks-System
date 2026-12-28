// ── DASHBOARD ──

async function showDash(){
  showScr('sDash');
  const av=document.getElementById('dAv');
  av.textContent=ini(CU.display_name);
  av.style.background=avc(CU.display_name);
  document.getElementById('dName').textContent=CU.display_name;
  const rp=document.getElementById('dRole');
  rp.textContent={admin:'Admin',bruger:'Bruger',gaest:'Gæst'}[CU.role];
  rp.className='r-pill rp-'+CU.role;
  document.getElementById('dAdminBtn').style.display=CU.role==='admin'?'':'none';
  await loadAllProf();
  await loadProjs();
  await loadUnread();
  subGlobal();
  initPush();
  tjekPushLink();
}

function goDash(){
  CP=null;CMkrs=[];A.pdfd=null;
  stopChatSub();actCT=null;actCId=null;
  showDash();
}

async function loadAllProf(){
  const {data}=await sb.from('profiles').select('*');
  AllProf=data||[];
  AllProf.forEach(p=>CPrf[p.id]=p.display_name);
}

async function loadProjs(){
  const grid=document.getElementById('projGrid');
  grid.innerHTML='<div style="grid-column:1/-1;text-align:center;padding:40px;color:var(--text-dim)"><div class="spinner" style="margin:0 auto 12px"></div>Indlæser...</div>';
  let ps=[];
  if(CU.role==='admin'){
    const {data}=await sb.from('projects').select('*').order('created_at',{ascending:false});
    ps=data||[];
  }else{
    const {data}=await sb.from('project_access').select('project_id,role,projects(*)').eq('user_id',CU.id);
    ps=(data||[]).filter(r=>r.projects).map(r=>({...r.projects,_r:r.role})).sort((a,b)=>String(b.created_at).localeCompare(String(a.created_at)));
  }
  document.getElementById('dSub').textContent=ps.length+' projekt'+(ps.length===1?'':'er');
  const maaOprette=CU.role==='admin'||CU.role==='bruger';
  if(!ps.length&&!maaOprette){
    grid.innerHTML='<div style="grid-column:1/-1;text-align:center;padding:60px;color:var(--text-dim)"><div style="font-size:48px;opacity:.2;margin-bottom:12px">📁</div><div>Du har ikke adgang til nogen projekter.<br>Kontakt din administrator.</div></div>';
    return;
  }
  const ids=ps.map(p=>p.id);
  let cts={};
  if(ids.length){
    const {data:mc}=await sb.from('markers').select('project_id,status').in('project_id',ids);
    (mc||[]).forEach(m=>{
      if(!cts[m.project_id])cts[m.project_id]={t:0,f:0,g:0};
      cts[m.project_id].t++;
      if(m.status==='fejl')cts[m.project_id].f++;
      if(m.status==='godkendt')cts[m.project_id].g++;
    });
  }
  let html=ps.map(p=>{
    const r=CU.role==='admin'?'admin':(p._r||'bruger');
    const c=cts[p.id]||{t:0,f:0,g:0};
    const mit=p.created_by===CU.id&&r==='admin';
    const af=p.created_by&&p.created_by!==CU.id?CPrf[p.created_by]:'';
    return `<div class="proj-card" onclick="openProj('${p.id}')">
      <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px">
        <div><div class="pc-name">${esc(p.navn)}</div>${p.addr?`<div class="pc-sub">${esc(p.addr)}</div>`:''}${p.sag?`<div class="pc-sag">${esc(p.sag)}</div>`:''}${af?`<div class="pc-sub">👤 Oprettet af ${esc(af)}</div>`:''}</div>
        <span class="r-pill rp-${r}" style="flex-shrink:0">${{admin:'Admin',bruger:'Bruger',gaest:'Gæst'}[r]}</span>
      </div>
      <div class="pc-stats"><span class="pc-stat">${stSvg('fejl',18)}${c.f} fejl</span><span class="pc-stat">${stSvg('godkendt',18)}${c.g} godkendt</span><span class="pc-stat">${c.t} i alt</span></div>
      ${CU.role==='admin'||mit?`<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:2px" onclick="event.stopPropagation()">${CU.role==='admin'?`<button class="btn btn-g btn-xs" onclick="openAcc('${p.id}')">👥 Adgang</button>`:''}<button class="btn btn-g btn-xs" onclick="editPD('${p.id}')">✏️ Ret</button><button class="btn btn-d btn-xs" onclick="delP('${p.id}')">🗑️ Slet</button></div>`:''}
    </div>`;
  }).join('');
  if(maaOprette){
    html+=`<div class="new-card" onclick="openNP()"><div style="font-size:32px;opacity:.3">+</div><div style="font-size:calc(13px*var(--fs));font-weight:500">Nyt projekt</div></div>`;
  }
  grid.innerHTML=html;
}
