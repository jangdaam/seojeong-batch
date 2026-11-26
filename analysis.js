'use strict';
const PRODUCTS = [
  {name:'식혜', title:'느린식혜', photo:26, prefix:'S', stages:['당화','가열'], source:'교재 실습'},
  {name:'수정과', title:'느린수정과', photo:14, prefix:'C', stages:['가열'], source:'교재 실습'},
  {name:'호박식혜', title:'느린호박식혜', photo:21, prefix:'P', stages:['당화','가열'], source:'추가 실습'},
  {name:'식혜제로', title:'느린식혜제로', photo:17, prefix:'Z', stages:['당화','가열'], source:'추가 실습'},
  {name:'12곡미수', title:'느린12곡미수', photo:16, prefix:'M', stages:['혼합','가열'], source:'추가 실습'}
];
// Isolation Forest uses random cuts on varying features of normal training batches.
function analyze(source) {
  const keys = Object.fromEntries(PRODUCTS.map(p=>[p.name,p.stages]));
  const clock = text => Date.parse(text.replace(' ','T')+'Z');
  const batches = source.batches.map(b => {
    const recipe = source.recipe.find(r=>r.product===b.product && r.version===b.version);
    const amount = Number(b.amount) * ({kg:1,g:0.001}[b.unit] ?? NaN);
    const target = Number(b.batch_kg)*Number(recipe.recipe_kg)/Number(recipe.base_kg);
    const stages = keys[b.product].map(name => {
      const raw = source.stages.find(s=>s.batch_id===b.batch_id && s.stage===name);
      const numeric = raw?.temp_raw?.trim().replace(/\s*(?:℃|°C)$/,'');
      const elapsed = raw ? (clock(raw.end)-clock(raw.start))/60000 : NaN;
      return {name,raw,temp:numeric && Number.isFinite(Number(numeric))?Number(numeric):null,
        minutes:Number.isFinite(elapsed)&&elapsed>=0?elapsed:null};
    });
    const diff = (amount/target-1)*100;
    const features = [diff,...stages.flatMap(s=>[s.temp,s.minutes])];
    return {...b,recipe,actual:amount,target,diff,stages,features,score:null};
  });
  let state=42;
  const random=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296);
  function averagePath(n) {
    if(n<=1) return 0;
    let harmonic=0;
    for(let i=1;i<n;i++) harmonic+=1/i;
    return 2*harmonic-2*(n-1)/n;
  }
  function tree(rows,depth,max) {
    if(depth>=max || rows.length<2) return {size:rows.length};
    const ranges=rows[0].map((_,i)=>{
      const vals=rows.map(r=>r[i]);return {i,min:Math.min(...vals),max:Math.max(...vals)};
    }).filter(r=>r.min<r.max);
    if(!ranges.length) return {size:rows.length};
    const r=ranges[Math.floor(random()*ranges.length)];
    const cut=r.min+random()*(r.max-r.min);
    return {i:r.i,cut,left:tree(rows.filter(x=>x[r.i]<=cut),depth+1,max),
      right:tree(rows.filter(x=>x[r.i]>cut),depth+1,max)};
  }
  function path(x,t,d=0) {
    if('size' in t) return d+averagePath(t.size);
    return path(x,x[t.i]<=t.cut?t.left:t.right,d+1);
  }
  for(const recipe of source.recipe){
    const group=batches.filter(b=>b.product===recipe.product && b.version===recipe.version && b.features.every(Number.isFinite));
    const train=group.filter(b=>b.split==='학습'&&b.reference==='정상').map(b=>b.features);
    if(train.length<2) continue;
    const forest=Array.from({length:100},()=>tree(train,0,Math.ceil(Math.log2(train.length))));
    for(const b of group) b.score=2**(-forest.reduce((s,t)=>s+path(b.features,t),0)/forest.length/averagePath(train.length));
  }
  return batches;
}
