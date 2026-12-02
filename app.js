'use strict';
const rows=analyze(SOURCE);
const byId=new Map(rows.map(b=>[b.batch_id,b]));
const storeKey='sjcooking.batchdesk.v1';
function load(){
  try {return JSON.parse(localStorage.getItem(storeKey))||{}} catch{return {}}
}
const stored=load();
let materials=stored.materials??{};
let reportTimer;
let history=Array.isArray(stored.history)?stored.history.filter(x=>byId.has(x.batch)&&byId.has(x.follow)&&typeof x.note==='string'):[];
let cut=Number.isFinite(stored.cut)?Math.max(.3,Math.min(.85,stored.cut)):.55;
let tab=0, id='S-027', compare='S-026', split='검증', follow='S-029', draft='', unit='kg';
let quantity=null, stageIndex=0;
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=(v,d=2)=>Number.isFinite(v)?Number(v.toFixed(d)).toLocaleString('ko-KR'):'—';
const signed=v=>(v>0?'+':'')+fmt(v);
const titles=['원료 배합 관리','제조 조건 관리','점검 후보 검증','후속 조치 이력'];
const tabKeys=['blend','process','validation','follow'];
tab=Math.max(0,tabKeys.indexOf(location.hash.slice(1)));
const auditFilters=['전체','오탐','누락','기록 보완'];
let auditFilter='전체',adjust=0,processMetric=0,decision='추가 점검',allNotes=true;
const checked=new Set();
const current=()=>byId.get(id);
const group=()=>rows.filter(r=>r.product===current().product&&r.version===current().version);
const later=()=>group().filter(r=>r.batch_id>id);
function opts(items,sel){return items.map(v=>`<option ${v===sel?'selected':''}>${esc(v)}</option>`).join('')}
function tell(s){$('#notice').textContent=s;}
function persist(nextHistory,nextCut,nextMaterials=materials){
  try{localStorage.setItem(storeKey,JSON.stringify({history:nextHistory,cut:nextCut,materials:nextMaterials}));return true}
  catch{tell('이 브라우저에서 저장할 수 없습니다. 브라우저 저장 공간을 확인해 주세요.');return false}
}
function selectBatch(value){
  if(byId.get(value).product!==current().product){materialIndex=0;binSelection=null}
  id=value;
  const peers=group().filter(r=>r.batch_id!==id);
  compare=(peers.filter(r=>r.batch_id<id).at(-1)||peers[0]).batch_id;
  follow=(later()[1]||later()[0])?.batch_id||'';
  quantity=null;adjust=0;stageIndex=0;processMetric=0;draft='';checked.clear();decision='추가 점검';tell('');render();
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
 const m=activeMaterial(b), target=m.per100===null?null:Number(b.batch_kg)*m.per100/100;
 const scale=unit==='kg'?1:1000, q=quantity??Number(b.batch_kg);
 return heading(b,'원료 배합 관리','기록된 배합을 확인하고 다음 제조량을 계산하세요.')+manual()+materialSection(b,m)+
 `<div class="grid">${card(m.name+' 투입 기록',`<div class="tools">${activeButtons(['kg','g'],unit==='kg'?0:1,'unit')}</div>${bars([[m.name===b.recipe.ingredient?'기준 투입량':'계획 투입량',target===null?null:target*scale],['실제 투입량',m.actual===null?null:m.actual*scale]],unit)}<div class="metrics">${metric('기준 대비 차이',m.actual===null?'—':signed((m.actual-target)*scale),unit)}${metric('배합 편차율',m.actual===null?'—':signed((m.actual/target-1)*100),'%')}</div>`)}
 ${card('다음 배합 미리 계산하기',`<p>${m.per100===null?'원재료 기준량을 등록하면 제조량에 맞춰 환산합니다.':`제조량 100 kg당 ${m.name} 기준은 ${fmt(m.per100,3)} kg${m.name===b.recipe.ingredient?'이 기준입니다.':'을 계획값으로 사용합니다.'}`}</p><div class="tools">${[.5,1,1.5].map((n,i)=>`<button data-volume="${n}">${['절반 제조','원래 제조량','1.5배 제조'][i]}</button>`).join('')}</div><label class="stack">예상 제조량 (kg)<input id="quantity" type="number" min="0.1" step="any" max="100000" value="${esc(q)}"></label><label class="cut" for="adjust">시험 투입량 조정 <b id="adjust-label">${signed(adjust)}%</b></label><input id="adjust" type="range" min="-15" max="15" value="${adjust}" step="1"><div id="plan-values" class="metrics"></div><p class="hint">시험값은 원래 배치와 별도로 계산합니다.</p>`)}</div>`+
 card('원료 투입 원문',table(['배치','원재료','기록 원문','kg 환산','기준량'],[[id,m.name,m.raw,fmt(m.actual,3)+' kg',fmt(target,3)+' kg']]));
}
function updatePlan(){
 const b=current(), q=Number($('#quantity').value);
 $('#adjust-label').textContent=signed(adjust)+'%';
 if(!q||!$('#quantity').validity.valid){$('#plan-values').textContent='예상 제조량을 확인해 주세요.';return}
 const amount=activeMaterial(b).per100;
 if(amount===null){$('#plan-values').textContent='기준 투입량을 등록하세요.';return}
 const target=q*amount/100;
 $('#plan-values').innerHTML=metric('기준 투입량',fmt(target,3),'kg')+metric('시험 투입량',fmt(target*(1+adjust/100),3),'kg');
}
function process(b){
 const route=routeFor(b), step=route[stageIndex], peer=byId.get(compare);
 const flow=route.map((item,i)=>`<button data-stage="${i}" aria-pressed="${i===stageIndex}"><small>단계 ${i+1}</small><b>${item.name}</b></button>`).join('<span aria-hidden="true">›</span>');
 const diagram=card(b.product+' 공정 지도',`<div class="flow">${flow}</div><p class="hint">단계를 선택하면 설비와 관련 기록을 볼 수 있습니다.</p>`);
 const headingHtml=heading(b,'제조 조건 관리','공정 단계를 고르고 설비 카드를 눌러 보세요.');
 const gearHtml=equipmentPanel(step,b);
 if(!step.record)return headingHtml+diagram+`<div class="grid">${gearHtml}${card('작업 기록 연결',`<p>${b.batch_id}의 계량·시간·온도는 아래 단계에서 확인할 수 있습니다.</p><div class="tools wrap">${route.flatMap((x,i)=>x.record?[`<button data-stage="${i}">${x.name} 기록 보기</button>`]:[]).join('')}</div>`)}</div>`;
 const ingredient=step.record==='배합', s=b.stages.find(x=>x.name===step.record), p=peer.stages.find(x=>x.name===step.record);
 const mode=processMetric, measures=ingredient?['투입량','배합 편차율']:['가공시간','온도'];
 const key=ingredient?['actual','diff'][mode]:['minutes','temp'][mode];
 const a=ingredient?b[key]:s[key], ref=ingredient?peer[key]:p[key], suffix=ingredient?['kg','%'][mode]:['분','°C'][mode];
 const raw=ingredient?table(['배치','기록 원문','제조량'],[b,peer].map(x=>[x.batch_id,x.amount+' '+x.unit,x.batch_kg+' kg'])):table(['배치','시작','종료','온도 원문'],[[id,s],[compare,p]].map(([batch,x])=>[batch,x.raw?.start?.slice(11)||'미기록',x.raw?.end?.slice(11)||'미기록',x.raw?.temp_raw||'기록 보완']));
 const hasMissing=group().some(row=>row.stages.some(x=>x.temp===null||x.minutes===null));
 return headingHtml+diagram+`<div class="grid">${gearHtml}${card('배치 기록 대조',`<label>비교 배치 <select id="peer">${opts(group().map(r=>r.batch_id).filter(x=>x!==id),compare)}</select></label><div class="tools inset">${activeButtons(measures,mode,'processmetric')}</div><div class="metrics">${metric(id,fmt(a),suffix)}${metric(compare,fmt(ref),suffix)}</div><div class="result inset"><span>두 배치의 차이</span><strong>${a===null||ref===null?'기록 보완':signed(a-ref)+' '+(suffix==='%'?'%p':suffix)}</strong></div>`)}</div>`+
 card('원기록 확인',raw+(hasMissing?'<div class="actions inset"><button id="missing-process">누락 기록 찾아보기</button></div>':''));
}
function verdict(b){
 if(b.score===null)return '기록 보완';
 if(b.score>=cut)return b.reference==='정상'?'오탐':'점검 일치';
 return b.reference==='점검'?'누락':'정상 일치';
}
function screenCandidates(b){
 const eligible=group().filter(x=>x.split===split);
 const display=eligible.filter(x=>auditFilter==='전체'||verdict(x)===auditFilter);
 const ranking=[...display].sort((a,b)=>(b.score??-1)-(a.score??-1));
 const n=type=>eligible.filter(x=>verdict(x)===type).length;
 return heading(b,'점검 후보 검증','후보를 고르는 기준을 바꾸고 검증표와 대조하세요.')+
 `<div class="grid">${card('점검 기준 시험',`<div class="tools">${activeButtons(['검증','최종 평가'],split==='검증'?0:1,'split')}</div><div class="cut"><label for="cut">${split==='검증'?'점검 임계값':'검증에서 정한 임계값'}</label><b>${cut.toFixed(2)}</b></div><input id="cut" type="range" min=".30" max=".85" step=".01" value="${cut}" ${split==='검증'?'':'disabled'}>${split==='검증'?'<div class="tools"><button data-cut=".50">0.50</button><button data-cut=".55">0.55</button><button data-cut=".60">0.60</button></div>':'<p>검증에서 선택한 기준으로 별도 평가 배치를 확인합니다.</p>'}<div class="counts">${metric('점검 후보',n('오탐')+n('점검 일치'))}${metric('오탐',n('오탐'))}${metric('누락',n('누락'))}${metric('기록 보완',n('기록 보완'))}</div>`)}
 ${card('선택 배치 판독',`<div class="metrics">${metric('이상 점수',fmt(b.score,3))}${metric('판독',verdict(b))}</div><p>${b.batch_id}은 ${b.split} 자료이고 검증표에는 ‘${b.reference}’으로 기록돼 있습니다. ${b.score===null?'필수 공정값을 보완해야 점수를 계산할 수 있습니다.':'이상 점수가 임계값 이상이면 점검 후보가 됩니다.'}</p><p class="hint">오탐은 정상 배치를 후보에 넣은 경우, 누락은 점검 배치를 놓친 경우입니다.</p>`)}</div>`+
 distribution(b)+card('검증 결과 살펴보기',`<div class="tools wrap">${activeButtons(auditFilters,auditFilters.indexOf(auditFilter),'audit')}</div>${ranking.length?table(['배치','이상 점수','검증표','판독'],ranking.map(x=>[`<button class="link" data-inspect="${x.batch_id}">${x.batch_id}</button>`,fmt(x.score,3),x.reference,verdict(x)])):'<p>이 조건에 해당하는 배치가 없습니다.</p>'}`);
}
function featureTable(b,f){
  const data=[['원료 편차 (%)',signed(b.diff),signed(f.diff)],...b.stages.flatMap((s,i)=>[[s.name+' 시간 (분)',fmt(s.minutes),fmt(f.stages[i].minutes)],[s.name+' 온도 (°C)',fmt(s.temp),fmt(f.stages[i].temp)]])];
  return table(['비교 항목',id,f.batch_id],data);
}
function actions(b){
 const f=byId.get(follow);

 const checks=['원료 투입 기록','단계별 온도','가공시간'];

 return heading(b,'후속 조치 이력','후속 배치를 골라 확인 근거와 인계할 내용을 남기세요.')+
 (f?`<div class="grid">${card('조치 전후 비교',`<label>후속 배치 <select id="follow">${opts(later().map(r=>r.batch_id),follow)}</select></label><div class="metrics inset">${metric(id+' 점수',fmt(b.score,3))}${metric(follow+' 점수',fmt(f.score,3))}</div>${featureTable(b,f)}`)}
 ${card('점검 의견 작성',`<fieldset><legend>확인한 자료</legend>${checks.map(c=>`<label><input type="checkbox" data-check="${c}" ${checked.has(c)?'checked':''}>${c}</label>`).join('')}</fieldset><label>처리 판단 <select id="decision">${opts(['추가 점검','다음 배치 관찰','점검 완료'],decision)}</select></label><label class="stack">점검 의견<textarea id="note" rows="3" maxlength="600">${esc(draft)}</textarea></label><div class="actions"><button id="suggest">비교값으로 초안 작성</button><button class="primary" id="save">점검 의견 저장</button></div>`)}</div>`:card('후속 배치 없음','<p>이 제품의 마지막 배치입니다. 다른 배치를 골라 후속 기록을 비교하세요.</p>'))+
 card('점검 보고서 미리보기',`<div class="report-bar"><div class="tools">${activeButtons(['선택 배치','전체 배치'],allNotes?1:0,'scope')}</div><span id="report-summary"></span><button class="primary" id="report-pdf">PDF 내려받기</button></div><div id="report-pages"></div><details><summary>보고서 텍스트 보기</summary><pre id="report-text"></pre></details>`);
}
function render(){
  const b=current();
  $('#tabs').innerHTML=activeButtons(titles,tab,'tab');
  for(const button of $('#products').children){
    button.setAttribute('aria-pressed',String(PRODUCTS[button.dataset.product].name===b.product));
  }
  $('#batch').innerHTML=opts(group().map(r=>r.batch_id),id);
  $('#desk').innerHTML=[blend,process,screenCandidates,actions][tab](b);
  if(tab===0)updatePlan();
  if(tab===3)refreshReport();
}
document.addEventListener('click',e=>{
  const btn=e.target.closest('button');if(!btn)return;
  const d=btn.dataset;
  if('tab' in d){tab=Number(d.tab);window.history.replaceState(null,'','#'+tabKeys[tab]);tell('');render()}
  else if('product' in d){const next=PRODUCTS[d.product];if(next.name!==current().product)selectBatch(next.prefix+id.slice(1))}
  else if(d.material!==undefined){materialIndex=Number(d.material);render()}
  else if(btn.id==='report-pdf'){downloadReport()}
  else if(d.bin!==undefined){binSelection=binSelection?.key===d.field&&binSelection.i===Number(d.bin)?null:{key:d.field,i:Number(d.bin)};render()}
  else if(d.volume){quantity=Number(current().batch_kg)*Number(d.volume);$('#quantity').value=quantity;updatePlan()}
  else if('processmetric' in d){processMetric=Number(d.processmetric);render()}
  else if(d.cut&&split==='검증'){cut=Number(d.cut);persist(history,cut);render()}
  else if('audit' in d){auditFilter=auditFilters[Number(d.audit)];render()}
  else if('scope' in d){allNotes=d.scope==='1';render()}
  else if(btn.id==='missing-process'){
    const m=group().find(r=>r.stages.some(x=>x.temp===null||x.minutes===null));
    if(m){selectBatch(m.batch_id);const idx=m.stages.findIndex(x=>x.temp===null||x.minutes===null);stageIndex=routeFor(m).findIndex(x=>x.record===m.stages[idx].name);processMetric=m.stages[idx].temp===null?1:0;render();tell('기록 보완이 필요한 단계를 열었습니다.')}
  }
  else if('unit' in d){unit=d.unit==='0'?'kg':'g';render()}
  else if('stage' in d){stageIndex=Number(d.stage);processMetric=0;render()}
  else if(d.machine){openMachine(d.machine)}
  else if('split' in d){split=d.split==='0'?'검증':'최종 평가';auditFilter='전체';const sample=group().find(x=>x.split===split && x.reference==='점검');if(sample&&current().split!==split)selectBatch(sample.batch_id);else render()}
  else if(d.inspect){selectBatch(d.inspect)}
  else if(btn.id==='example'){if(tab===2){split='검증';auditFilter='전체'}selectBatch(id[0]+'-027');tell(id+' 배치를 열었습니다.')}
  else if(btn.id==='reset'){$('#resetBox').returnValue='cancel';$('#resetBox').showModal()}
  else if(btn.id==='suggest'){
    const b=current(), f=byId.get(follow);
    const lines=[];
    if(!checked.size||checked.has('원료 투입 기록'))lines.push(`원료 배합 편차 ${signed(b.diff)}% / ${signed(f.diff)}%`);
    const dimension=(stage,key,unit)=>stage[key]===null?'기록 보완':fmt(stage[key])+unit;
    b.stages.forEach((stage,i)=>{
      if(checked.has('단계별 온도'))lines.push(`${stage.name} 온도 ${dimension(stage,'temp','°C')} / ${dimension(f.stages[i],'temp','°C')}`);
      if(!checked.size||checked.has('가공시간'))lines.push(`${stage.name} 시간 ${dimension(stage,'minutes','분')} / ${dimension(f.stages[i],'minutes','분')}`);
    });
    draft=`${id}와 후속 ${follow} 비교. ${lines.join(', ')}.`;$('#note').value=draft;refreshReport();
  }else if(btn.id==='save'){
    if(!draft.trim()){tell('점검 의견을 입력하거나 비교값으로 초안을 작성해 주세요.');$('#note').focus();return}
    const entry={decision,checks:[...checked],batch:id,follow,note:draft.trim(),stamp:new Date().toLocaleString('ko-KR'),cut};
    const updated=[entry,...history];if(!persist(updated,cut))return;history=updated;draft='';render();tell(id+' 점검 이력을 저장했습니다.');
  }
});
document.addEventListener('change',e=>{
  const v=e.target.value;
  if(e.target.id==='batch'){if(tab===2&&['검증','최종 평가'].includes(byId.get(v).split)){split=byId.get(v).split;auditFilter='전체'}selectBatch(v)}
  if(e.target.id==='machine-peer'){
    const stage=routeFor(current())[stageIndex];
    $('#machine-readings').innerHTML=equipmentReadings(stage,current(),byId.get(v));
    $('#machine-peer').focus({preventScroll:true});
  }
  if(e.target.id==='peer'){compare=v;render()}
  if(e.target.id==='follow'){follow=v;draft='';checked.clear();decision='추가 점검';render()}
  if(e.target.dataset.check){if(e.target.checked)checked.add(e.target.dataset.check);else checked.delete(e.target.dataset.check)}
  if(e.target.id==='decision')decision=v;
  if(tab===3&&(e.target.id==='decision'||e.target.dataset.check))refreshReport();
  if(e.target.id==='graph-scope'){graphScope=v;binSelection=null;render()}
  if(e.target.dataset.graph){const key=e.target.dataset.graph;if(e.target.checked)graphSelections.add(key);else graphSelections.delete(key);binSelection=null;render()}
  if(e.target.id==='cut'){cut=Number(v);persist(history,cut);render();$('#cut').focus()}
});
document.addEventListener('input',e=>{
  if(e.target.id==='note'){draft=e.target.value;clearTimeout(reportTimer);reportTimer=setTimeout(refreshReport,160)}
  if(e.target.id==='quantity'){quantity=e.target.value;updatePlan()}
  if(e.target.id==='adjust'){adjust=Number(e.target.value);updatePlan()}
  if(e.target.id==='cut')document.querySelector('.cut b').textContent=Number(e.target.value).toFixed(2);
});
document.addEventListener('submit',e=>{
  if(e.target.id!=='material-form')return;
  e.preventDefault();
  const m=activeMaterial(current()), f=e.target.elements;
  const next={...materials,[id]:{...materials[id],[m.name]:{per100:f.basis.valueAsNumber,actual:f.actual.valueAsNumber}}};
  if(persist(history,cut,next)){materials=next;render();tell(id+' '+m.name+' 기록을 저장했습니다.')}
});
$('#machine-dialog').addEventListener('click',event=>{
  const dialog=event.currentTarget;
  if(event.target!==dialog)return;
  const box=dialog.getBoundingClientRect();
  if(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom)dialog.close();
});
$('#resetBox').addEventListener('close',()=>{
  if($('#resetBox').returnValue!=='reset')return;
  if(!persist([],.55,{}))return;
  materials={};
  history=[];cut=.55;draft='';checked.clear();decision='추가 점검';render();tell('점검 이력과 임계값을 초기화했습니다.');
});
window.addEventListener('hashchange',()=>{if($('#machine-dialog').open)$('#machine-dialog').close();tab=Math.max(0,tabKeys.indexOf(location.hash.slice(1)));tell('');render()});
$('#products').innerHTML=PRODUCTS.map((p,i)=>{
  const count=rows.filter(b=>b.product===p.name).length;
  return `<button class="product-card" data-product="${i}" type="button"><img src="assets/product-${p.photo}.webp" width="76" height="76" alt=""><span><strong>${p.title}</strong><small>${count}배치</small></span></button>`;
}).join('');
render();

