// ── PUSH-NOTIFIKATIONER ──
// Beskeder når frem, selv om appen er lukket. Afsendelsen sker i supabase/functions/send-push.
const pushKan=()=>'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
const erIOS=()=>/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const erInstalleret=()=>navigator.standalone===true||window.matchMedia('(display-mode:standalone)').matches;
const pushHusk=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v);}catch(e){return null;}};
let _pushTil=null,_pushNoegle=null; // _pushTil: id på den bruger, enheden er tilmeldt

// Kalder funktionen som den bruger, der er logget ind. Funktionen tjekker selv loginbeviset.
async function pushKald(body){
  const {data:{session}}=await sb.auth.getSession();
  return sb.functions.invoke('send-push',{headers:{Authorization:'Bearer '+SB_KEY},body:{...body,token:session?.access_token}});
}

async function pushSub(){
  if(!pushKan())return null;
  const r=await navigator.serviceWorker.getRegistration();
  return r?r.pushManager.getSubscription():null;
}

async function pushTilmeld(){
  if(!_pushNoegle){
    const {data,error}=await pushKald({type:'noegle'});
    if(error||!data?.noegle)throw error||new Error('Ingen nøgle');
    _pushNoegle=Uint8Array.from(atob(data.noegle.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
  }
  const reg=await Promise.race([navigator.serviceWorker.ready,slp(10000)]);
  if(!reg)throw new Error('Service worker er ikke klar');
  const valg={userVisibleOnly:true,applicationServerKey:_pushNoegle};
  let s;
  try{s=await reg.pushManager.subscribe(valg);}
  catch(e){
    // Tilmeldt med en gammel nøgle: start forfra
    const g=await reg.pushManager.getSubscription();
    if(!g)throw e;
    await g.unsubscribe();s=await reg.pushManager.subscribe(valg);
  }
  const j=s.toJSON();
  const {error}=await sb.rpc('gem_push',{e:j.endpoint,p:j.keys.p256dh,a:j.keys.auth});
  if(error)throw error;
  _pushTil=CU.id;
}

// Ved login: har man sagt ja før, holdes tilmeldingen ved lige uden at spørge
async function initPush(){
  rdPush();
  if(!pushKan()||Notification.permission!=='granted'||pushHusk('pushFra')||_pushTil===CU.id)return;
  try{await pushTilmeld();}catch(e){console.warn('Push:',e);}
  rdPush();
}

async function slaaPushTil(btn){
  // Skal spørge med det samme efter trykket, ellers siger iPhone nej
  const svar=Notification.requestPermission();
  btn.disabled=true;btn.textContent='Vent...';
  try{
    if(await svar==='granted'){await pushTilmeld();pushHusk('pushFra',null);}
  }catch(e){
    console.warn('Push:',e);
    alert('Notifikationer blev ikke slået til. Tjek dit internet, og prøv igen.');
  }
  rdPush();
}

// Fjerner enheden, så den ikke får beskeder til en, der er logget ud
async function fjernPush(){
  _pushTil=null;
  try{
    const s=await pushSub();if(!s)return;
    await sb.rpc('fjern_push',{e:s.endpoint});
    await s.unsubscribe();
  }catch(e){console.warn('Push:',e);}
}
async function slaaPushFra(){pushHusk('pushFra','1');await fjernPush();rdPush();}
function skjulPush(){pushHusk('pushSkjul','1');rdPush();}

function rdPush(){
  const knap='<button class="btn btn-p" onclick="slaaPushTil(this)">🔔 Slå notifikationer til</button>';
  let txt,kn='',vis=true;
  if(!pushKan()){
    if(erIOS()&&!erInstalleret())txt='<strong>Få besked på din iPhone.</strong> Læg først appen på hjemmeskærmen: Tryk på Del-knappen, og vælg "Føj til hjemmeskærm". Åbn så appen derfra.';
    else{txt='Denne browser kan ikke vise notifikationer.';vis=false;}
  }else if(Notification.permission==='denied'){
    txt='<strong>Notifikationer er blokeret.</strong> Slå dem til for KS System i telefonens eller browserens indstillinger.';
  }else if(_pushTil&&_pushTil===CU?.id){txt='✅ Du får besked på denne enhed, når nogen skriver til dig.';kn='<button class="btn btn-g" onclick="slaaPushFra()">Slå fra</button>';vis=false;}
  else{txt='<strong>Få besked, når nogen skriver til dig.</strong> Det virker også, når appen er lukket.';kn=knap;}
  const bar=document.getElementById('pushBar'),acc=document.getElementById('pushAcc');
  if(bar){
    bar.style.display=vis&&!pushHusk('pushSkjul')?'flex':'none';
    bar.innerHTML=`<div class="push-txt">${txt}</div><div class="push-kn">${kn}<button class="btn btn-g" onclick="skjulPush()">Skjul</button></div>`;
  }
  if(acc)acc.innerHTML=`<div class="push-txt">${txt}</div>${kn}`;
}

// Kaldes, når en besked er gemt. Fejler den, er beskeden stadig sendt i appen.
function sendPush(type,id){
  pushKald({type,id}).then(r=>{if(r.error)console.warn('Push:',r.error);}).catch(e=>console.warn('Push:',e));
}

// ── TRYK PÅ EN NOTIFIKATION ──
async function aabnFraPush(type,id){
  if(!CU||!/^[0-9a-f-]{36}$/i.test(id||''))return;
  if(type==='direct'){goChat();openDC(id);}
  else if(type==='project'){
    const {data}=await sb.from('projects').select('navn').eq('id',id).maybeSingle();
    if(data){goChat();openPC(id,data.navn);}
  }
}
// Appen blev åbnet af notifikationen: #chat=direct:<id>
function tjekPushLink(){
  const m=location.hash.match(/^#chat=(direct|project):([0-9a-f-]{36})$/i);
  if(!m)return;
  history.replaceState(null,'',location.pathname);
  aabnFraPush(m[1],m[2]);
}
// Appen var allerede åben
if('serviceWorker' in navigator)navigator.serviceWorker.addEventListener('message',e=>{
  if(e.data?.chat)aabnFraPush(e.data.chat.type,e.data.chat.id);
});
