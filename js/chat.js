// ── CHAT ──
async function goChat(){
  lukSamtale();
  showScr('sChat');
  const av=document.getElementById('chatAv');
  av.textContent=ini(CU.display_name);
  av.style.background=avc(CU.display_name);
  document.getElementById('chatUN').textContent=CU.display_name;
  await bChatList();
}

async function loadUnread(){
  const {data}=await sb.from('direct_messages').select('sender_id').eq('receiver_id',CU.id).eq('is_read',false);
  unread={};(data||[]).forEach(m=>{unread[m.sender_id]=(unread[m.sender_id]||0)+1;});
  updMsgBadge();
}

function updMsgBadge(){
  const tot=Object.values(unread).reduce((a,b)=>a+b,0);
  ['msgBadge1','msgBadge2'].forEach(id=>{
    const el=document.getElementById(id);if(!el)return;
    el.textContent=tot>9?'9+':tot;
    el.classList.toggle('show',tot>0);
  });
}

// Kun én chat lytter ad gangen, så beskeder ikke havner i den forkerte samtale.
// Navnet får et nummer, så en chat kan åbnes igen, før den gamle er helt lukket.
let CChatSub=null,CSubNr=0;
function stopChatSub(){
  if(!CChatSub)return;
  const s=CChatSub;CChatSub=null;
  CSubs=CSubs.filter(x=>x!==s);
  sb.removeChannel(s);
}

function subGlobal(){
  if(CSubs.some(s=>s.erGlobal))return;
  const sub=sb.channel('gdm_'+CU.id+'_'+(++CSubNr))
    .on('postgres_changes',{event:'INSERT',schema:'public',table:'direct_messages',filter:`receiver_id=eq.${CU.id}`},payload=>{
      if(actCT==='direct'&&actCId===payload.new.sender_id)return;
      unread[payload.new.sender_id]=(unread[payload.new.sender_id]||0)+1;
      updMsgBadge();
      if('Notification' in window&&Notification.permission==='granted'){
        const nm=CPrf[payload.new.sender_id]||'En bruger';
        new Notification('Ny besked fra '+nm,{body:payload.new.message||'📷 Billede'});
      }
    }).subscribe();
  sub.erGlobal=true;
  CSubs.push(sub);
}

async function bChatList(){
  const list=document.getElementById('chatList');
  list.innerHTML='<div style="padding:16px;text-align:center;color:var(--text-dim);font-size:calc(13px*var(--fs))"><div class="spinner" style="margin:0 auto 8px"></div></div>';
  // Projekter
  let projs=[];
  if(CU.role==='admin'){
    const {data}=await sb.from('projects').select('id,navn').order('created_at',{ascending:false});
    projs=data||[];
  }else{
    const {data}=await sb.from('project_access').select('project_id,projects(id,navn)').eq('user_id',CU.id);
    projs=(data||[]).map(r=>r.projects).filter(Boolean);
  }
  // Last project msgs
  const plm={};
  for(const p of projs){
    const {data}=await sb.from('project_messages').select('message,image_url,created_at').eq('project_id',p.id).order('created_at',{ascending:false}).limit(1);
    if(data&&data[0])plm[p.id]=data[0];
  }
  // Direct msgs
  const others=AllProf.filter(u=>u.id!==CU.id);
  const dlm={};
  for(const u of others){
    const {data}=await sb.from('direct_messages').select('message,image_url,created_at,sender_id')
      .or(`and(sender_id.eq.${CU.id},receiver_id.eq.${u.id}),and(sender_id.eq.${u.id},receiver_id.eq.${CU.id})`)
      .order('created_at',{ascending:false}).limit(1);
    if(data&&data[0])dlm[u.id]=data[0];
  }
  let html='';
  if(projs.length){
    html+=`<div style="padding:8px 10px 4px;font-size:calc(13px*var(--fs));font-weight:700;color:var(--text-dim)">Projekter</div>`;
    html+=projs.map(p=>{
      const last=plm[p.id];
      const isOn=actCT==='project'&&actCId===p.id;
      return `<div class="chat-item${isOn?' on':''}" data-navn="${esc(p.navn)}" onclick="openPC('${p.id}',this.dataset.navn)"><div class="chat-item-av" style="background:${avc(p.id)}">🏗️</div><div class="chat-item-info"><div class="chat-item-name">${esc(p.navn)}</div><div class="chat-item-last">${last?(last.image_url?'📷 Billede':esc(last.message)):'Ingen beskeder endnu'}</div></div>${last?`<div style="font-size:calc(13px*var(--fs));color:var(--text-dim);flex-shrink:0">${fmtD(last.created_at)}</div>`:''}</div>`;
    }).join('');
  }
  if(others.length){
    html+=`<div style="padding:12px 10px 4px;font-size:calc(13px*var(--fs));font-weight:700;color:var(--text-dim)">Direkte beskeder</div>`;
    html+=others.map(u=>{
      const last=dlm[u.id];
      const ur=unread[u.id]||0;
      const isOn=actCT==='direct'&&actCId===u.id;
      return `<div class="chat-item${isOn?' on':''}" onclick="openDC('${u.id}')"><div class="chat-item-av" style="background:${avc(u.display_name||u.id)}">${esc(ini(u.display_name))}</div><div class="chat-item-info"><div class="chat-item-name">${esc(u.display_name)}</div><div class="chat-item-last" style="${ur?'color:var(--text);font-weight:600':''}">${last?(last.image_url?'📷 Billede':esc(last.message)):'Skriv en besked...'}</div></div><div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px;flex-shrink:0">${last?`<div style="font-size:calc(13px*var(--fs));color:var(--text-dim)">${fmtD(last.created_at)}</div>`:''} ${ur?`<div class="chat-unread">${ur}</div>`:''}</div></div>`;
    }).join('');
  }
  if(!html)html='<div style="padding:20px;text-align:center;color:var(--text-dim);font-size:calc(13px*var(--fs))">Ingen samtaler endnu.</div>';
  list.innerHTML=html;
}

// På mobil vises enten listen eller én samtale
function lukSamtale(){
  stopChatSub();actCT=null;actCId=null;
  document.getElementById('sChat').classList.remove('i-samtale');
  document.getElementById('chatArea').innerHTML='<div class="no-chat"><div style="font-size:48px;opacity:.2">💬</div><div style="font-size:calc(13px*var(--fs))">Vælg en samtale</div></div>';
  document.querySelectorAll('.chat-item.on').forEach(e=>e.classList.remove('on'));
}

function rdChatHdr(avTxt,avBg,name,sub){
  document.getElementById('sChat').classList.add('i-samtale');
  document.getElementById('chatArea').innerHTML=`
    <div class="chat-hdr"><button class="btn btn-g chat-back" onclick="lukSamtale()">← Samtaler</button><div class="chat-hdr-av" style="background:${avBg}">${esc(avTxt)}</div><div><div class="chat-hdr-name">${esc(name)}</div><div class="chat-hdr-sub">${esc(sub)}</div></div></div>
    <div class="chat-msgs" id="chatMsgs"></div>
    <div class="img-preview-bar" id="imgPrev" style="display:none"></div>
    <div class="chat-inp-area">
      <button class="chat-img-btn" onclick="document.getElementById('chatImgIn').click()" title="Send billede">📷</button>
      <textarea class="chat-inp" id="chatInp" placeholder="Skriv en besked..." rows="1" onkeydown="onChatKey(event)"></textarea>
      <button class="chat-send" onclick="sendMsg()" aria-label="Send besked">➤</button>
    </div>`;
}

async function openPC(pid,pname){
  actCT='project';actCId=pid;cPendImgs=[];
  stopChatSub();
  bChatList();
  rdChatHdr('🏗️',avc(pid),pname,'Holdchat for projektet');
  const {data}=await sb.from('project_messages').select('*').eq('project_id',pid).order('created_at',{ascending:true});
  if(actCT!=='project'||actCId!==pid)return;
  stopChatSub();
  rdMsgs(data||[],false);
  const sub=sb.channel('proj_'+pid+'_'+(++CSubNr))
    .on('postgres_changes',{event:'INSERT',schema:'public',table:'project_messages',filter:`project_id=eq.${pid}`},pl=>{
      if(CChatSub!==sub)return;
      if(pl.new.sender_id!==CU.id)appMsg(pl.new,false);
      bChatList();
    }).subscribe();
  CChatSub=sub;CSubs.push(sub);
}

async function openDC(uid){
  actCT='direct';actCId=uid;cPendImgs=[];
  stopChatSub();
  await sb.from('direct_messages').update({is_read:true}).eq('sender_id',uid).eq('receiver_id',CU.id).eq('is_read',false);
  delete unread[uid];updMsgBadge();
  if(actCT!=='direct'||actCId!==uid)return;
  bChatList();
  const u=AllProf.find(p=>p.id===uid);
  rdChatHdr(ini(u?.display_name||'?'),avc(u?.display_name||uid),u?.display_name||'Bruger','Direkte besked');
  const {data}=await sb.from('direct_messages').select('*')
    .or(`and(sender_id.eq.${CU.id},receiver_id.eq.${uid}),and(sender_id.eq.${uid},receiver_id.eq.${CU.id})`)
    .order('created_at',{ascending:true});
  if(actCT!=='direct'||actCId!==uid)return;
  stopChatSub();
  rdMsgs(data||[],true);
  const sub=sb.channel('dm_'+CU.id+'_'+uid+'_'+(++CSubNr))
    .on('postgres_changes',{event:'INSERT',schema:'public',table:'direct_messages'},pl=>{
      if(CChatSub!==sub)return;
      const m=pl.new;
      if(((m.sender_id===uid&&m.receiver_id===CU.id)||(m.sender_id===CU.id&&m.receiver_id===uid))&&m.sender_id!==CU.id){
        appMsg(m,true);
        sb.from('direct_messages').update({is_read:true}).eq('id',m.id).then(()=>{});
        bChatList();
      }
    }).subscribe();
  CChatSub=sub;CSubs.push(sub);
}

function rdMsgs(msgs,isDM){
  const c=document.getElementById('chatMsgs');if(!c)return;
  if(!msgs.length){
    c.innerHTML=`<div class="chat-empty"><div style="font-size:40px;opacity:.2">💬</div><div style="font-size:calc(13px*var(--fs))">Ingen beskeder endnu</div></div>`;
    return;
  }
  c.innerHTML=msgs.map(m=>msgHTML(m,isDM)).join('');
  c.scrollTop=c.scrollHeight;
}

function appMsg(m,isDM){
  const c=document.getElementById('chatMsgs');if(!c)return;
  const emp=c.querySelector('.chat-empty');if(emp)emp.remove();
  const div=document.createElement('div');div.innerHTML=msgHTML(m,isDM);
  c.appendChild(div.firstChild);c.scrollTop=c.scrollHeight;
}

function msgHTML(m,isDM){
  const mine=m.sender_id===CU.id;
  const nm=mine?'Du':(CPrf[m.sender_id]||'Bruger');
  const bg=avc(CPrf[m.sender_id]||m.sender_id||'x');
  const av=ini(CPrf[m.sender_id]||'?');
  const img=m.image_url?`<img src="${bSrc(m.image_url)}" class="msg-img" onclick="openLb(this.src)">`:'' ;
  const txt=m.message?`<div class="msg-txt">${esc(m.message)}</div>`:'';
  return `<div class="msg-row${mine?' mine':''}">
    ${!mine?`<div class="msg-av" style="background:${bg}">${esc(av)}</div>`:''}
    <div>${!mine&&!isDM?`<div class="msg-sender">${esc(nm)}</div>`:''}
      <div class="msg-bbl${mine?' mine':' other'}">${txt}${img}</div>
      <div class="msg-time">${fmtD(m.created_at)}${canSpeak&&m.message?`<button class="spk" onclick="speakMsg(this)">🔊 Læs op</button>`:''}</div>
    </div>
  </div>`;
}

function onChatKey(e){if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();sendMsg();}}

async function onChatImg(e){
  const fs=Array.from(e.target.files),liste=cPendImgs;
  e.target.value='';
  for(const f of fs){liste.push(await rdFoto(f));if(cPendImgs===liste)rdImgPrev();}
}

function rdImgPrev(){
  const el=document.getElementById('imgPrev');if(!el)return;
  if(!cPendImgs.length){el.style.display='none';return;}
  el.style.display='flex';
  el.innerHTML=cPendImgs.map((s,i)=>
    `<div class="img-prev-item"><img src="${bSrc(s)}"><button class="img-prev-del" onclick="delCI(${i})">✕</button></div>`
  ).join('');
}
function delCI(i){cPendImgs.splice(i,1);rdImgPrev();}

async function sendMsg(){
  const inp=document.getElementById('chatInp');if(!inp)return;
  const txt=inp.value.trim();
  if(!txt&&!cPendImgs.length)return;
  inp.value='';
  const imgs=[...cPendImgs];cPendImgs=[];rdImgPrev();
  if(actCT==='project'){
    if(txt){
      const r=await sb.from('project_messages').insert({project_id:actCId,sender_id:CU.id,message:txt}).select().single();
      if(gemt(r,'Beskeden blev ikke sendt.'))appMsg(r.data,false);
    }
    for(const img of imgs){
      const r=await sb.from('project_messages').insert({project_id:actCId,sender_id:CU.id,message:'',image_url:img}).select().single();
      if(gemt(r,'Beskeden blev ikke sendt.'))appMsg(r.data,false);
    }
  }else if(actCT==='direct'){
    if(txt){
      const r=await sb.from('direct_messages').insert({sender_id:CU.id,receiver_id:actCId,message:txt}).select().single();
      if(gemt(r,'Beskeden blev ikke sendt.'))appMsg(r.data,true);
    }
    for(const img of imgs){
      const r=await sb.from('direct_messages').insert({sender_id:CU.id,receiver_id:actCId,message:'',image_url:img}).select().single();
      if(gemt(r,'Beskeden blev ikke sendt.'))appMsg(r.data,true);
    }
  }
  bChatList();
}
