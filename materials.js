'use strict';
const materialNames={'식혜':['쌀','엿기름','정제수'],'수정과':['생강','계피','정제수'],'호박식혜':['호박','쌀','엿기름'],'식혜제로':['쌀','엿기름','정제수'],'12곡미수':['혼합곡물','정제수']};
let materialIndex=0;
// Editable planning defaults per 100 kg, independent of the observed batch record.
const initialPlans={'식혜':{'엿기름':2,'정제수':75},'수정과':{'계피':1,'정제수':85},'호박식혜':{'쌀':7,'엿기름':2},'식혜제로':{'엿기름':1.8,'정제수':78},'12곡미수':{'정제수':80}};
function manual(){
 const sections=[
  ['원료 배합 관리','품목과 배치를 고른 뒤 원재료 카드를 누르세요. 기준 투입량과 계량 기록을 확인하고 다음 제조량을 계산합니다.'],
  ['제조 조건 관리','공정 단계와 설비를 차례로 눌러 역할을 확인하세요. 기록이 있는 단계에서는 두 배치의 시간과 온도를 대조할 수 있습니다.'],
  ['점검 후보 검증','임계값을 바꿔 오탐과 누락을 확인하세요. 아래 분포에서 비교할 지표를 고르고 막대를 눌러 해당 배치를 확인합니다.'],
  ['후속 조치 이력','후속 배치와 확인 자료를 선택해 의견을 작성하세요. 저장할 때마다 아래 보고서에 추가되며 PDF로 내려받을 수 있습니다.']
 ];
 return card('사용설명서',`<ol class="manual">${sections.map(([name,body],i)=>`<li><b>${name}</b><p>${body}</p>${i?`<button class="link" data-tab="${i}">업무 열기</button>`:''}</li>`).join('')}</ol>`);
}

function activeMaterial(b){
 const name=materialNames[b.product][materialIndex]||b.recipe.ingredient;
 if(name===b.recipe.ingredient)return {name,per100:100*b.recipe.recipe_kg/b.recipe.base_kg,actual:b.actual,raw:b.amount+' '+b.unit};
 const record=materials[b.batch_id]?.[name];
 return {name,per100:record?.per100??initialPlans[b.product][name],actual:record?.actual??null,raw:record?fmt(record.actual,3)+' kg':'미등록'};
}

function materialSection(b,m){
 const names=materialNames[b.product];
 const buttons=names.map((name,i)=>`<button class="mat-card" data-material="${i}" aria-pressed="${name===m.name}"><span>${name}</span><small>${i===0||materials[b.batch_id]?.[name]?'계량 기록 있음':'계량 기록 입력'}</small></button>`).join('');
 const edit=m.name===b.recipe.ingredient?'':`<form id="material-form"><h4>${m.name} 계량 기록</h4><div class="input-pair"><label class="stack">제조량 100 kg당 기준 (kg)<input name="basis" type="number" step="any" required min="0.000001" max="100" value="${m.per100??''}"></label><label class="stack">이 배치의 투입량 (kg)<input name="actual" type="number" step="any" required min="0" max="100000" value="${m.actual??''}"></label></div><button class="primary">원재료 기록 저장</button></form>`;
 return card('관리 원재료',`<div class="material-set">${buttons}</div>${edit}`);
}
