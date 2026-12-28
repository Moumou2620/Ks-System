// ── AUTH ──
let aMode='login';

function switchTab(m){
  aMode=m;
  document.getElementById('lTabs').style.display=_invKode?'':'none';
  document.getElementById('nyBruger').style.display=_invKode?'none':'';
  document.getElementById('forgotLink').style.display=m==='login'?'':'none';
  document.getElementById('tabLogin').classList.toggle('active',m==='login');
  document.getElementById('tabReg').classList.toggle('active',m==='register');
  document.getElementById('loginFields').style.display=m==='login'?'block':'none';
  document.getElementById('regFields').style.display=m==='register'?'block':'none';
  document.getElementById('lBtn').textContent=m==='login'?'Log ind':'Opret konto';
  hideLMsg();
}

function showLMsg(msg,t='err'){
  const e=document.getElementById('lMsg');
  e.textContent=msg;e.className='lc-msg '+t+' show';
}
function hideLMsg(){document.getElementById('lMsg').className='lc-msg';}

async function doAuth(){
  const btn=document.getElementById('lBtn');
  btn.disabled=true;btn.textContent='Vent...';hideLMsg();
  try{
    if(aMode==='login'){
      const em=document.getElementById('lEmail').value.trim();
      const pw=document.getElementById('lPass').value;
      if(!em||!pw){showLMsg('Udfyld begge felter.');btn.disabled=false;btn.textContent='Log ind';return;}
      const husk=document.getElementById('lHusk').checked;
      localStorage.setItem('huskMig',husk?'1':'0');
      const {data,error}=await sb.auth.signInWithPassword({email:em,password:pw});
      if(error){
        showLMsg(error.message==='Invalid login credentials'?'Forkert email eller adgangskode':error.message);
        btn.disabled=false;btn.textContent='Log ind';return;
      }
      if(husk)localStorage.setItem('huskMail',em);else localStorage.removeItem('huskMail');
      document.getElementById('lPass').value='';
      const ok=await loadProf(data.user);
      btn.disabled=false;btn.textContent='Log ind';
      if(ok)showDash();
    }else{
      const nm=document.getElementById('rName').value.trim();
      const em=document.getElementById('rEmail').value.trim();
      const pw=document.getElementById('rPass').value;
      if(!nm||!em||!pw){showLMsg('Udfyld alle felter.');btn.disabled=false;btn.textContent='Opret konto';return;}
      if(pw.length<6){showLMsg('Kode skal være mindst 6 tegn.');btn.disabled=false;btn.textContent='Opret konto';return;}
      if(!_invKode){showLMsg('Du skal bruge det link, du har fået i din invitation.');btn.disabled=false;btn.textContent='Opret konto';return;}
      const {data,error}=await sb.auth.signUp({email:em,password:pw,options:{data:{navn:nm,invitation:_invKode}}});
      if(error){showLMsg(/database error/i.test(error.message)?'Invitationen er brugt eller udløbet. Bed om en ny.':/already/i.test(error.message)?'Du har allerede en konto. Tryk på "Log ind".':error.message);btn.disabled=false;btn.textContent='Opret konto';return;}
      _invKode=null;history.replaceState(null,'',location.pathname);
      const ok=await loadProf(data.user);
      btn.disabled=false;
      switchTab('login');
      if(ok)showDash();
    }
  }catch(e){
    showLMsg('Fejl: '+e.message);
    btn.disabled=false;btn.textContent=aMode==='login'?'Log ind':'Opret konto';
  }
}

async function loadProf(user){
  const {data,error}=await sb.from('profiles').select('*').eq('id',user.id).single();
  if(data){
    CU={id:user.id,email:user.email,display_name:data.display_name||user.email,role:data.role||'bruger'};
  }else{
    // Profilen laves af invitationen. Mangler den, er brugeren fjernet (PGRST116 = ingen række)
    if(error&&error.code!=='PGRST116'){showScr('sLogin');showLMsg('Kunne ikke hente din konto. Tjek dit internet, og prøv igen.');return false;}
    await sb.auth.signOut();
    showScr('sLogin');showLMsg('Din adgang er fjernet. Spørg den, der står for KS-systemet.');
    return false;
  }
  await chkOwner();
  return true;
}

// Ejeren er den eneste der kan ændre roller. Reglen håndhæves i databasen (er_ejer);
// her bruges den kun til at vise eller skjule knapperne.
async function chkOwner(){
  const {data,error}=await sb.rpc('er_ejer');
  CU.owner=error?CU.role==='admin':data===true;
}

async function doLogout(){
  CSubs.forEach(s=>sb.removeChannel(s));CSubs=[];CChatSub=null;actCT=null;actCId=null;
  await fjernPush();
  await sb.auth.signOut();
  CU=null;CP=null;CMkrs=[];
  showScr('sLogin');
}
