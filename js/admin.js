// ── ADMIN PANEL ──
// Fuld admin-visning med 4 tabs: Oversigt, Brugere, Projekter, Systeminfo

let _adminTab='overview';

async function openAdminPanel(){
  if(CU.role!=='admin'){alert('Kun admin kan tilgå dette.');return;}
  showScr('sAdmin');
  const av=document.getElementById('admAv');
  av.textContent=ini(CU.display_name);av.style.background=avc(CU.display_name);
  document.getElementById('admUN').textContent=CU.display_name;
  _adminTab='overview';
  updateAdminNav();
  await renderOverview();
}

function adminTab(tab){
  _adminTab=tab;
  updateAdminNav();
  const c=document.getElementById('adminContent');
  c.innerHTML='<div class="loading-box"><div class="spinner"></div><span>Indlæser...</span></div>';
  if(tab==='overview')renderOverview();
  else if(tab==='users')renderUsers();
  else if(tab==='projects')renderProjects();
  else if(tab==='system')renderSystem();
}

function updateAdminNav(){
  document.querySelectorAll('.admin-nav-item').forEach(el=>{
    el.classList.toggle('active',el.dataset.tab===_adminTab);
  });
}

// ─── OVERSIGT ───
async function renderOverview(){
  const c=document.getElementById('adminContent');
  const {data:profs}=await sb.from('profiles').select('*');
  const {data:projs}=await sb.from('projects').select('id,created_at');
  const {data:mkrs}=await sb.from('markers').select('status,fag,created_at,created_by,title');
  const admins=(profs||[]).filter(p=>p.role==='admin').length;
  const brugere=(profs||[]).filter(p=>p.role==='bruger').length;
  const gaester=(profs||[]).filter(p=>p.role==='gaest').length;
  const stByStatus={};
  STS.forEach(s=>stByStatus[s.id]=0);
  (mkrs||[]).forEach(m=>{if(stByStatus[m.status]!==undefined)stByStatus[m.status]++;});
  const totalM=(mkrs||[]).length;
  const segs=STS.map(s=>{
    const n=stByStatus[s.id]||0;
    const pct=totalM?(n/totalM*100):0;
    return {s,n,pct};
  }).filter(x=>x.n>0);
  // Recent activity: seneste 10 punkter
  const recent=(mkrs||[]).slice().sort((a,b)=>new Date(b.created_at)-new Date(a.created_at)).slice(0,10);
  (profs||[]).forEach(p=>CPrf[p.id]=p.display_name);

  c.innerHTML=`
    <div class="admin-h1">Oversigt</div>
    <div class="admin-h1-sub">Et overblik over hele KS Systemet</div>

    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-card-label">👥 Brugere i alt</div>
        <div class="stat-card-value">${(profs||[]).length}</div>
        <div class="stat-card-sub">${admins} admin · ${brugere} bruger · ${gaester} gæst</div>
      </div>
      <div class="stat-card">
        <div class="stat-card-label">📁 Projekter</div>
        <div class="stat-card-value">${(projs||[]).length}</div>
        <div class="stat-card-sub">${(projs||[]).length===0?'Ingen endnu':'Aktive projekter'}</div>
      </div>
      <div class="stat-card">
        <div class="stat-card-label">📍 Punkter i alt</div>
        <div class="stat-card-value">${totalM}</div>
        <div class="stat-card-sub">${stByStatus.godkendt||0} godkendt · ${stByStatus.fejl||0} fejl</div>
      </div>
      <div class="stat-card">
        <div class="stat-card-label">✅ Godkendt rate</div>
        <div class="stat-card-value">${totalM?Math.round((stByStatus.godkendt||0)/totalM*100):0}%</div>
        <div class="stat-card-sub">Af alle punkter</div>
      </div>
    </div>

    ${totalM?`
    <div class="admin-section">
      <div class="admin-section-title">Fordeling af punkter efter status</div>
      <div class="data-card" style="padding:18px 20px">
        <div class="breakdown-bar">
          ${segs.map(x=>`<div class="breakdown-seg" style="width:${x.pct}%;background:${x.s.farve}" title="${x.s.navn}: ${x.n}"></div>`).join('')}
        </div>
        <div class="breakdown-legend">
          ${segs.map(x=>`<div class="breakdown-item">${stSvg(x.s.id,18)}<span class="breakdown-item-label">${x.s.navn}</span><span class="breakdown-item-count">${x.n}</span></div>`).join('')}
        </div>
      </div>
    </div>`:''}

    <div class="admin-section">
      <div class="admin-section-title">Seneste aktivitet</div>
      <div class="activity-list">
        ${recent.length?recent.map(m=>{
          const s=gS(m.status);const f=gF(m.fag);const by=CPrf[m.created_by]||'?';
          return `<div class="activity-item">
            ${stSvg(s.id,18)}${fCode(f)}
            <div class="activity-text"><b>${esc(by)}</b> oprettede punkt: ${esc(m.title||'(uden titel)')}</div>
            <div class="activity-time">${fmtD(m.created_at)}</div>
          </div>`;
        }).join(''):'<div class="empty-row">Ingen aktivitet endnu</div>'}
      </div>
    </div>
  `;
}

// ─── BRUGERE ───
async function renderUsers(){
  const c=document.getElementById('adminContent');
  const {data:profs}=await sb.from('profiles').select('*').order('display_name');
  const {data:access}=await sb.from('project_access').select('user_id,project_id');
  const accessByUser={};
  (access||[]).forEach(a=>{
    if(!accessByUser[a.user_id])accessByUser[a.user_id]=0;
    accessByUser[a.user_id]++;
  });

  c.innerHTML=`
    <div class="admin-h1">Brugere</div>
    <div class="admin-h1-sub">${(profs||[]).length} brugere registreret · klik på en bruger for detaljer</div>
    ${CU.owner?'<button class="btn btn-p" style="margin:4px 0 16px" onclick="openInv()">✉️ Invitér på mail</button>':''}
    <div id="invListe" style="margin-bottom:20px"></div>

    <div class="data-card">
      <table class="data-table tb-kort">
        <thead><tr>
          <th>Bruger</th>
          <th>Rolle</th>
          <th>Projektadgang</th>
          <th>Handlinger</th>
        </tr></thead>
        <tbody>
          ${(profs||[]).map(u=>{
            const projCount=CU.role==='admin'&&u.role==='admin'?'Alle (admin)':(accessByUser[u.id]||0)+' projekt'+((accessByUser[u.id]||0)===1?'':'er');
            return `<tr onclick="openUserDetail('${u.id}')" style="cursor:pointer">
              <td>
                <div class="user-cell">
                  <div class="u-av" style="background:${avc(u.display_name||u.id)}">${esc(ini(u.display_name))}</div>
                  <div class="user-cell-info">
                    <div class="user-cell-name">${esc(u.display_name||'(uden navn)')}</div>
                    <div class="user-cell-email">${u.id.slice(0,8)}...</div>
                  </div>
                </div>
              </td>
              <td><span class="r-pill rp-${esc(u.role)}">${{admin:'Admin',bruger:'Bruger',gaest:'Gæst'}[u.role]||esc(u.role)}</span></td>
              <td style="color:var(--text-2)">${projCount}</td>
              <td onclick="event.stopPropagation()">
                ${u.id===CU.id?'Dig selv':!CU.owner?'Kun ejeren kan ændre roller':`<select class="rsel" onchange="chgR('${u.id}',this.value);event.stopPropagation()">
                  <option value="admin" ${u.role==='admin'?'selected':''}>Admin</option>
                  <option value="bruger" ${u.role==='bruger'?'selected':''}>Bruger</option>
                  <option value="gaest" ${u.role==='gaest'?'selected':''}>Gæst</option>
                </select>`}
              </td>
            </tr>`;
          }).join('')}
          ${!(profs||[]).length?'<tr><td colspan="4" class="empty-row">Ingen brugere endnu</td></tr>':''}
        </tbody>
      </table>
    </div>

    <div style="margin-top:20px;padding:14px 16px;background:var(--accent-soft);border:1px solid var(--accent-border);border-radius:var(--r-md);font-size:calc(13px*var(--fs));color:var(--text-2);line-height:1.6">
      💡 <strong>Sådan virker det:</strong> Tryk på <strong>"Invitér på mail"</strong>, og send linket. Personen vælger selv navn og kode og bliver Bruger. En bruger kan lave sine egne projekter og ser ellers kun dem, du deler. Du kan se alle projekter.
    </div>
  `;
  rdInvListe();
}

async function openUserDetail(uid){
  const {data:u}=await sb.from('profiles').select('*').eq('id',uid).single();
  if(!u)return;
  const {data:access}=await sb.from('project_access').select('role,projects(id,navn)').eq('user_id',uid);
  const {data:createdM}=await sb.from('markers').select('id',{count:'exact',head:true}).eq('created_by',uid);
  const cnt=(await sb.from('markers').select('*',{count:'exact',head:true}).eq('created_by',uid)).count||0;

  document.getElementById('udTitle').textContent=`👤 ${u.display_name||'Bruger'}`;
  const projList=(access||[]).filter(a=>a.projects);
  document.getElementById('udBody').innerHTML=`
    <div style="display:flex;align-items:center;gap:14px;padding-bottom:12px;border-bottom:1px solid var(--border);margin-bottom:4px">
      <div class="u-av" style="background:${avc(u.display_name||u.id)};width:48px;height:48px;font-size:17px">${esc(ini(u.display_name))}</div>
      <div>
        <div style="font-size:calc(16px*var(--fs));font-weight:600">${esc(u.display_name||'(uden navn)')}</div>
        <div><span class="r-pill rp-${esc(u.role)}">${{admin:'Admin',bruger:'Bruger',gaest:'Gæst'}[u.role]}</span></div>
      </div>
    </div>

    <div class="fg">
      <label class="fl">Oprettede punkter</label>
      <div style="font-size:calc(14px*var(--fs));color:var(--text)">${cnt} punkt${cnt===1?'':'er'}</div>
    </div>

    <div class="fg">
      <label class="fl">Projektadgang (${u.role==='admin'?'alle - admin':projList.length})</label>
      ${u.role==='admin'
        ? '<div style="font-size:calc(13px*var(--fs));color:var(--text-2);padding:8px 10px;background:var(--surface-2);border-radius:var(--r-sm)">Admin har automatisk adgang til alle projekter</div>'
        : (projList.length
            ? `<div style="display:flex;flex-direction:column;gap:4px">${projList.map(a=>`<div style="padding:8px 10px;background:var(--surface-2);border-radius:var(--r-sm);font-size:calc(13px*var(--fs));display:flex;justify-content:space-between"><span>${esc(a.projects.navn)}</span><span class="r-pill rp-${esc(a.role)}">${{admin:'Admin',bruger:'Bruger',gaest:'Gæst'}[a.role]}</span></div>`).join('')}</div>`
            : '<div style="font-size:calc(13px*var(--fs));color:var(--text-3);padding:8px 10px;background:var(--surface-2);border-radius:var(--r-sm)">Har ikke adgang til nogen projekter endnu</div>')}
    </div>

    <div class="sdiv"></div>

    <div class="fg">
      <label class="fl">Handlinger</label>
      <div style="display:flex;flex-direction:column;gap:6px">
        <button class="btn btn-g" onclick="sendResetFor('${u.id}')">📧 Send nulstillings-email</button>
        ${u.id!==CU.id?`<button class="btn btn-d" onclick="removeUserFromSystem('${u.id}')">🗑️ Fjern fra system</button>`:''}
      </div>
      <div style="font-size:calc(13px*var(--fs));color:var(--text-3);margin-top:4px;line-height:1.5">
        <strong>Nulstillings-email</strong> sender et link til brugerens email så de selv kan vælge ny adgangskode.<br>
        <strong>Fjern fra system</strong> sletter profilen og projektadgang, men selve login-kontoen kræver sletning i Supabase (admin only).
      </div>
    </div>
  `;
  document.getElementById('userDetailModal').classList.add('open');
}

function closeUserDetail(){document.getElementById('userDetailModal').classList.remove('open');}

async function sendResetFor(uid){
  const {data:u}=await sb.from('profiles').select('display_name').eq('id',uid).single();
  // Vi kan desværre ikke hente email fra profiles tabellen hvis den ikke er gemt der.
  // Supabase auth email findes via admin API som kræver service role key.
  // Bedste workaround: beed admin om at indtaste brugerens email.
  const email=prompt(`Send nulstillings-email til ${u?.display_name||'brugeren'}.\nIndtast brugerens email:`);
  if(!email)return;
  const {error}=await sb.auth.resetPasswordForEmail(email.trim(),{
    redirectTo:window.location.origin+window.location.pathname+'?reset=1'
  });
  if(error){alert('Fejl: '+error.message);return;}
  alert('✅ Nulstillings-email sendt til '+email);
}

async function removeUserFromSystem(uid){
  if(!confirm('Er du sikker? Dette sletter brugerens profil og al projektadgang.\n\nSelve login-kontoen vil stadig eksistere og skal manuelt slettes i Supabase Authentication hvis det ønskes.'))return;
  await sb.from('project_access').delete().eq('user_id',uid);
  await sb.from('profiles').delete().eq('id',uid);
  closeUserDetail();
  renderUsers();
  alert('✅ Bruger fjernet fra systemet');
}

// ─── PROJEKTER ───
async function renderProjects(){
  const c=document.getElementById('adminContent');
  const {data:projs}=await sb.from('projects').select('*').order('created_at',{ascending:false});
  const {data:mkrs}=await sb.from('markers').select('project_id,status');
  const {data:access}=await sb.from('project_access').select('project_id,user_id,role');
  const countsByP={};
  (mkrs||[]).forEach(m=>{
    if(!countsByP[m.project_id])countsByP[m.project_id]={t:0,f:0,g:0};
    countsByP[m.project_id].t++;
    if(m.status==='fejl')countsByP[m.project_id].f++;
    if(m.status==='godkendt')countsByP[m.project_id].g++;
  });
  const accByP={};
  (access||[]).forEach(a=>{
    if(!accByP[a.project_id])accByP[a.project_id]=0;
    accByP[a.project_id]++;
  });

  c.innerHTML=`
    <div class="admin-h1">Projekter</div>
    <div class="admin-h1-sub">${(projs||[]).length} projekt${(projs||[]).length===1?'':'er'} i systemet</div>

    <div class="data-card">
      <table class="data-table tb-kort">
        <thead><tr>
          <th>Projekt</th>
          <th>Punkter</th>
          <th>Brugere</th>
          <th>Oprettet</th>
          <th>Handlinger</th>
        </tr></thead>
        <tbody>
          ${(projs||[]).map(p=>{
            const cc=countsByP[p.id]||{t:0,f:0,g:0};
            const ac=accByP[p.id]||0;
            return `<tr>
              <td>
                <div class="user-cell-info">
                  <div class="user-cell-name">${esc(p.navn)}</div>
                  <div class="user-cell-email">${esc([p.addr,p.sag].filter(Boolean).join(' · ')||'—')}</div>
                </div>
              </td>
              <td style="color:var(--text-2)">${cc.t} <span style="color:var(--text-3);font-size:calc(13px*var(--fs))">(${cc.f} fejl, ${cc.g} godkendt)</span></td>
              <td style="color:var(--text-2)">${ac} bruger${ac===1?'':'e'}</td>
              <td style="color:var(--text-3);font-size:calc(13px*var(--fs));font-family:var(--font)">${new Date(p.created_at).toLocaleDateString('da-DK')}</td>
              <td>
                <div style="display:flex;flex-wrap:wrap;gap:6px">
                  <button class="btn btn-g btn-xs" onclick="openAcc('${p.id}')" title="Adgang">👥 Adgang</button>
                  <button class="btn btn-g btn-xs" onclick="openProj('${p.id}')" title="Åbn">📂 Åbn</button>
                  <button class="btn btn-d btn-xs" data-navn="${esc(p.navn)}" onclick="delProjFromAdmin('${p.id}',this.dataset.navn)" title="Slet">🗑️ Slet</button>
                </div>
              </td>
            </tr>`;
          }).join('')}
          ${!(projs||[]).length?'<tr><td colspan="5" class="empty-row">Ingen projekter endnu — opret et fra dashboardet</td></tr>':''}
        </tbody>
      </table>
    </div>
  `;
}

async function delProjFromAdmin(pid,navn){
  if(!confirm(`Slet "${navn}" og alle dets punkter?`))return;
  gemt(await sb.from('projects').delete().eq('id',pid).select('id'),'Projektet blev ikke slettet.');
  renderProjects();
}

// ─── SYSTEMINFO ───
async function renderSystem(){
  const c=document.getElementById('adminContent');
  const {data:profs}=await sb.from('profiles').select('id',{count:'exact',head:true});
  let supaOk=true;
  try{await sb.from('profiles').select('id').limit(1);}catch(e){supaOk=false;}
  const sess=await sb.auth.getSession();

  c.innerHTML=`
    <div class="admin-h1">Systeminfo</div>
    <div class="admin-h1-sub">Information om KS System og din konto</div>

    <div class="admin-section">
      <div class="admin-section-title">Supabase-forbindelse</div>
      <div class="data-card">
        <div class="info-row">
          <span class="info-row-label">Status</span>
          <span class="info-row-value" style="color:${supaOk?'var(--green)':'var(--red)'}">● ${supaOk?'Forbundet':'Ingen forbindelse'}</span>
        </div>
        <div class="info-row">
          <span class="info-row-label">Supabase URL</span>
          <span class="info-row-value" style="font-size:calc(13px*var(--fs))">${SB_URL.replace('https://','')}</span>
        </div>
        <div class="info-row">
          <span class="info-row-label">Din session</span>
          <span class="info-row-value" style="color:${sess.data.session?'var(--green)':'var(--red)'}">${sess.data.session?'Aktiv':'Udløbet'}</span>
        </div>
      </div>
    </div>

    <div class="admin-section">
      <div class="admin-section-title">Din konto</div>
      <div class="data-card">
        <div class="info-row">
          <span class="info-row-label">Navn</span>
          <span class="info-row-value">${esc(CU.display_name)}</span>
        </div>
        <div class="info-row">
          <span class="info-row-label">Email</span>
          <span class="info-row-value">${esc(CU.email)}</span>
        </div>
        <div class="info-row">
          <span class="info-row-label">Rolle</span>
          <span class="info-row-value"><span class="r-pill rp-${CU.role}">${{admin:'Admin',bruger:'Bruger',gaest:'Gæst'}[CU.role]}</span></span>
        </div>
        <div class="info-row">
          <span class="info-row-label">Bruger-ID</span>
          <span class="info-row-value" style="font-size:calc(13px*var(--fs))">${CU.id}</span>
        </div>
      </div>
      <div style="margin-top:10px">
        <button class="btn btn-g" onclick="openAccount()">✏️ Redigér min konto</button>
      </div>
    </div>

    <div class="admin-section">
      <div class="admin-section-title">System</div>
      <div class="data-card">
        <div class="info-row">
          <span class="info-row-label">KS System version</span>
          <span class="info-row-value">1.0.0</span>
        </div>
        <div class="info-row">
          <span class="info-row-label">Browser</span>
          <span class="info-row-value" style="font-size:calc(13px*var(--fs))">${navigator.userAgent.split(') ').pop()}</span>
        </div>
        <div class="info-row">
          <span class="info-row-label">Platform</span>
          <span class="info-row-value">${navigator.platform}</span>
        </div>
      </div>
    </div>
  `;
}
