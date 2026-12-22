// ── INVITATIONER ──
// Ejeren skriver en mail og får et personligt link. Personen vælger selv navn og kode.
// Reglerne håndhæves i databasen (database/invitation.sql).
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let _inv=null;      // den invitation, der vises i vinduet
let _invKode=null;  // koden fra linket, når man selv er inviteret

const invLink=k=>location.origin+location.pathname+'#invitation='+k;
const invTekst=k=>`Hej\n\nDu er inviteret til KS-systemet, hvor vi samler kvalitetssikring på vores byggeprojekter.\n\n1. Åbn dette link: ${invLink(k)}\n2. Skriv dit navn, og vælg en adgangskode.\n\nLinket er personligt og virker i 14 dage.\n\nVenlig hilsen\n${CU.display_name}`;

async function openInv(pid){
  if(!CU.owner){alert('Kun ejeren kan invitere.');return;}
  const {data,error}=await sb.from('projects').select('id,navn').order('created_at',{ascending:false});
  if(error){alert('Projekterne kunne ikke hentes. Prøv igen.');return;}
  _inv=null;
  document.getElementById('invB').innerHTML=`
    <div class="lc-field"><label class="lc-label" for="invMail">Personens mail</label><input class="lc-input" id="invMail" type="email" inputmode="email" autocapitalize="off" placeholder="navn@firma.dk"></div>
    <div class="lc-label" style="margin-top:6px">Hvilke projekter må personen se?</div>
    <div class="acc-grid">${(data||[]).map(p=>`<label class="acc-item" style="cursor:pointer"><input type="checkbox" class="invP" value="${esc(p.id)}" ${p.id===pid?'checked':''}><span style="overflow-wrap:anywhere">${esc(p.navn)}</span></label>`).join('')||'<div>Ingen projekter endnu.</div>'}</div>
    <div class="lc-field"><label class="lc-label" for="invRolle">Hvad må personen på dem?</label><select class="lc-input" id="invRolle"><option value="bruger">Bruger: se og tilføje punkter</option><option value="gaest">Gæst: kun se</option></select></div>
    <div class="lc-msg" id="invMsg"></div>`;
  document.getElementById('invF').innerHTML='<button class="btn btn-g" onclick="closeInv()">Annuller</button><button class="btn btn-p" id="invBtn" onclick="saveInv()">Lav invitation</button>';
  document.getElementById('invModal').classList.add('open');
  if(!erTouch())setTimeout(()=>document.getElementById('invMail')?.focus(),100);
}
function closeInv(){document.getElementById('invModal').classList.remove('open');}

async function saveInv(){
  const msg=t=>{const m=document.getElementById('invMsg');m.textContent=t;m.className='lc-msg err show';};
  const inp=document.getElementById('invMail'),email=inp.value.trim().toLowerCase();
  if(!email||!inp.checkValidity()){msg('Skriv en rigtig mailadresse.');inp.focus();return;}
  const btn=document.getElementById('invBtn');btn.disabled=true;
  const {data,error}=await sb.from('invitationer').insert({
    email,rolle:document.getElementById('invRolle').value,
    projekter:[...document.querySelectorAll('.invP:checked')].map(c=>c.value)
  }).select().single();
  btn.disabled=false;
  if(error){msg(error.code==='23505'?'Der er allerede en åben invitation til den mail. Find den under Administration → Brugere.':error.message);return;}
  visInv(data);
  if(document.getElementById('invListe'))rdInvListe();
}

function visInv(i){
  _inv=i;
  document.getElementById('invB').innerHTML=`
    <div style="font-size:calc(15px*var(--fs));line-height:1.6">Invitationen til <strong style="overflow-wrap:anywhere">${esc(i.email)}</strong> er klar. <strong>Den er ikke sendt endnu.</strong><br>Vælg, hvordan du vil sende den:</div>
    <a class="btn btn-p inv-send" href="mailto:${encodeURIComponent(i.email)}?subject=${encodeURIComponent('Invitation til KS-systemet')}&body=${encodeURIComponent(invTekst(i.kode).replace(/\n/g,'\r\n'))}">✉️ Send med mail</a>
    ${navigator.share?'<button class="btn btn-g inv-send" onclick="delInvLink()">📤 Del på en anden måde</button>':''}
    <button class="btn btn-g inv-send" onclick="kopiInv(this)">📋 Kopiér linket</button>
    <div style="font-size:calc(13px*var(--fs));color:var(--text-2);line-height:1.5">Linket virker kun til den mail, kun én gang og i 14 dage. Send det kun til personen selv.</div>`;
  document.getElementById('invF').innerHTML='<button class="btn btn-g" onclick="closeInv()">Færdig</button>';
  document.getElementById('invModal').classList.add('open');
}
async function delInvLink(){try{await navigator.share({title:'Invitation til KS-systemet',text:invTekst(_inv.kode)});}catch(e){}}
async function kopiInv(b){
  try{await navigator.clipboard.writeText(invLink(_inv.kode));b.textContent='✅ Linket er kopieret';}
  catch(e){prompt('Kopiér linket her:',invLink(_inv.kode));}
}

// Åbne invitationer under Administration → Brugere
let _invs=[];
async function rdInvListe(){
  const el=document.getElementById('invListe');if(!el||!CU.owner)return;
  const {data,error}=await sb.from('invitationer').select('*').is('brugt',null).order('oprettet',{ascending:false});
  if(error){el.innerHTML='<div class="admin-h1-sub">Invitationerne kunne ikke hentes.</div>';return;}
  _invs=data||[];
  el.innerHTML=!_invs.length?'':`<div style="font-weight:700;margin:20px 0 8px">Venter på svar</div><div class="data-card">${_invs.map((i,n)=>{
    const ude=new Date(i.udloeber)<new Date();
    return `<div class="inv-row"><div style="flex:1;min-width:180px"><div class="user-cell-name" style="overflow-wrap:anywhere">${esc(i.email)}</div><div class="user-cell-email">${ude?'⏱ Udløbet':'Virker til '+new Date(i.udloeber).toLocaleDateString('da-DK')} · ${i.projekter.length} projekt${i.projekter.length===1?'':'er'}</div></div>${ude?'':`<button class="btn btn-g btn-sm" onclick="visInv(_invs[${n}])">✉️ Send igen</button>`}<button class="btn btn-d btn-sm" onclick="sletInv(${n})">🗑️ Slet</button></div>`;}).join('')}</div>`;
}
async function sletInv(n){
  const i=_invs[n];
  if(!confirm('Slet invitationen til '+i.email+'?\n\nLinket holder op med at virke.'))return;
  gemt(await sb.from('invitationer').delete().eq('kode',i.kode).select('kode'),'Invitationen blev ikke slettet.');
  rdInvListe();
}

// ── NÅR MAN SELV ER INVITERET ──
async function tjekInvitation(){
  const m=location.hash.match(/invitation=([0-9a-f-]{36})/i);
  if(!m)return false;
  const {data:{session}}=await sb.auth.getSession();
  if(session){
    history.replaceState(null,'',location.pathname);
    alert('Du er allerede logget ind på denne enhed.\n\nLinket er til en ny bruger. Log ud først, hvis du vil bruge det her.');
    return false;
  }
  showScr('sLogin');
  const {data,error}=await sb.rpc('vis_invitation',{k:m[1]});
  if(error||!data){
    showLMsg(error?'Invitationen kunne ikke hentes. Tjek dit internet, og åbn linket igen.':'Linket er brugt eller udløbet. Har du allerede en konto, så log ind. Ellers bed om en ny invitation.');
    return true;
  }
  _invKode=m[1];
  document.getElementById('rEmail').value=data;
  switchTab('register');
  return true;
}
// Linket åbnet, mens siden allerede er åben
window.addEventListener('hashchange',()=>{if(/invitation=/.test(location.hash))location.reload();});
