'use strict';
// Training equipment examples; batch observations come only from records.js.
const equipmentInfo = {
  "scale": [
    "계량대",
    "원료량을 계량해 배합 기준과 대조합니다.",
    "원료명, 투입량, 단위, 배치번호",
    "계량지의 단위가 g인지 kg인지 확인하고 동일 배치의 배합표와 대조하세요."
  ],
  "washer": [
    "원료 세척기",
    "원료에 묻은 이물을 씻어 다음 준비 단계로 넘깁니다.",
    "원료 로트, 세척 시작·종료 시각",
    "세척을 마친 원료가 어느 준비 회차로 넘어갔는지 확인하세요."
  ],
  "steamer": [
    "증자기",
    "쌀을 쪄서 엿기름 추출액과 섞을 수 있도록 준비합니다.",
    "쌀 로트, 증자 회차, 시작·종료 시각",
    "쌀 준비 회차가 엿기름 추출액과 합류하는 배치를 확인하세요."
  ],
  "filter": [
    "추출·여과조",
    "엿기름에서 추출액을 얻고 고형물을 걸러냅니다.",
    "엿기름 로트, 추출 회차, 여과 완료 시각",
    "여과된 추출액의 회차와 혼합 배치가 연결되는지 확인하세요."
  ],
  "mixer": [
    "교반기",
    "탱크 안의 원료와 액체를 고르게 섞습니다.",
    "투입 순서, 교반 시작·종료 시각, 회전수",
    "작업일지의 시작·종료 시각을 대조하고 회전수의 단위를 확인하세요."
  ],
  "tank": [
    "배합 탱크",
    "계량한 원료를 한 배치로 모아 혼합물을 담습니다.",
    "탱크 번호, 원료 로트, 배치번호",
    "탱크에 모인 원료 로트와 작업지시의 품목을 대조하세요."
  ],
  "sugar": [
    "당화조",
    "엿기름 효소가 쌀 전분을 당으로 바꾸는 동안 혼합물을 담아 둡니다.",
    "배치번호, 당화 시작·종료 시각, 온도",
    "같은 품목의 두 배치에서 시간이 얼마나 달랐는지 확인하세요."
  ],
  "probe": [
    "온도 기록계",
    "공정 중 측정한 온도와 시각을 남깁니다.",
    "공정명, 측정 시각, 온도 원문과 단위",
    "빈 온도값과 단위만 다른 기록을 구분하세요."
  ],
  "kettle": [
    "가열솥",
    "음료를 가열하는 단계에 사용합니다.",
    "가열 시작·종료 시각, 온도, 배치번호",
    "기록한 시각에서 구한 경과 시간과 온도 원문을 함께 확인하세요."
  ],
  "cool": [
    "냉각기",
    "가열한 음료의 열을 식히는 구간에서 사용합니다.",
    "냉각 전후 온도, 작업 시각",
    "냉각과 가열 기록이 같은 생산 건에 속하는지 대조하세요."
  ],
  "fill": [
    "충전기",
    "음료를 판매 단위의 용기에 나누어 담습니다.",
    "충전 회차, 용기 규격, 생산 수량",
    "충전 회차에서 제조 배치번호를 찾아갈 수 있는지 확인하세요."
  ],
  "store": [
    "보관실",
    "충전한 제품을 다음 작업이나 출고까지 보관합니다.",
    "보관 위치, 입·출고 시각, 제품 배치",
    "보관 위치를 옮긴 제품도 원래 배치를 조회할 수 있는지 확인하세요."
  ],
  "age": [
    "숙성실",
    "별도 숙성이 필요한 제품의 체류 조건을 관리하는 공간입니다. 식혜의 당화는 당화조에서 따로 살펴봅니다.",
    "입실·퇴실 시각, 실내 온도, 체류 시간",
    "품목 작업표에 숙성 단계가 있는지 먼저 확인하세요. 현재 배치에는 숙성실 운전 기록이 없습니다."
  ],
  "extract": [
    "추출솥",
    "수정과 원료에서 향과 맛을 우려내는 설비입니다.",
    "원료 로트, 추출 회차, 시작·종료 시각",
    "추출 회차와 다음 가열 기록이 같은 배치인지 확인하세요."
  ]
};
function routeFor(b){
 const hasSugar=b.stages.some(s=>s.name==='당화'), hasMix=b.stages.some(s=>s.name==='혼합');
 const stages=[{name:'원료 계량',record:'배합',gear:['scale']}];
 if(hasSugar)stages.push({name:'쌀·엿기름 준비',note:'쌀 세척과 증자, 엿기름 추출과 여과를 각각 거쳐 배합에서 합류합니다.',gear:['washer','steamer','filter']});
 else if(b.product==='수정과')stages.push({name:'원료 추출',gear:['extract','filter']});
 stages.push({name:'배합·교반',record:hasMix?'혼합':null,gear:['mixer','tank']});
 if(hasSugar)stages.push({name:'당화',record:'당화',gear:['sugar','probe']});
 stages.push({name:'가열',record:'가열',gear:['kettle','probe']},{name:'냉각·충전',gear:['cool','fill']},{name:'보관',gear:['store','age']});
 return stages;
}
function machineProfile(key,stage){
 if(key==='filter'&&stage.name==='원료 추출'){
   return ['추출·여과조','수정과 원료에서 우려낸 액체를 여과하고 다음 배합으로 인계합니다.','원료 로트, 추출 회차, 여과 완료 시각','생강과 계피를 따로 추출한 경우 각 원료의 추출 회차가 어느 배합에 연결되는지 확인하세요.'];
 }
 return equipmentInfo[key];
}
function equipmentPanel(stage){
 const cards=stage.gear.map(key=>{
   const [name,role]=machineProfile(key,stage);
   return `<button type="button" class="machine detail-trigger" data-machine="${key}" aria-haspopup="dialog" aria-controls="machine-dialog"><b>${name}</b><span>${role}</span><small>상세 보기</small></button>`;
 }).join('');
 return card(stage.name+' 설비',`<div class="machines">${cards}</div>${stage.note?`<p>${stage.note}</p>`:''}`);
}

const machineDetails = {
  "scale": [
    "원료와 계량지",
    "단위를 맞춘 투입 기록",
    "영점·용기 중량",
    "빈 용기 무게가 이미 제외된 순중량인지 계량지 표기를 확인합니다.",
    "원문 보존",
    "g와 kg가 혼용된 경우 원문과 환산값을 나란히 놓고 배합 기준과 비교합니다."
  ],
  "washer": [
    "원료 입고 로트",
    "세척 완료 회차",
    "로트 분할",
    "한 입고 로트를 나누어 씻었다면 각 세척 회차와 사용량이 연결되는지 봅니다.",
    "작업 인계",
    "세척 완료 시각 뒤에 해당 원료가 증자 또는 배합 단계로 인계되었는지 확인합니다."
  ],
  "steamer": [
    "세척한 쌀",
    "배합에 사용할 증자 쌀",
    "회차 연결",
    "한 번에 찐 쌀을 여러 배치에 나누었다면 증자 회차와 배분 내역을 함께 확인합니다.",
    "시각 구분",
    "증자 완료 시각과 배합 투입 시각을 구분해 대기 구간이 가공시간에 포함됐는지 살핍니다."
  ],
  "filter": [
    "추출할 원료와 물",
    "여과한 추출액",
    "원료 추적",
    "추출액을 나누거나 합친 경우 원료 로트부터 여과 완료 회차까지 연결해 봅니다.",
    "인계량 확인",
    "여과 전 투입량과 여과 후 회수량은 측정 대상이 다르므로 단위와 계량 위치를 함께 읽습니다."
  ],
  "mixer": [
    "계량한 원료와 액체",
    "균일하게 섞인 배합물",
    "설정값과 관찰값",
    "작업지시의 목표 회전수와 일지에 적힌 운전 회전수를 구분합니다. 값마다 rpm 단위가 있는지 확인합니다.",
    "교반 구간",
    "추가 투입이나 중간 정지가 있으면 가동 구간을 따로 표시해 전체 경과 시간과 대조합니다."
  ],
  "tank": [
    "배합할 원료 로트",
    "다음 공정으로 이송할 배합물",
    "탱크 배정",
    "같은 날 같은 제품을 여러 번 만들었을 때 탱크 번호와 제조 회차가 일치하는지 확인합니다.",
    "나누어 이송한 양",
    "한 탱크의 배합물을 나누어 보냈다면 각 이송량과 인계한 배치번호를 대조합니다."
  ],
  "sugar": [
    "쌀과 엿기름 추출액의 배합물",
    "당화가 끝난 배치",
    "경과 시간",
    "시작과 종료 시각으로 구한 시간을 같은 제품·배합표의 이전 배치와 비교합니다.",
    "온도 누락",
    "시간이 기록돼 있어도 온도가 비어 있을 수 있습니다. 빠진 항목은 원기록에서 따로 확인합니다."
  ],
  "probe": [
    "공정별 온도 측정값",
    "측정 시각과 단위가 있는 기록",
    "측정 대상",
    "당화와 가열 기록이 섞이지 않도록 온도를 읽은 단계와 측정 위치를 확인합니다.",
    "원문 대조",
    "단위 기호를 정리한 값과 원래 표기를 대조합니다. 빈칸을 실제 0°C로 해석하지 않습니다."
  ],
  "kettle": [
    "이전 단계에서 인계한 배치",
    "가열을 마친 음료",
    "가열 구간",
    "기록의 시작·종료 시각과 계산한 경과 시간을 함께 읽어 어느 배치에서 시간이 늘었는지 확인합니다.",
    "온도 해석",
    "한 번 기록한 온도와 구간 전체의 온도 이력은 구별해야 합니다. 해당 일지의 측정 시점을 확인합니다."
  ],
  "cool": [
    "가열이 끝난 음료",
    "냉각 후 인계할 배치",
    "전후 측정점",
    "입구와 출구에서 기록한 값인지, 같은 위치에서 시각을 달리해 측정한 값인지 구분합니다.",
    "배치 인계",
    "가열 완료 회차와 냉각 회차가 같은 제품인지 대조하고 냉각 후 인계 시각을 확인합니다."
  ],
  "fill": [
    "충전할 음료와 용기",
    "용기 단위로 나눈 생산 기록",
    "규격 전환",
    "용량을 바꾼 시각과 충전 회차를 연결해 서로 다른 규격의 생산 수량이 섞이지 않았는지 봅니다.",
    "수량 대조",
    "제조량과 완성 용기 수량을 비교할 때에는 용기별 충전량과 별도 보류 수량도 확인합니다."
  ],
  "store": [
    "충전이 끝난 제품",
    "보관 위치별 입출고 기록",
    "이동 이력",
    "보관 위치를 옮긴 경우 처음 입고한 배치부터 마지막 위치까지 이동 기록을 따라갑니다.",
    "잔량 확인",
    "배치별 입고 수량에서 출고와 보류 수량을 구분해 현재 남은 수량과 대조합니다."
  ],
  "age": [
    "숙성 대상으로 지정한 배치",
    "체류 구간과 퇴실 기록",
    "적용 품목",
    "품목 작업표에서 별도 숙성이 지정됐는지 먼저 확인합니다. 식혜의 당화시간은 당화 단계에서 확인합니다.",
    "체류 시간",
    "숙성 대상인 경우 입실과 퇴실 시각을 짝지어 체류 시간을 계산하고 같은 구간의 실내 온도 기록을 찾습니다."
  ],
  "extract": [
    "생강·계피 등 추출 원료",
    "배합에 사용할 추출액",
    "원료별 회차",
    "원료를 따로 우린 경우 각각의 추출 회차가 어느 배합에 사용됐는지 연결합니다.",
    "구간 분리",
    "추출 종료 시각과 후속 가열 시작 시각을 구분해 두 공정 시간이 겹쳐 계산되지 않도록 확인합니다."
  ]
};

function equipmentReadings(stage,b,peer) {
 if(!stage.record)return `<p class="machine-empty">${esc(b.batch_id)}에는 ${esc(stage.name)} 단계의 별도 운전값이 등록되어 있지 않습니다. 상세 기록을 찾을 때 위 기록 항목을 작업일지와 대조하세요.</p>`;
 let readings;
 if(stage.record==='배합'){
   readings=[['계량 원문',`${b.amount} ${b.unit}`,`${peer.amount} ${peer.unit}`],['투입량 (kg)',fmt(b.actual,3),fmt(peer.actual,3)],['기준량 (kg)',fmt(b.target,3),fmt(peer.target,3)],['배합 편차 (%)',signed(b.diff),signed(peer.diff)]];
 }else{
   const source=row=>row.stages.find(item=>item.name===stage.record);
   const data=[source(b),source(peer)];
   const value=(label,read)=>[label,...data.map(s=>read(s)??'기록 보완')];
   readings=[value('시작 시각',s=>s?.raw?.start),value('종료 시각',s=>s?.raw?.end),value('경과 시간 (분)',s=>Number.isFinite(s?.minutes)?fmt(s.minutes):null),value('온도 원문',s=>s?.raw?.temp_raw?.trim()||null),value('환산 온도 (°C)',s=>Number.isFinite(s?.temp)?fmt(s.temp):null)];
 }
 const choice=opts(group().filter(row=>row.batch_id!==id).map(row=>row.batch_id),peer.batch_id);
 return `<label class="detail-peer">비교 배치 <select id="machine-peer">${choice}</select></label>${table(['기록 항목',id,peer.batch_id],readings)}`;
}

function openMachine(key){
 const b=current(),stage=routeFor(b)[stageIndex];
 if(!stage.gear.includes(key))return;
 const [name,role,fields,tip]=machineProfile(key,stage);
 const [input,output,first,firstText,second,secondText]=machineDetails[key];
 const dialog=$('#machine-dialog');
 $('#machine-title').textContent=name;
 $('#machine-context').textContent=`${b.product} / ${stage.name} / ${id}`;
 const fieldsList=fields.split(', ').map(x=>`<li>${x}</li>`).join('');
 $('#machine-body').innerHTML=`<p class="machine-role">${role}</p>
 <div class="machine-transfer"><div><small>들어오는 자료·원료</small><b>${input}</b></div><div><small>다음 단계로 넘기는 결과</small><b>${output}</b></div></div>
 <section><h3>작업일지에서 찾을 항목</h3><ul class="machine-fields">${fieldsList}</ul></section>
 <section><h3>점검 포인트</h3><p>${tip}</p><dl class="machine-checks"><dt>${first}</dt><dd>${firstText}</dd><dt>${second}</dt><dd>${secondText}</dd></dl></section>
 <section><h3>${stage.record?stage.record+' 단계의 배치 기록':'배치 기록 연결'}</h3><div id="machine-readings">${equipmentReadings(stage,b,byId.get(compare))}</div></section>`;
 dialog.showModal();dialog.scrollTop=0;
}
