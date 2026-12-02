'use strict';
let graphScope='전체',binSelection=null;
const graphSelections=new Set(['score','blend','가열시간']);
function chartFields(b){
 return [
  {key:'score',name:'이상 점수',unit:'점',get:x=>x.score},
  {key:'blend',name:b.recipe.ingredient+' 배합 편차',unit:'%',get:x=>x.diff},
  ...b.stages.flatMap((s,i)=>[
    {key:s.name+'시간',name:s.name+' 시간',unit:'분',get:x=>x.stages[i].minutes},
    {key:s.name+'온도',name:s.name+' 온도',unit:'°C',get:x=>x.stages[i].temp}
  ])
 ];
}

function histogram(field,data,b){
 const values=data.map(field.get).filter(Number.isFinite);
 if(!values.length)return `<section class="hist"><h4>${field.name}</h4><p>기록된 값이 없습니다.</p></section>`;
 const lo=Math.min(...values), hi=Math.max(...values), count=lo===hi?1:5;
 const bucket=x=>Math.min(count-1,Math.floor((x-lo)/(hi-lo||1)*count));
 const bins=Array.from({length:count},()=>[]);
 data.forEach(row=>{const v=field.get(row);if(Number.isFinite(v))bins[bucket(v)].push(row)});
 const peak=Math.max(...bins.map(x=>x.length));
 const v=field.get(b),active=Number.isFinite(v)&&v>=lo&&v<=hi?bucket(v):-1;
 const renderBars=bins.map((bin,i)=>{
   const low=lo+(hi-lo)*i/count, high=lo+(hi-lo)*(i+1)/count;
   const label=lo===hi?fmt(lo,3):`${fmt(low,3)} ~ ${fmt(high,3)}`;
   const picked=binSelection?.key===field.key&&binSelection.i===i;
   return `<button class="bin" data-bin="${i}" data-field="${field.key}" aria-pressed="${picked}" title="${label} ${field.unit} · ${bin.length}배치"><b>${bin.length}</b><i style="height:${Math.max(2,Math.round(bin.length/peak*83))}px" class="${active===i?'marked':''}"></i><small>${fmt(low,3)}</small></button>`;
 }).join('');
 const chosen=binSelection?.key===field.key?bins[binSelection.i]:null;
 return `<section class="hist"><h4>${field.name} <small>(${field.unit})</small></h4><p>${id} <b>${fmt(v,3)} ${field.unit}</b>　·　유효 ${values.length} / ${data.length}배치</p><div class="bin-row">${renderBars}</div><p class="hint">구간 시작값 기준 · 최댓값 ${fmt(hi,3)} ${field.unit}</p>${chosen?`<div class="bin-results">${chosen.length?chosen.map(x=>`<button class="link" data-inspect="${x.batch_id}">${x.batch_id}</button>`).join(' '):'이 구간에 배치가 없습니다.'}</div>`:''}</section>`;
}

function distribution(b){
 const fields=chartFields(b);
 const data=graphScope==='전체'?group():group().filter(x=>x.split===split);
 const displayed=fields.filter(f=>graphSelections.has(f.key));
 return card('공정 지표 분포',`<p>비교할 지표를 선택하세요. 막대는 구간별 배치 수이며, 진한 막대는 선택한 배치 값이 속한 구간입니다.</p><div class="graph-tools"><label>비교 범위 <select id="graph-scope">${opts(['전체','현재 평가 구간'],graphScope)}</select></label><fieldset class="checkset"><legend>지표 선택</legend>${fields.map(f=>`<label><input type="checkbox" data-graph="${f.key}" ${graphSelections.has(f.key)?'checked':''}>${f.name}</label>`).join('')}</fieldset></div><div class="hist-grid">${displayed.map(f=>histogram(f,data,b)).join('')||'<p>그래프로 볼 지표를 선택하세요.</p>'}</div>`);
}
