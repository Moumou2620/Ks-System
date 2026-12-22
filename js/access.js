// ── TILGÆNGELIGHED ──
// Farver må aldrig stå alene: hver status har også en FORM og et TEGN,
// og hvert fag har også en KORT KODE (se config.js).

// Sort eller hvid tekst — den der er lettest at læse på farven
const onCol=h=>{
  const l=h2r(h).map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4);});
  return .2126*l[0]+.7152*l[1]+.0722*l[2]>.179?'#000000':'#ffffff';
};

// Et godkendt punkt vises altid som godkendt
const stOf=m=>m.godkendt?'godkendt':m.status;

// Tegn = streger [x1,y1,x2,y2] i et felt fra -1 til 1
const ST_GLYPH={
  fejl:[[0,-.3,0,.2],[0,.58,0,.58]],                 // !
  godkendt:[[-.42,.02,-.1,.34],[-.1,.34,.46,-.34]],  // flueben
  igangvaer:[[-.42,0,-.42,0],[0,0,0,0],[.42,0,.42,0]], // ...
  afventer:[[-.27,-.38,-.27,.38],[.27,-.38,.27,.38]],// pause
  fremtid:[[0,-.5,0,0],[0,0,.36,.2]],                // ur
};
const ST_POLY={
  fejl:[[0,-.95],[.98,.82],[-.98,.82]],
  igangvaer:[[0,-1],[1,0],[0,1],[-1,0]],
  afventer:[[-.82,-.82],[.82,-.82],[.82,.82],[-.82,.82]],
};

// Ikon til skærmen
function stSvg(id,size=18){
  const s=gS(id),p=ST_POLY[s.id],hollow=s.id==='fremtid';
  const fill=hollow?'#ffffff':s.farve,ink=hollow?s.farve:onCol(s.farve);
  const shape=p
    ?`<polygon points="${p.map(q=>q.join(',')).join(' ')}" fill="${fill}" stroke="${fill}" stroke-width=".16" stroke-linejoin="round"/>`
    :`<circle r=".88" fill="${fill}" stroke="${s.farve}" stroke-width=".22"/>`;
  const g=ST_GLYPH[s.id].map(l=>`<line x1="${l[0]}" y1="${l[1]}" x2="${l[2]}" y2="${l[3]}"/>`).join('');
  return `<svg class="st-ico" width="${size}" height="${size}" viewBox="-1.12 -1.12 2.24 2.24" aria-hidden="true">${shape}<g stroke="${ink}" stroke-width=".25" stroke-linecap="round">${g}</g></svg>`;
}

// Samme ikon til canvas (plantegning i rapporten)
function stDraw(ctx,id,cx,cy,r){
  const s=gS(id),p=ST_POLY[s.id],hollow=s.id==='fremtid';
  ctx.save();ctx.translate(cx,cy);ctx.scale(r,r);ctx.lineJoin='round';ctx.lineCap='round';
  ctx.beginPath();
  if(p){p.forEach((q,i)=>i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]));ctx.closePath();}
  else ctx.arc(0,0,.88,0,Math.PI*2);
  ctx.strokeStyle='#ffffff';ctx.lineWidth=.6;ctx.stroke();
  ctx.fillStyle=hollow?'#ffffff':s.farve;ctx.fill();
  ctx.strokeStyle=s.farve;ctx.lineWidth=.2;ctx.stroke();
  ctx.strokeStyle=hollow?s.farve:onCol(s.farve);ctx.lineWidth=.25;
  ST_GLYPH[s.id].forEach(l=>{ctx.beginPath();ctx.moveTo(l[0],l[1]);ctx.lineTo(l[2]+.001,l[3]);ctx.stroke();});
  ctx.restore();
}

// Samme ikon som billede (PDF-tekstsider)
const _stPng={};
function stPng(id){
  if(!_stPng[id]){
    const c=document.createElement('canvas');c.width=c.height=96;
    stDraw(c.getContext('2d'),id,48,48,40);_stPng[id]=c.toDataURL('image/png');
  }
  return _stPng[id];
}

const fCode=f=>`<span class="f-code" style="background:${f.farve};color:${onCol(f.farve)}">${f.kode}</span>`;
const fTag=f=>`<span class="tag">${fCode(f)}${f.emoji} ${f.navn}</span>`;
const sTag=id=>`<span class="tag">${stSvg(id,18)}${gS(id).navn}</span>`;

// ── LÆSE-INDSTILLINGER (gemmes på enheden) ──
const RD_DEF={font:'tydelig',size:'1',space:'luft',bg:'hvid'};
let RD={...RD_DEF};
try{RD={...RD_DEF,...JSON.parse(localStorage.getItem('ks-laesning')||'{}')};}catch(e){}

const RD_OPT={
  font:[['tydelig','Tydelig'],['ordblind','Ordblind'],['standard','Standard']],
  size:[['1','Normal'],['1.15','Stor'],['1.3','Størst']],
  space:[['luft','Mere luft'],['taet','Normal']],
  bg:[['hvid','Hvid'],['creme','Creme']],
};

function applyRead(){
  const h=document.documentElement;
  h.dataset.font=RD.font;h.dataset.space=RD.space;h.dataset.bg=RD.bg;
  h.style.setProperty('--fs',RD.size);
}
function setRead(k,v){
  RD[k]=v;
  try{localStorage.setItem('ks-laesning',JSON.stringify(RD));}catch(e){}
  applyRead();bRead();
}
function bRead(){
  Object.keys(RD_OPT).forEach(k=>{
    document.getElementById('rd_'+k).innerHTML=RD_OPT[k].map(([v,n])=>
      `<button type="button" class="rd-opt${RD[k]===v?' on':''}" data-v="${v}" aria-pressed="${RD[k]===v}" onclick="setRead('${k}','${v}')">${n}</button>`
    ).join('');
  });
}
function openRead(){bRead();document.getElementById('readModal').classList.add('open');}
function closeRead(){stopSpeak();document.getElementById('readModal').classList.remove('open');}
applyRead();

// ── LÆS OP ──
const canSpeak='speechSynthesis' in window;
let _spk=null;
function stopSpeak(){
  if(!canSpeak)return;
  _spk=null;speechSynthesis.cancel();
  document.querySelectorAll('.spk.on').forEach(b=>{b.classList.remove('on');b.textContent=b.dataset.t;});
}
function speak(txt,btn){
  if(!canSpeak)return;
  const again=btn&&btn.classList.contains('on');
  stopSpeak();if(again)return;
  const u=new SpeechSynthesisUtterance(txt);
  u.lang='da-DK';u.rate=.9;
  const v=speechSynthesis.getVoices().find(v=>/^da/i.test(v.lang));if(v)u.voice=v;
  _spk=u;
  u.onend=u.onerror=()=>{if(_spk===u)stopSpeak();};
  if(btn){btn.dataset.t=btn.textContent;btn.classList.add('on');btn.textContent='⏹ Stop';}
  speechSynthesis.speak(u);
}
function speakMrk(id,btn){
  const m=CMkrs.find(m=>m.id===id);if(!m)return;
  speak([`Punkt ${m.id}.`,gF(m.fag).navn+'.',gS(stOf(m)).navn+'.',m.title+'.',m.note||''].join(' '),btn);
}
function speakMsg(btn){
  const t=btn.closest('.msg-row').querySelector('.msg-txt');if(t)speak(t.textContent,btn);
}
