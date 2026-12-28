// ── GLEMT ADGANGSKODE ──

function openForgot(){
  document.getElementById('forgotEmail').value=document.getElementById('lEmail')?.value||'';
  document.getElementById('forgotMsg').className='lc-msg';
  document.getElementById('forgotModal').classList.add('open');
  setTimeout(()=>document.getElementById('forgotEmail').focus(),100);
}

function closeForgot(){document.getElementById('forgotModal').classList.remove('open');}

async function doForgot(){
  const email=document.getElementById('forgotEmail').value.trim();
  const btn=document.getElementById('forgotBtn');
  const msg=document.getElementById('forgotMsg');
  if(!email){msg.textContent='Indtast en email.';msg.className='lc-msg err show';return;}
  btn.disabled=true;btn.textContent='Sender...';
  const {error}=await sb.auth.resetPasswordForEmail(email,{
    redirectTo:window.location.origin+window.location.pathname+'?reset=1'
  });
  btn.disabled=false;btn.textContent='Send link';
  if(error){msg.textContent='Fejl: '+error.message;msg.className='lc-msg err show';return;}
  msg.innerHTML='✅ Link sendt! Tjek din email (også spam-mappen).';
  msg.className='lc-msg ok show';
  setTimeout(closeForgot,2500);
}

// ── NULSTIL ADGANGSKODE (fra email-link) ──

function showResetScreen(){
  showScr('sReset');
  document.getElementById('resetPw1').value='';
  document.getElementById('resetPw2').value='';
  document.getElementById('resetMsg').className='lc-msg';
  setTimeout(()=>document.getElementById('resetPw1').focus(),100);
}

async function doResetPassword(){
  const pw1=document.getElementById('resetPw1').value;
  const pw2=document.getElementById('resetPw2').value;
  const msg=document.getElementById('resetMsg');
  if(!pw1||pw1.length<6){msg.textContent='Adgangskode skal være mindst 6 tegn.';msg.className='lc-msg err show';return;}
  if(pw1!==pw2){msg.textContent='De to adgangskoder er ikke ens.';msg.className='lc-msg err show';return;}
  const {error}=await sb.auth.updateUser({password:pw1});
  if(error){msg.textContent='Fejl: '+error.message;msg.className='lc-msg err show';return;}
  msg.innerHTML='✅ Adgangskode gemt! Du logges ind nu...';
  msg.className='lc-msg ok show';
  setTimeout(async()=>{
    const {data:{session}}=await sb.auth.getSession();
    if(session){if(await loadProf(session.user))showDash();}
    else{showScr('sLogin');}
  },1200);
}

// ── MIN KONTO (skift navn / adgangskode) ──

function openAccount(){
  document.getElementById('accName').value=CU.display_name||'';
  document.getElementById('accEmail').value=CU.email||'';
  document.getElementById('accPw1').value='';
  document.getElementById('accPw2').value='';
  document.getElementById('accMsg').className='lc-msg';
  rdPush();
  document.getElementById('accountModal').classList.add('open');
}

function closeAccount(){document.getElementById('accountModal').classList.remove('open');}

async function saveAccount(){
  const name=document.getElementById('accName').value.trim();
  const pw1=document.getElementById('accPw1').value;
  const pw2=document.getElementById('accPw2').value;
  const msg=document.getElementById('accMsg');
  if(!name){msg.textContent='Navn må ikke være tomt.';msg.className='lc-msg err show';return;}
  // Password check (kun hvis udfyldt)
  if(pw1||pw2){
    if(pw1.length<6){msg.textContent='Ny adgangskode skal være mindst 6 tegn.';msg.className='lc-msg err show';return;}
    if(pw1!==pw2){msg.textContent='Adgangskoderne er ikke ens.';msg.className='lc-msg err show';return;}
  }
  // Opdater navn hvis ændret
  if(name!==CU.display_name){
    const {error}=await sb.from('profiles').update({display_name:name}).eq('id',CU.id);
    if(error){msg.textContent='Fejl ved navn: '+error.message;msg.className='lc-msg err show';return;}
    CU.display_name=name;
    CPrf[CU.id]=name;
  }
  // Opdater adgangskode hvis udfyldt
  if(pw1){
    const {error}=await sb.auth.updateUser({password:pw1});
    if(error){msg.textContent='Fejl ved adgangskode: '+error.message;msg.className='lc-msg err show';return;}
  }
  msg.innerHTML='✅ Gemt!';
  msg.className='lc-msg ok show';
  // Opdater UI
  const avs=['dAv','aAv','chatAv','admAv'];
  avs.forEach(id=>{const el=document.getElementById(id);if(el){el.textContent=ini(CU.display_name);el.style.background=avc(CU.display_name);}});
  ['dName','aName','chatUN','admUN'].forEach(id=>{const el=document.getElementById(id);if(el)el.textContent=CU.display_name;});
  setTimeout(closeAccount,1200);
}

// ── CHECK FOR RESET / RECOVERY FLOW ved app-start ──

async function checkForPasswordRecovery(){
  // Supabase sender bruger tilbage med hash eller query param
  const hash=window.location.hash;
  const params=new URLSearchParams(window.location.search);
  // Hvis URL'en har ?reset=1 og session er en 'recovery' session, vis reset-skærm
  if(hash.includes('type=recovery')||params.get('reset')==='1'){
    // Vent på at session er klar
    await slp(300);
    const {data:{session}}=await sb.auth.getSession();
    if(session){
      // Rens URL
      window.history.replaceState({},'',window.location.pathname);
      showResetScreen();
      return true;
    }
  }
  return false;
}

// Lyt efter PASSWORD_RECOVERY event fra Supabase
sb.auth.onAuthStateChange((event)=>{
  if(event==='PASSWORD_RECOVERY'){
    showResetScreen();
  }
});
