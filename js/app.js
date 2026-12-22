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

// Luk drawer når man vælger en fag/status filter på mobil
function _wrapSbTab(){
  const orig=window.sbTab;
  if(!orig)return;
  window.sbTab=function(t){orig(t);if(window.innerWidth<=768)closeDrawer();};
}

// ── INIT ──
async function initApp(){
  // Wire up keyboard listeners
  const lPass=document.getElementById('lPass');
  const lEmail=document.getElementById('lEmail');
  if(lPass)lPass.addEventListener('keydown',e=>{if(e.key==='Enter')doAuth();});
  if(lEmail)lEmail.addEventListener('keydown',e=>{if(e.key==='Enter')document.getElementById('lPass').focus();});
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
  if(session){
    await loadProf(session.user);
    showDash();
  }else{
    showScr('sLogin');
  }
  sb.auth.onAuthStateChange(async(ev,s)=>{
    if(ev==='SIGNED_IN'&&s){await loadProf(s.user);showDash();}
    else if(ev==='SIGNED_OUT'){showScr('sLogin');}
  });
  if('Notification' in window&&Notification.permission==='default'){
    Notification.requestPermission();
  }
}

// Start når DOM er klar
if(document.readyState==='loading'){
  document.addEventListener('DOMContentLoaded',initApp);
}else{
  initApp();
}
