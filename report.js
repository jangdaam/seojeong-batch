function jpegPagesPdf(images){
    if(!images.length)throw Error('보고서로 저장할 점검 의견이 없습니다.');
    const enc=new TextEncoder(),parts=[],offsets=[0];let length=0;
    const add=s=>{const b=typeof s==='string'?enc.encode(s):s;parts.push(b);length+=b.length;};
    const obj=(n,s)=>{offsets[n]=length;add(`${n} 0 obj\n${s}\nendobj\n`);};
    add('%PDF-1.4\n%SJCOOKING\n');obj(1,'<< /Type /Catalog /Pages 2 0 R >>');
    obj(2,`<< /Type /Pages /Kids [${images.map((_,i)=>`${3+i*3} 0 R`).join(' ')}] /Count ${images.length} >>`);
    images.forEach((image,i)=>{
      const n=3+i*3;
      obj(n,`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.276 841.89] /Resources << /XObject << /Im0 ${n+1} 0 R >> >> /Contents ${n+2} 0 R >>`);
      offsets[n+1]=length;add(`${n+1} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${image.width} /Height ${image.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${image.bytes.length} >>\nstream\n`);add(image.bytes);add('\nendstream\nendobj\n');
      const stream='q\n595.276 0 0 841.89 0 0 cm\n/Im0 Do\nQ\n';obj(n+2,`<< /Length ${enc.encode(stream).length} >>\nstream\n${stream}endstream`);
    });
    const xref=length,count=3+images.length*3;add(`xref\n0 ${count}\n0000000000 65535 f \n`);
    for(let i=1;i<count;i++)add(String(offsets[i]).padStart(10,'0')+' 00000 n \n');
    add(`trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
    const output=new Uint8Array(length);let at=0;for(const part of parts){output.set(part,at);at+=part.length;}return output;
  }

function drawReport(entries,scope) {
 const pages=[], width=794,height=1123,edge=55, bottom=height-64;
 const font=(size,bold=false)=>`${bold?700:400} ${size}px "Malgun Gothic","Apple SD Gothic Neo",sans-serif`;
 let ctx,y;
 function newPage(){
   const canvas=document.createElement('canvas');canvas.width=width*1.5;canvas.height=Math.ceil(height*1.5);
   ctx=canvas.getContext('2d');ctx.scale(1.5,1.5);ctx.textBaseline='top';ctx.fillStyle='#fff';ctx.fillRect(0,0,width,height);
   const ink=(v,x,t,size,bold)=>{ctx.fillStyle='#244938';ctx.font=font(size,bold);ctx.fillText(v,x,t)};
   ink('서정쿠킹   /   생산품질부',edge,42,15,true);ink('제조 배치 점검 보고서',edge,73,30,true);
   ink(`${scope}   |   점검 의견 ${entries.length}건`,edge,124,15,false);
   ctx.fillRect(edge,153,width-2*edge,2);ink(`${pages.length+1} p`,width-edge-25,height-40,13,false);y=180;pages.push(canvas);
 }
 function line(value,size=16,bold=false,color='#23372b'){
   if(y+size*1.7>bottom)newPage();
   ctx.fillStyle=color;ctx.font=font(size,bold);ctx.fillText(value,edge,y);y+=Math.ceil(size*1.65);
 }
 function paragraph(value){
   for(const item of String(value).split(/\r?\n/)){
     let str='';ctx.font=font(17);
     for(const c of item){if(str&&ctx.measureText(str+c).width>width-2*edge){line(str,17);str=''}str+=c}
     line(str,17);
   }
 }
 newPage();
 if(!entries.length)line('점검 의견을 입력하면 이곳에 표시됩니다.');
 entries.forEach((h,i)=>{
   if(y+148>bottom)newPage();
   line(`${i+1}.  ${byId.get(h.batch).product}   ${h.batch}  →  ${h.follow}`,20,true);
   line(`${h.pending?'작성 중':h.stamp}   |   ${h.decision||'점검 기록'}   |   임계값 ${fmt(h.cut)}`,14);
   line(`확인 자료   ${h.checks?.join(', ')||'미지정'}`,14);
   paragraph(h.note);y+=16;
 });
 return pages;
}

function reportEntries(){
 const saved=history.filter(h=>allNotes||h.batch===id).slice().reverse();
 if(follow&&draft.trim())saved.push({pending:true,batch:id,follow,decision,checks:[...checked],note:draft.trim(),cut});
 return saved;
}

function refreshReport(){
 const host=$('#report-pages');if(!host)return;
 const entries=reportEntries();
 const pages=drawReport(entries,allNotes?'전체 배치':id);
 for(const [i,page] of pages.entries()){page.setAttribute('role','img');page.setAttribute('aria-label',`점검 보고서 ${i+1}페이지`)}
 host.replaceChildren(...pages);
 $('#report-summary').textContent=`의견 ${entries.length}건 · ${pages.length}페이지`;
 $('#report-pdf').disabled=!entries.length;
 $('#report-text').textContent=entries.map((h,i)=>`${i+1}. ${byId.get(h.batch).product} · ${h.batch} → ${h.follow}\n${h.pending?'작성 중':h.stamp} / ${h.decision||'점검 기록'} / 임계값 ${fmt(h.cut)}\n확인 자료: ${h.checks?.join(', ')||'미지정'}\n${h.note}`).join('\n\n');
}

function downloadReport(){
 refreshReport();
 const images=[...document.querySelectorAll('#report-pages canvas')].map(canvas=>({width:canvas.width,height:canvas.height,bytes:Uint8Array.from(atob(canvas.toDataURL('image/jpeg',.94).split(',')[1]),c=>c.charCodeAt(0))}));
 const url=URL.createObjectURL(new Blob([jpegPagesPdf(images)],{type:'application/pdf'}));
 const a=document.createElement('a');a.href=url;a.download=`서정쿠킹_배치점검보고서_${allNotes?'전체':id}.pdf`;a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);
}
