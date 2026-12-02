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
    "가열한 음료의 열을 식히는 구간을 예시로 보여줍니다.",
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
    "별도 숙성이 필요한 제품의 체류 조건을 관리하는 공간 예시입니다. 식혜의 당화는 당화조에서 따로 살펴봅니다.",
    "입실·퇴실 시각, 실내 온도, 체류 시간",
    "품목 작업표에 숙성 단계가 있는지 먼저 확인하세요. 이 훈련 데이터에는 숙성실 운전 기록이 없습니다."
  ],
  "extract": [
    "추출솥",
    "수정과 원료에서 향과 맛을 우려내는 설비 예시입니다.",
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
function equipmentPanel(stage,b){
 const gear=stage.gear.includes(equipment)?equipment:stage.gear[0];
 const [name,role,fields,tip]=equipmentInfo[gear];
 const cards=stage.gear.map(k=>`<button class="machine" data-machine="${k}" aria-pressed="${k===gear}"><small>${k==='age'?'선택 설비 예시':'설비 예시'}</small><b>${equipmentInfo[k][0]}</b></button>`).join('');
 return card(stage.name+' 설비',`<div class="machines">${cards}</div><div class="machine-info"><h4>${name}</h4><p>${role}</p><div class="tools">${activeButtons(['기록 항목','점검 포인트'],machineView,'machineview')}</div><p>${machineView?tip:fields}</p></div>${stage.note?`<p>${stage.note}</p>`:''}`);
}
