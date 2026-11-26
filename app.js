'use strict';
const rows=analyze(SOURCE);
const byId=new Map(rows.map(b=>[b.batch_id,b]));
const storeKey='sjcooking.batchdesk.v1';
function load(){
  try {return JSON.parse(localStorage.getItem(storeKey))||{}} catch{return {}}
}
const stored=load();
let history=Array.isArray(stored.history)?stored.history.filter(x=>byId.has(x.batch)&&byId.has(x.follow)&&typeof x.note==='string'):[];
let cut=Number.isFinite(stored.cut)?Math.max(.3,Math.min(.85,stored.cut)):.55;
let tab=0, id='S-027', compare='S-026', split='검증', follow='S-029', draft='', unit='kg';
let quantity=null, stageIndex=0;
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=(v,d=2)=>Number.isFinite(v)?Number(v.toFixed(d)).toLocaleString('ko-KR'):'—';
const signed=v=>(v>0?'+':'')+fmt(v);
const titles=['원료 배합 관리','제조 조건 관리','품질 편차 분석'];
const current=()=>byId.get(id);
const group=()=>rows.filter(r=>r.product===current().product&&r.version===current().version);
const later=()=>group().filter(r=>r.batch_id>id);
function opts(items,sel){return items.map(v=>`<option ${v===sel?'selected':''}>${esc(v)}</option>`).join('')}
function tell(s){$('#notice').textContent=s;}
function persist(nextHistory,nextCut){
  try{localStorage.setItem(storeKey,JSON.stringify({history:nextHistory,cut:nextCut}));return true}
  catch{tell('이 브라우저에서 저장할 수 없습니다. 브라우저 저장 공간을 확인해 주세요.');return false}
}
function selectBatch(value){
  id=value;
  const peers=group().filter(r=>r.batch_id!==id);
  compare=(peers.filter(r=>r.batch_id<id).at(-1)||peers[0]).batch_id;
  follow=(later()[1]||later()[0])?.batch_id||'';
  quantity=null;stageIndex=0;draft='';tell('');render();
}
function activeButtons(names,selected,action){
  return names.map((n,i)=>`<button data-${action}="${i}" aria-pressed="${i===selected}">${n}</button>`).join('');
}
function card(title,content){return `<section class="card"><h3>${title}</h3>${content}</section>`}
function metric(label,value,unit=''){return `<div class="metric"><small>${label}</small><strong>${value}<em>${unit}</em></strong></div>`}
function bars(values,suffix){
  const largest=Math.max(...values.map(x=>x[1]??0),1);
  return `<div class="bars">${values.map(([label,value],i)=>`<div class="bar"><div><span>${label}</span><b>${fmt(value)} ${suffix}</b></div><div class="track"><i class="v${i}" style="width:${(value??0)/largest*92}%"></i></div></div>`).join('')}</div>`;
}
function table(head,body){return `<div class="tablewrap"><table><thead><tr>${head.map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${body.map(row=>`<tr>${row.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`}
function heading(b,title,desc){return `<div class="heading"><div><p class="over">${b.batch_id} &nbsp;/&nbsp; ${b.product} 배합표 ${b.version}</p><h2>${title}</h2></div><p>${desc}</p></div>`;}
function blend(b){
  const scale=unit==='kg'?1:1000, q=quantity??Number(b.batch_kg);
  return heading(b,'원료 투입량 대조',`제조량 ${b.batch_kg} kg 기준`)+
    `<div class="grid">${card(b.recipe.ingredient+' 배합 비교',`<div class="tools">${activeButtons(['kg','g'],unit==='kg'?0:1,'unit')}</div>${bars([['기준 투입량',b.target*scale],['실제 투입량',b.actual*scale]],unit)}<div class="metrics">${metric('기준 대비 차이',signed((b.actual-b.target)*scale),unit)}${metric('배합 편차율',signed(b.diff),'%')}</div>`)}
    ${card('제조량 환산',`<p>배합표 ${b.version}에서 제조량 100 kg당 ${b.recipe.ingredient} 기준은 ${b.recipe.recipe_kg} kg입니다.</p><label class="stack">예상 제조량 (kg)<input id="quantity" type="number" min="0.1" step="any" max="100000" value="${q}"></label><div class="result"><span>필요한 ${b.recipe.ingredient}</span><strong id="required">${fmt(q*b.recipe.recipe_kg/b.recipe.base_kg)} kg</strong></div>`)}</div>`+
    card('원료 투입 기록',table(['배치','배합표','기록 원문','kg 환산','기준량'],[[id,b.version,b.amount+' '+b.unit,fmt(b.actual,3)+' kg',fmt(b.target,3)+' kg']]));
}
function process(b){
  const peer=byId.get(compare), s=b.stages[stageIndex], p=peer.stages[stageIndex];
  const time=r=>r?.slice(11)||'—';
  const line=x=>[x.name,time(x.raw?.start),time(x.raw?.end),x.raw?.temp_raw||'기록 보완',x.minutes===null?'기록 보완':fmt(x.minutes)+'분'];
  return heading(b,'제조 단계별 기록',b.product==='수정과'?'수정과는 당화 미적용':b.stages.map(s=>s.name).join(' 후 '))+
  `<div class="grid">${card('작업 시간표',`<div class="tools">${activeButtons(b.stages.map(s=>s.name),stageIndex,'stage')}</div><div class="timeline">${b.stages.map((s,i)=>`<div class="${i===stageIndex?'focus':''}"><b>${s.name}</b><span>${time(s.raw?.start)} — ${time(s.raw?.end)}</span><strong>${s.minutes===null?'기록 보완':fmt(s.minutes)+'분'}</strong></div>`).join('')}</div><p>기록 일자 &nbsp; ${b.stages[0].raw?.start.slice(0,10)||'미기록'}</p>`)}
  ${card(s.name+' 비교',`<label>비교 배치 <select id="peer">${opts(group().map(r=>r.batch_id).filter(x=>x!==id),compare)}</select></label>${bars([[id,s.minutes],[compare,p.minutes]],'분')}<div class="result"><span>온도 대조</span><strong>${fmt(s.temp)} / ${fmt(p.temp)} °C</strong></div>`)}</div>`+
  card('공정 원기록',table(['단계','시작','종료','온도 원문','경과 시간'],b.stages.map(line)));
}
function status(b){return b.score===null?'기록 보완':b.score>=cut?'점검 후보':'기준 미만'}
function validation(){
  const set=group().filter(b=>b.split===split), eligible=set.filter(b=>b.score!==null);
  const flagged=eligible.filter(b=>b.score>=cut), missed=eligible.filter(b=>b.score<cut&&b.reference==='점검');
  return `<div class="tools">${activeButtons(['검증','최종 평가'],split==='검증'?0:1,'split')}</div><div class="cut"><label for="cut">점검 임계값</label><b>${cut.toFixed(2)}</b></div><input id="cut" aria-label="점검 임계값" type="range" min="0.30" max="0.85" step="0.01" value="${cut}"><div class="counts">${metric('후보',flagged.length)}${metric('오탐',flagged.filter(b=>b.reference==='정상').length)}${metric('누락',missed.length)}${metric('기록 보완',set.length-eligible.length)}</div><p>같은 제품과 배합표의 정상 학습 배치로 학습한 Isolation Forest 점수입니다. 점수와 검증표를 대조해 오탐과 누락을 셉니다.</p>`+
    table(['배치','이상 점수','선별 결과','검증표'],[...set].sort((a,b)=>(b.score??-1)-(a.score??-1)).map(b=>[`<button class="link" data-inspect="${b.batch_id}">${b.batch_id}</button>`,fmt(b.score,3),status(b),b.reference]));
}
function featureTable(b,f){
  const data=[['원료 편차 (%)',signed(b.diff),signed(f.diff)],...b.stages.flatMap((s,i)=>[[s.name+' 시간 (분)',fmt(s.minutes),fmt(f.stages[i].minutes)],[s.name+' 온도 (°C)',fmt(s.temp),fmt(f.stages[i].temp)]])];
  return table(['비교 항목',id,f.batch_id],data);
}
function quality(b){
  const f=byId.get(follow), saved=history.filter(h=>h.batch===id);
  return heading(b,'품질 편차와 점검 이력',`현재 배치 · ${status(b)}`)+
  `<div class="grid quality">${card('이상 후보 검증',validation())}
  ${card('후속 배치 점검',`<div class="metrics">${metric('대상 배치 점수',fmt(b.score,3))}${metric('배합 편차',signed(b.diff),'%')}</div>${f?`<label>후속 배치 <select id="follow">${opts(later().map(r=>r.batch_id),follow)}</select></label>${featureTable(b,f)}<label class="stack">점검 의견<textarea id="note" rows="3" maxlength="600" placeholder="확인한 차이와 다음 점검 사항">${esc(draft)}</textarea></label><div class="actions"><button id="suggest">비교값으로 초안 작성</button><button class="primary" id="save">점검 이력 저장</button></div>`:'<p>이 제품의 마지막 배치입니다. 이전 배치를 선택하면 후속 기록을 연결할 수 있습니다.</p>'}`)}
  </div>`+card(`저장한 점검 이력 <small>${id} / ${saved.length}건</small>`,saved.length?saved.map(h=>`<article class="entry"><strong>${esc(h.batch)} → ${esc(h.follow)}</strong><small>${esc(h.stamp)} · 저장 임계값 ${fmt(h.cut)}</small><p>${esc(h.note)}</p></article>`).join(''):'<p>이 배치에서 저장한 점검 의견이 없습니다.</p>');
}
function render(){
  const b=current();
  $('#tabs').innerHTML=activeButtons(titles,tab,'tab');
  for(const button of $('#products').children){
    button.setAttribute('aria-pressed',String(PRODUCTS[button.dataset.product].name===b.product));
  }
  $('#batch').innerHTML=opts(group().map(r=>r.batch_id),id);
  $('#desk').innerHTML=[blend,process,quality][tab](b);
  if(tab===2 && split==='최종 평가'){
    $('#cut').disabled=true;
    document.querySelector('.cut label').textContent='검증에서 정한 임계값';
  }
}
document.addEventListener('click',e=>{
  const btn=e.target.closest('button');if(!btn)return;
  const d=btn.dataset;
  if('tab' in d){tab=Number(d.tab);tell('');render()}
  else if('product' in d){const next=PRODUCTS[d.product];if(next.name!==current().product)selectBatch(next.prefix+id.slice(1))}
  else if('unit' in d){unit=d.unit==='0'?'kg':'g';render()}
  else if('stage' in d){stageIndex=Number(d.stage);render()}
  else if('split' in d){split=d.split==='0'?'검증':'최종 평가';render()}
  else if(d.inspect){selectBatch(d.inspect)}
  else if(btn.id==='example'){selectBatch(id[0]+'-027');tell(id+' 예제 배치를 열었습니다.')}
  else if(btn.id==='reset'){$('#resetBox').returnValue='cancel';$('#resetBox').showModal()}
  else if(btn.id==='suggest'){
    const b=current(), f=byId.get(follow);draft=`${id}의 ${b.recipe.ingredient} 투입 편차는 ${signed(b.diff)}%, 후속 ${follow}는 ${signed(f.diff)}%입니다. 두 배치의 가열시간(${fmt(b.stages.at(-1).minutes)}분 / ${fmt(f.stages.at(-1).minutes)}분)을 작업일지와 대조합니다.`;$('#note').value=draft;
  }else if(btn.id==='save'){
    if(!draft.trim()){tell('점검 의견을 입력하거나 비교값으로 초안을 작성해 주세요.');$('#note').focus();return}
    const entry={batch:id,follow,note:draft.trim(),stamp:new Date().toLocaleString('ko-KR'),cut};
    const updated=[entry,...history];if(!persist(updated,cut))return;history=updated;draft='';render();tell(id+' 점검 이력을 저장했습니다.');
  }
});
document.addEventListener('change',e=>{
  const v=e.target.value;
  if(e.target.id==='batch')selectBatch(v);
  if(e.target.id==='peer'){compare=v;render()}
  if(e.target.id==='follow'){follow=v;draft='';render()}
  if(e.target.id==='cut'){cut=Number(v);persist(history,cut);render();$('#cut').focus()}
});
document.addEventListener('input',e=>{
  if(e.target.id==='note')draft=e.target.value;
  if(e.target.id==='quantity'){
    quantity=e.target.value;const b=current();
    $('#required').textContent=quantity&&e.target.validity.valid?fmt(Number(quantity)*b.recipe.recipe_kg/b.recipe.base_kg)+' kg':'제조량을 확인해 주세요';
  }
  if(e.target.id==='cut')document.querySelector('.cut b').textContent=Number(e.target.value).toFixed(2);
});
$('#resetBox').addEventListener('close',()=>{
  if($('#resetBox').returnValue!=='reset')return;
  if(!persist([],.55))return;
  history=[];cut=.55;draft='';render();tell('점검 이력과 임계값을 초기화했습니다.');
});
$('#products').innerHTML=PRODUCTS.map((p,i)=>{
  const count=rows.filter(b=>b.product===p.name).length;
  return `<button class="product-card" data-product="${i}" type="button"><img src="assets/product-${p.photo}.webp" width="76" height="76" alt=""><span><strong>${p.title}</strong><small>${p.source} · ${count}배치</small></span></button>`;
}).join('');
render();

