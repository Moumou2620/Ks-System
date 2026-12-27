// ── RAPPORT ──
function openRapport(){
  if(!can('export'))return;
  A.rF=new Set(FAGS.filter(f=>CMkrs.some(m=>m.fag===f.id)).map(f=>f.id));
  A.rS=new Set(STS.map(s=>s.id));
  A.rP=new Set(Array.from({length:A.tP||1},(_,i)=>i+1));
  bRFG();bRSG();bRPG();upRI();
  document.getElementById('rSideSec').style.display=A.tP>1?'':'none';
  document.getElementById('rptModal').classList.add('open');
}

function closeRpt(){document.getElementById('rptModal').classList.remove('open');}

function bRFG(){
  document.getElementById('rFG').innerHTML=FAGS.filter(f=>CMkrs.some(m=>m.fag===f.id)).map(f=>{
    const c=A.rF.has(f.id);
    return `<label class="ci${c?' on':''}" id="rf_${f.id}" ><input type="checkbox" ${c?'checked':''} onchange="tRF('${f.id}',this.checked)">${fCode(f)}${f.emoji} ${f.navn}<span style="margin-left:auto;font-size:calc(13px*var(--fs))">${CMkrs.filter(m=>m.fag===f.id).length}</span></label>`;
  }).join('');
}

function bRSG(){
  document.getElementById('rSG').innerHTML=STS.map(s=>{
    const c=A.rS.has(s.id);
    return `<label class="ci${c?' on':''}" id="rs_${s.id}" ><input type="checkbox" ${c?'checked':''} onchange="tRS('${s.id}',this.checked)">${stSvg(s.id,20)}${s.navn}<span style="margin-left:auto;font-size:calc(13px*var(--fs))">${CMkrs.filter(m=>m.status===s.id).length}</span></label>`;
  }).join('');
}

function bRPG(){
  if(A.tP<=1)return;
  document.getElementById('rPG').innerHTML=Array.from({length:A.tP},(_,i)=>{
    const p=i+1;const c=A.rP.has(p);
    return `<label class="ci${c?' on':''}" id="rp_${p}"><input type="checkbox" ${c?'checked':''} onchange="tRP(${p},this.checked)">📄 ${esc(pgNm(p))}<span style="margin-left:auto;font-size:calc(13px*var(--fs))">${CMkrs.filter(m=>(m.page_num||1)===p).length}</span></label>`;
  }).join('');
}

function tRF(id,on){
  if(on)A.rF.add(id);else A.rF.delete(id);
  const el=document.getElementById('rf_'+id);
  if(el){el.classList.toggle('on',on);el.querySelector('input').checked=on;}
  upRI();
}
function tRS(id,on){
  if(on)A.rS.add(id);else A.rS.delete(id);
  const el=document.getElementById('rs_'+id);
  if(el){el.classList.toggle('on',on);el.querySelector('input').checked=on;}
  upRI();
}
function tRP(p,on){
  if(on)A.rP.add(p);else A.rP.delete(p);
  const el=document.getElementById('rp_'+p);
  if(el){el.classList.toggle('on',on);el.querySelector('input').checked=on;}
  upRI();
}
function togAllF(on){FAGS.filter(f=>CMkrs.some(m=>m.fag===f.id)).forEach(f=>tRF(f.id,on));}
function togAllS(on){STS.forEach(s=>tRS(s.id,on));}
function togAllP(on){Array.from({length:A.tP||1},(_,i)=>i+1).forEach(p=>tRP(p,on));}
function getRMkrs(){return CMkrs.filter(m=>A.rF.has(m.fag)&&A.rS.has(m.status)&&(A.tP<=1||A.rP.has(m.page_num||1)));}
function upRI(){
  const c=getRMkrs().length;
  document.getElementById('rInfo').textContent=`Rapporten vil indeholde ${c} punkt${c===1?'':'er'}.`;
}

async function genRpt(){
  const mkrs=getRMkrs();
  if(!mkrs.length){alert('Ingen punkter matcher.');return;}
  closeRpt();
  document.getElementById('rpOv').classList.add('open');
  const setPrg=(p,t)=>{
    document.getElementById('pbF').style.width=p+'%';
    document.getElementById('rpTxt').textContent=t;
  };
  setPrg(5,'Indlæser PDF-bibliotek...');
  const JsPDF=await getJspdf();await slp(50);
  const doc=new JsPDF({orientation:'p',unit:'mm',format:'a4'});
  const W=210,H=297,M=14,CW=W-M*2;
  doc.setFillColor(15,19,25);doc.rect(0,0,W,44,'F');
  doc.setFillColor(140,195,255);doc.rect(0,44,W,1,'F');
  doc.setTextColor(140,195,255);doc.setFont('helvetica','bold');doc.setFontSize(22);
  doc.text('KS RAPPORT',M,20);
  doc.setTextColor(200,210,230);doc.setFont('helvetica','normal');doc.setFontSize(10);
  doc.text('Kvalitetssikring',M,27);
  if(CP.navn){
    doc.setTextColor(255,255,255);doc.setFontSize(13);doc.setFont('helvetica','bold');
    doc.text(CP.navn,W-M,16,{align:'right'});
  }
  let ry=22;doc.setFont('helvetica','normal');doc.setFontSize(9);doc.setTextColor(225,230,240);
  if(CP.addr){doc.text(CP.addr,W-M,ry,{align:'right'});ry+=5;}
  if(CP.sag){doc.text('Sag: '+CP.sag,W-M,ry,{align:'right'});ry+=5;}
  if(CP.byg){doc.text('Bygherre: '+CP.byg,W-M,ry,{align:'right'});ry+=5;}
  if(CP.ans){doc.text('KS-ansvarlig: '+CP.ans,W-M,ry,{align:'right'});ry+=5;}
  doc.setTextColor(200,210,230);doc.text(new Date().toLocaleDateString('da-DK'),W-M,ry,{align:'right'});
  let y=52;
  if(document.getElementById('rStats').checked){
    setPrg(15,'Statistik...');await slp(30);
    doc.setTextColor(0,80,140);doc.setFont('helvetica','bold');doc.setFontSize(12);
    doc.text('Oversigt',M,y);y+=5;
    doc.setFillColor(222,225,230);doc.rect(M,y,CW,.5,'F');y+=4;
    const stats=[
      {label:'Punkter i alt',val:mkrs.length},
      ...STS.map(s=>({label:s.navn,val:mkrs.filter(m=>stOf(m)===s.id).length,st:s.id}))
    ];
    stats.forEach((st,i)=>{
      const cx=M+(i%3)*(CW/3);const cy=y+Math.floor(i/3)*14;
      doc.setFillColor(240,241,244);doc.roundedRect(cx,cy,CW/3-3,12,2,2,'F');
      if(st.st)doc.addImage(stPng(st.st),'PNG',cx+2,cy+2.5,7,7);
      doc.setTextColor(15,15,20);doc.setFont('helvetica','bold');doc.setFontSize(14);
      doc.text(String(st.val),cx+11,cy+8);
      doc.setTextColor(40,40,48);doc.setFont('helvetica','normal');doc.setFontSize(9);
      doc.text(st.label,cx+20,cy+7.7);
    });
    y+=32;
    const fm=FAGS.filter(f=>mkrs.some(m=>m.fag===f.id));
    if(fm.length){
      doc.setTextColor(0,80,140);doc.setFont('helvetica','bold');doc.setFontSize(10);
      doc.text('Fordeling på fag',M,y);y+=5;
      fm.forEach(f=>{
        const c=mkrs.filter(m=>m.fag===f.id).length;
        const bw=(c/mkrs.length)*(CW-50);
        const[r,g,b]=h2r(f.farve);
        doc.setTextColor(15,15,20);doc.setFont('helvetica','bold');doc.setFontSize(9);
        doc.text(`${f.kode}  ${f.navn}`,M,y+3.7);
        doc.setFillColor(222,225,230);doc.rect(M+42,y,CW-52,5,'F');
        doc.setFillColor(r,g,b);doc.rect(M+42,y,bw,5,'F');
        doc.setTextColor(40,40,48);doc.setFont('helvetica','normal');
        doc.text(String(c),W-M,y+3.5,{align:'right'});
        y+=7;
      });
      y+=4;
    }
  }
  if(document.getElementById('rPkts').checked){
    setPrg(30,'Punkter...');await slp(30);
    const iF=document.getElementById('rFoto').checked;
    const fgs=FAGS.filter(f=>mkrs.some(m=>m.fag===f.id));
    for(let fi=0;fi<fgs.length;fi++){
      const f=fgs[fi];
      const fm=mkrs.filter(m=>m.fag===f.id);
      setPrg(30+fi/fgs.length*40,f.navn);await slp(10);
      if(y>H-55){doc.addPage();y=M;}
      const[r,g,b]=h2r(f.farve);
      doc.setFillColor(r,g,b);doc.rect(M,y,CW,7,'F');
      doc.setTextColor(onCol(f.farve));doc.setFont('helvetica','bold');doc.setFontSize(10);
      doc.text(`${f.kode}  ${f.navn}  (${fm.length} punkt${fm.length===1?'':'er'})`,M+3,y+5);
      y+=9;
      for(const m of fm){
        const s=gS(stOf(m));
        if(y>H-45){doc.addPage();y=M;}
        doc.setFillColor(240,241,244);doc.rect(M,y,CW,7,'F');
        doc.setFillColor(r,g,b);doc.rect(M,y,2,7,'F');
        doc.setTextColor(15,15,20);doc.setFont('helvetica','bold');doc.setFontSize(9);
        const tl=doc.splitTextToSize(`#${m.id}  ${m.title}`,CW-58);
        doc.text(tl[0]+(tl.length>1?' ...':''),M+5,y+4.8);
        doc.addImage(stPng(s.id),'PNG',W-M-46,y+.8,5.4,5.4);
        doc.setFontSize(9);doc.setFont('helvetica','bold');
        doc.text(s.navn,W-M-39,y+4.8);
        y+=9;
        if(tl.length>1){
          doc.splitTextToSize(m.title,CW-10).forEach(l=>{
            if(y>H-20){doc.addPage();y=M;}
            doc.text(l,M+5,y+1);y+=4.6;
          });
          y+=1.5;
        }
        const cn=CPrf[m.created_by]||'';
        doc.setTextColor(70,70,80);doc.setFont('helvetica','normal');doc.setFontSize(9);
        doc.text([
          'Oprettet: '+new Date(m.created_at).toLocaleDateString('da-DK')+(cn?' af '+cn:''),
          m.godkendt?'Godkendt: '+m.godkendt_af+' '+m.godkendt_dato:''
        ].filter(Boolean).join('   ·   '),M+5,y);
        y+=5;
        if(m.note){
          doc.setTextColor(15,15,20);doc.setFontSize(10);
          doc.splitTextToSize(m.note,CW-10).forEach(l=>{
            if(y>H-20){doc.addPage();y=M;}
            doc.text(l,M+5,y);y+=5;
          });
        }
        if(iF&&m.photos&&m.photos.length){
          const ps=36;const ppr=Math.floor((CW-5)/(ps+3));
          for(let pi=0;pi<Math.min(m.photos.length,8);pi++){
            const col=pi%ppr;
            if(col===0&&pi>0)y+=ps+3;
            if(y+ps>H-10){doc.addPage();y=M;}
            try{doc.addImage(m.photos[pi],'JPEG',M+5+col*(ps+3),y,ps,ps);}catch(e){}
          }
          y+=ps+4;
        }
        y+=4;doc.setFillColor(200,203,210);doc.rect(M,y-2,CW,.3,'F');
      }
      y+=6;
    }
  }
  if(document.getElementById('rTegn').checked&&(CP.plan_data||CP.plan_url)){
    setPrg(75,'Tegninger...');await slp(30);
    const pdfjs=CP.plan_type==='pdf'?await getPdfjs():null;
    const pgs=A.tP<=1?[1]:[...A.rP].sort((a,b)=>a-b);
    for(const pg of pgs){
      doc.addPage();y=M;
      doc.setTextColor(0,80,140);doc.setFont('helvetica','bold');doc.setFontSize(12);
      doc.text(`Tegning: ${pgNm(pg)}`,M,y);y+=6;
      doc.setFillColor(222,225,230);doc.rect(M,y,CW,.5,'F');y+=5;
      let sc;
      if(CP.plan_type==='pdf'&&A.pdfd){
        const p2=await A.pdfd.getPage(pg);
        const vp=p2.getViewport({scale:2});
        sc=document.createElement('canvas');
        sc.width=vp.width;sc.height=vp.height;
        const ctx=sc.getContext('2d');
        ctx.fillStyle='#fff';ctx.fillRect(0,0,sc.width,sc.height);
        await p2.render({canvasContext:ctx,viewport:vp}).promise;
      }else{
        sc=document.createElement('canvas');
        await new Promise(res=>{
          const img=new Image();img.crossOrigin='anonymous';
          img.onload=()=>{
            sc.width=img.width;sc.height=img.height;
            sc.getContext('2d').drawImage(img,0,0);res();
          };
          img.src=CP.plan_data||CP.plan_url;
        });
      }
      const ctx=sc.getContext('2d');
      mkrs.filter(m=>(m.page_num||1)===pg).forEach(m=>{
        const f=gF(m.fag);
        const cx=m.px*sc.width;const cy=m.py*sc.height;
        const rad=sc.width/60;
        ctx.beginPath();ctx.arc(cx,cy,rad,0,Math.PI*2);
        ctx.fillStyle=f.farve;ctx.fill();
        ctx.strokeStyle='#fff';ctx.lineWidth=rad/4;ctx.stroke();
        ctx.fillStyle=onCol(f.farve);ctx.font=`bold ${rad}px sans-serif`;
        ctx.textAlign='center';ctx.textBaseline='middle';
        ctx.fillText(m.id,cx,cy);
        stDraw(ctx,stOf(m),cx+rad*.95,cy-rad*.95,rad*.6);
        ctx.font=`bold ${rad*.8}px sans-serif`;
        const tw=ctx.measureText(f.kode).width+rad*.5;
        ctx.fillStyle='#fff';ctx.fillRect(cx-tw/2,cy+rad*1.12,tw,rad);
        ctx.strokeStyle='#52525b';ctx.lineWidth=rad/14;ctx.strokeRect(cx-tw/2,cy+rad*1.12,tw,rad);
        ctx.fillStyle='#09090b';ctx.fillText(f.kode,cx,cy+rad*1.65);
      });
      const asp=sc.height/sc.width;
      const iw=CW;const ih=Math.min(iw*asp,H-y-30);
      try{doc.addImage(sc.toDataURL('image/jpeg',.85),'JPEG',M,y,iw,ih);}catch(e){}
      y+=ih+5;
      const fp=FAGS.filter(f=>mkrs.some(m=>m.fag===f.id&&(m.page_num||1)===pg));
      if(fp.length&&y<H-20){
        doc.setFontSize(9);doc.setFont('helvetica','normal');doc.setTextColor(15,15,20);
        const stp=STS.filter(s=>mkrs.some(m=>stOf(m)===s.id&&(m.page_num||1)===pg));
        stp.forEach((s,i)=>{
          const cx=M+(i%4)*(CW/4),cy2=y+Math.floor(i/4)*6;
          doc.addImage(stPng(s.id),'PNG',cx,cy2-1,5,5);doc.text(s.navn,cx+6.5,cy2+2.8);
        });
        y+=Math.ceil(stp.length/4)*6+2;
        fp.forEach((f,i)=>{
          const cx=M+(i%4)*(CW/4),cy2=y+Math.floor(i/4)*6;
          doc.setFont('helvetica','bold');doc.text(f.kode,cx,cy2+2.8);
          doc.setFont('helvetica','normal');doc.text(f.navn,cx+9,cy2+2.8);
        });
      }
    }
  }
  setPrg(97,'Gemmer...');await slp(50);
  doc.save(((CP.navn||'KS').replace(/[^a-zA-Z0-9æøåÆØÅ\s-]/g,'').trim()||'KS')+'-'+tod().replace(/\./g,'-')+'.pdf');
  setPrg(100,'Færdig! ✓');await slp(500);
  document.getElementById('rpOv').classList.remove('open');
}
