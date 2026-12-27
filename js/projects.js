// ── PROJECT CRUD ──
let _pM='new',_pId=null;

function openNP(){
  _pM='new';_pId=null;
  document.getElementById('pMT').textContent='Nyt projekt';
  document.getElementById('pSaveBtn').textContent='Opret';
  ['pNavn','pAddr','pSag','pByg','pAns'].forEach(id=>document.getElementById(id).value='');
  document.getElementById('pErr').style.display='none';
  document.getElementById('pModal').classList.add('open');
  setTimeout(()=>document.getElementById('pNavn').focus(),100);
}

// Udfyld felterne med projektets nuværende oplysninger
function fillPM(p){
  _pM='edit';_pId=p.id;
  document.getElementById('pMT').textContent='Rediger';
  document.getElementById('pSaveBtn').textContent='Gem';
  document.getElementById('pNavn').value=p.navn||'';
  document.getElementById('pAddr').value=p.addr||'';
  document.getElementById('pSag').value=p.sag||'';
  document.getElementById('pByg').value=p.byg||'';
  document.getElementById('pAns').value=p.ans||'';
  document.getElementById('pErr').style.display='none';
  document.getElementById('pModal').classList.add('open');
}

// Fra projektoversigten: hent først, åbn bagefter, så intet kan overskrives med tomme felter
async function editPD(pid){
  const {data,error}=await sb.from('projects').select('id,navn,addr,sag,byg,ans').eq('id',pid).single();
  if(error||!data){alert('Kunne ikke hente projektet. Prøv igen.');return;}
  fillPM(data);
}

function openProjEdit(){
  if(!can('edit_proj'))return;
  fillPM(CP);
}

function closePM(){document.getElementById('pModal').classList.remove('open');}

async function savePM(){
  const n=document.getElementById('pNavn').value.trim();
  if(!n){
    document.getElementById('pErr').textContent='Projektnavn mangler.';
    document.getElementById('pErr').style.display='block';
    return;
  }
  const d={
    navn:n,
    addr:document.getElementById('pAddr').value.trim(),
    sag:document.getElementById('pSag').value.trim(),
    byg:document.getElementById('pByg').value.trim(),
    ans:document.getElementById('pAns').value.trim()
  };
  if(_pM==='new'){
    d.created_by=CU.id;
    const {data,error}=await sb.from('projects').insert(d).select().single();
    if(error){alert('Fejl: '+error.message);return;}
    // Databasen giver selv opretteren adgang som admin på projektet
  }else{
    const {error}=await sb.from('projects').update(d).eq('id',_pId);
    if(error){alert('Fejl: '+error.message);return;}
    if(CP&&CP.id===_pId){Object.assign(CP,d);updAppBar();}
  }
  closePM();loadProjs();
}

async function delP(pid){
  if(!confirm('Slet projektet og alle punkter?'))return;
  gemt(await sb.from('projects').delete().eq('id',pid).select('id'),'Projektet blev ikke slettet.');
  loadProjs();
}

// ── ACCESS ──
let _aPid=null;

async function openAcc(pid){
  _aPid=pid;
  const p=(await sb.from('projects').select('navn').eq('id',pid).single()).data;
  document.getElementById('accT').textContent='Adgang: '+(p?.navn||'');
  const others=AllProf.filter(u=>u.id!==CU.id);
  const {data:ex}=await sb.from('project_access').select('*').eq('project_id',pid);
  const am={};(ex||[]).forEach(a=>am[a.user_id]=a.role);
  document.getElementById('accGrid').innerHTML=!others.length
    ? '<div style="font-size:calc(13px*var(--fs));color:var(--text-dim);padding:8px">Ingen andre brugere.</div>'
    : others.map(u=>{
        const cur=am[u.id]||'';const chk=!!cur;
        return `<div class="acc-item"><input type="checkbox" id="ac_${u.id}" ${chk?'checked':''} onchange="updAcc('${u.id}')"><label for="ac_${u.id}" style="font-size:calc(13px*var(--fs));cursor:pointer;flex:1">${esc(u.display_name)}</label><select class="acc-rsel" id="acr_${u.id}" ${!chk?'disabled':''}><option value="bruger" ${cur==='bruger'?'selected':''}>Bruger</option><option value="gaest" ${cur==='gaest'?'selected':''}>Gæst</option>${CU.owner||cur==='admin'?`<option value="admin" ${cur==='admin'?'selected':''}>Admin</option>`:''}</select></div>`;
      }).join('');
  document.getElementById('accInv').style.display=CU.owner?'':'none';
  document.getElementById('accModal').classList.add('open');
}

function updAcc(uid){
  document.getElementById('acr_'+uid).disabled=!document.getElementById('ac_'+uid).checked;
}

async function saveAcc(){
  for(const u of AllProf.filter(u=>u.id!==CU.id)){
    const chk=document.getElementById('ac_'+u.id)?.checked;
    const role=document.getElementById('acr_'+u.id)?.value;
    if(chk&&role){
      if(!gemt(await sb.from('project_access').upsert({project_id:_aPid,user_id:u.id,role}).select(),'Adgangen for '+u.display_name+' blev ikke gemt.'))return;
    }else{
      if(!gemt({error:(await sb.from('project_access').delete().eq('project_id',_aPid).eq('user_id',u.id)).error},'Adgangen for '+u.display_name+' blev ikke fjernet.'))return;
    }
  }
  closeAcc();loadProjs();
}

function closeAcc(){document.getElementById('accModal').classList.remove('open');}

// ── OPEN PROJECT ──
async function openProj(pid){
  showScr('sApp');
  document.getElementById('eState').style.display='flex';
  document.getElementById('planCont').style.display='none';
  document.getElementById('loadBox').style.display='none';
  const {data:p}=await sb.from('projects').select('*').eq('id',pid).single();
  CP=p;
  if(CU.role==='admin'){
    CPR='admin';
  }else{
    const {data:acc}=await sb.from('project_access').select('role').eq('project_id',pid).eq('user_id',CU.id).single();
    CPR=acc?.role||null;
  }
  const {data:mk}=await sb.from('markers').select('*').eq('project_id',pid).order('id');
  CMkrs=mk||[];
  const {data:pg}=await sb.from('page_names').select('*').eq('project_id',pid);
  CPgN={};(pg||[]).forEach(r=>CPgN[r.page_num]=r.name);
  const uids=[...new Set(CMkrs.map(m=>m.created_by).filter(Boolean))];
  if(uids.length){
    const {data:pr}=await sb.from('profiles').select('id,display_name').in('id',uids);
    (pr||[]).forEach(p=>CPrf[p.id]=p.display_name);
  }
  A.tP=CMkrs.length?Math.max(...CMkrs.map(m=>m.page_num||1)):0;
  A.cP=1;A.zoom=1;A.sM=null;A.fM='all';A.fV='all';A.pdfd=null;
  updAppBar();bFagG();bStG();bFagF();bStF();bStB();setMode('add');bPgT();rdDots();rdML();
  hentPlan(CP);
  updMsgBadge();
}

function updAppBar(){
  document.getElementById('appProjName').textContent=CP.navn;
  document.getElementById('appProjSub').textContent=[CP.addr,CP.sag].filter(Boolean).join(' · ')||'Klik for at redigere';
  document.getElementById('btnUp').style.display=can('upload')?'':'none';
  document.getElementById('btnRpt').style.display=can('export')?'':'none';
  document.getElementById('appProjBtn').style.cursor=can('edit_proj')?'pointer':'default';
  const av=document.getElementById('aAv');
  av.textContent=ini(CU.display_name);
  av.style.background=avc(CU.display_name);
  document.getElementById('aName').textContent=CU.display_name;
}

// ── ADMIN (brugeradministration) ──
async function openAdmin(){
  const {data:pr}=await sb.from('profiles').select('*');
  document.getElementById('ausT').innerHTML=`<thead><tr><th>Navn</th><th>Rolle</th></tr></thead><tbody>`+
    (pr||[]).map(u=>`<tr><td>${esc(u.display_name||'?')}</td><td><select class="rsel" onchange="chgR('${u.id}',this.value)"><option value="admin" ${u.role==='admin'?'selected':''}>Admin</option><option value="bruger" ${u.role==='bruger'?'selected':''}>Bruger</option><option value="gaest" ${u.role==='gaest'?'selected':''}>Gæst</option></select></td></tr>`).join('')+
    '</tbody>';
  document.getElementById('adminModal').classList.add('open');
}
function closeAdmin(){document.getElementById('adminModal').classList.remove('open');}
async function chgR(uid,r){
  if(!CU.owner){alert('Kun ejeren kan ændre roller.');renderUsers();return;}
  if(r==='admin'&&!confirm('Gør '+(CPrf[uid]||'brugeren')+' til admin?\n\nEn admin kan se og ændre alle projekter.')){renderUsers();return;}
  const {error}=await sb.from('profiles').update({role:r}).eq('id',uid);
  if(error)alert('Rollen blev ikke ændret: '+error.message);
  renderUsers();
}
