// ── MOBILE DRAWER ──
function toggleDrawer(){
  const sb=document.getElementById('sideBar');
  const bd=document.getElementById('drawerBD');
  if(!sb||!bd)return;
  const isOpen=sb.classList.toggle('open');
  bd.classList.toggle('open',isOpen);
}
function closeDrawer(){
  const sb=document.getElementById('sideBar');
  const bd=document.getElementById('drawerBD');
  if(sb)sb.classList.remove('open');
  if(bd)bd.classList.remove('open');
}

// Luk menuen på mobil, når man har valgt et fag, en status eller et punkt (ikke når man skifter faneblad)
function initMobil(){
  document.getElementById('sideBar')?.addEventListener('click',e=>{
    if(erMobil()&&e.target.closest('.fi,.mc'))closeDrawer();
  });
  // Tilpas tegningen, når telefonen vendes
  let w=window.innerWidth,t;
  window.addEventListener('resize',()=>{
    clearTimeout(t);
    t=setTimeout(()=>{
      if(window.innerWidth===w)return;
      w=window.innerWidth;
      if(CP&&CP.plan_data&&document.getElementById('sApp').classList.contains('active'))apZ();
    },250);
  });
}

// ── INIT ──
async function initApp(){
  initMobil();
  // Wire up keyboard listeners
  const lEmail=document.getElementById('lEmail');
  document.getElementById('lHusk').checked=huskMig();
  lEmail.value=localStorage.getItem('huskMail')||'';
  if(lEmail)lEmail.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();document.getElementById('lPass').focus();}});
  const renInp=document.getElementById('renInp');
  if(renInp)renInp.addEventListener('keydown',e=>{if(e.key==='Enter')saveRen();});

  // Service worker (PWA / offline)
  if('serviceWorker' in navigator){
    try{await navigator.serviceWorker.register('./service-worker.js');}catch(e){console.warn('SW registration failed:',e);}
  }

  // Check for password recovery first (fra email-link)
  const isRecovery=await checkForPasswordRecovery();
  if(isRecovery)return;

  // Session check
  const {data:{session}}=await sb.auth.getSession();
  if(await tjekInvitation()){
    // inviteret: login-siden viser nu felterne til en ny konto
  }else if(session){
    if(await loadProf(session.user))showDash();
  }else{
    showScr('sLogin');
    fjernPush(); // ingen er logget ind: enheden skal ikke få den forriges beskeder
  }
  sb.auth.onAuthStateChange(async(ev,s)=>{
    // Kommer også, når man vender tilbage til appen. Er man allerede inde, skal man blive, hvor man er.
    if(ev==='SIGNED_IN'&&s&&CU?.id!==s.user.id){if(await loadProf(s.user))showDash();}
    else if(ev==='SIGNED_OUT'){showScr('sLogin');}
  });
}

// Start når DOM er klar
if(document.readyState==='loading'){
  document.addEventListener('DOMContentLoaded',initApp);
}else{
  initApp();
}
