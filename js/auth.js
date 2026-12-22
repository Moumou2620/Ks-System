// ── AUTH ──
let aMode='login';

function switchTab(m){
  aMode=m;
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
      const {data,error}=await sb.auth.signInWithPassword({email:em,password:pw});
      if(error){
        showLMsg(error.message==='Invalid login credentials'?'Forkert email eller adgangskode':error.message);
        btn.disabled=false;btn.textContent='Log ind';return;
      }
      await loadProf(data.user);
      btn.disabled=false;btn.textContent='Log ind';
      showDash();
    }else{
      const nm=document.getElementById('rName').value.trim();
      const em=document.getElementById('rEmail').value.trim();
      const pw=document.getElementById('rPass').value;
      if(!nm||!em||!pw){showLMsg('Udfyld alle felter.');btn.disabled=false;btn.textContent='Opret konto';return;}
      if(pw.length<6){showLMsg('Kode skal være mindst 6 tegn.');btn.disabled=false;btn.textContent='Opret konto';return;}
      const {data,error}=await sb.auth.signUp({email:em,password:pw});
      if(error){showLMsg(error.message);btn.disabled=false;btn.textContent='Opret konto';return;}
      await sb.from('profiles').upsert({id:data.user.id,display_name:nm,role:'bruger'});
      CU={id:data.user.id,email:em,display_name:nm,role:'bruger'};
      btn.disabled=false;btn.textContent='Opret konto';
      showLMsg('Konto oprettet! ✓','ok');
      setTimeout(()=>showDash(),800);
    }
  }catch(e){
    showLMsg('Fejl: '+e.message);
    btn.disabled=false;btn.textContent=aMode==='login'?'Log ind':'Opret konto';
  }
}

async function loadProf(user){
  const {data}=await sb.from('profiles').select('*').eq('id',user.id).single();
  if(data){
    CU={id:user.id,email:user.email,display_name:data.display_name||user.email,role:data.role||'bruger'};
  }else{
    const r='bruger'; // nye konti er altid Bruger — kun ejeren kan give andre roller
    await sb.from('profiles').insert({id:user.id,display_name:user.email,role:r});
    CU={id:user.id,email:user.email,display_name:user.email,role:r};
  }
  await chkOwner();
}

// Ejeren er den eneste der kan ændre roller. Reglen håndhæves i databasen (er_ejer);
// her bruges den kun til at vise eller skjule knapperne.
async function chkOwner(){
  const {data,error}=await sb.rpc('er_ejer');
  CU.owner=error?CU.role==='admin':data===true;
}

async function doLogout(){
  CSubs.forEach(s=>s.unsubscribe());CSubs=[];
  await sb.auth.signOut();
  CU=null;CP=null;CMkrs=[];
  showScr('sLogin');
}
