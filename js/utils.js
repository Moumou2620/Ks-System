// ── HELPERS ──
const gF=id=>FAGS.find(f=>f.id===id)||FAGS[FAGS.length-1];
const gS=id=>STS.find(s=>s.id===id)||STS[0];
const h2r=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
const slp=ms=>new Promise(r=>setTimeout(r,ms));
const tod=()=>new Date().toLocaleDateString('da-DK');
const fmtD=d=>{
  const n=new Date(d),t=new Date();
  return (t-n)<86400000
    ? n.toLocaleTimeString('da-DK',{hour:'2-digit',minute:'2-digit'})
    : n.toLocaleDateString('da-DK',{day:'numeric',month:'short'});
};
const avc=s=>{
  const c=['#e67e22','#c0392b','#2980b9','#8e44ad','#4caf50','#00bcd4','#f39c12','#607d8b'];
  let h=0;for(let i=0;i<s.length;i++)h=(h<<5)-h+s.charCodeAt(i);
  return c[Math.abs(h)%c.length];
};
const ini=n=>(n||'?').split(' ').map(w=>w[0]||'').join('').toUpperCase().slice(0,2)||'?';

// ── PERMISSION CHECK ──
// CPR (current project role) sættes når et projekt åbnes
let CPR=null;
const can=p=>CPR?(PERMS[CPR]||[]).includes(p):false;

// Siger til, hvis noget ikke blev gemt. Tilføj .select() til kald, så 0 ændrede rækker (ingen adgang) også opdages.
function gemt(res,hvad){
  if(!res.error&&!(Array.isArray(res.data)&&!res.data.length))return true;
  alert(hvad+'\n\n'+(res.error?res.error.message:'Du har ikke adgang til at ændre det.'));
  return false;
}

// ── LAZY LOAD LIBS ──
let _pdfjs=null,_jspdf=null;
async function getPdfjs(){
  if(_pdfjs)return _pdfjs;
  await loadJS('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js');
  window.pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  _pdfjs=window.pdfjsLib;return _pdfjs;
}
async function getJspdf(){
  if(_jspdf)return _jspdf;
  await loadJS('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');
  _jspdf=window.jspdf.jsPDF;return _jspdf;
}
function loadJS(src){
  return new Promise((res,rej)=>{
    if(document.querySelector(`script[src="${src}"]`)){res();return;}
    const s=document.createElement('script');s.src=src;s.onload=res;s.onerror=rej;
    document.head.appendChild(s);
  });
}

// ── FILE READ ──
function rdDU(f){
  return new Promise((res,rej)=>{
    const r=new FileReader();r.onload=ev=>res(ev.target.result);r.onerror=rej;
    r.readAsDataURL(f);
  });
}

// ── TOOLTIP ──
function showTip(e,t){
  const el=document.getElementById('tip');
  el.textContent=t;el.style.left=(e.clientX+14)+'px';el.style.top=(e.clientY-10)+'px';
  el.classList.add('show');
}
function hideTip(){document.getElementById('tip').classList.remove('show');}

// ── LIGHTBOX ──
function openLb(src){document.getElementById('lbImg').src=src;document.getElementById('lb').classList.add('open');}
function closeLb(){document.getElementById('lb').classList.remove('open');}

// ── SCREEN SWITCH ──
function showScr(id){
  document.querySelectorAll('.screen').forEach(s=>s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
}
