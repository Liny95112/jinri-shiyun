import {mealButton,initRecords} from './records.mjs';
import {intake} from './nutrition/calculate.mjs';
import {candidates,generate,pick,total,slots,keys} from './nutrition/plan.mjs';
const key='jinri-shiyun:diet:week:v1';
let pool=[],plan=null,error='',revision=0;
const fmt=n=>Number(n.toFixed(1));
const describe=n=>Math.round(n.kcal)+' kcal · 蛋白质 '+fmt(n.proteinG)+' g · 脂肪 '+fmt(n.fatG)+' g · 碳水 '+fmt(n.carbG)+' g';
const signature=p=>JSON.stringify(['age','height','weight','target','goal','activity','formula','context'].map(k=>p?.[k]??null));
function art(id){
  if(id.includes('yogurt')||id==='fruit-bowl')return 'yogurt';
  if(/toast|sandwich|cheese/.test(id))return 'sandwich';
  if(id==='yam-milk')return 'roasted-sweet-potato';
  if(/rice|brown|quinoa/.test(id))return 'beef-rice-bowl';
  return 'caesar-salad';
}
const foods=new Map(), recipes=new Map();
function ingredientRows(meal){
  const [main,...sides]=meal.parts, recipe=recipes.get(main.id);
  const portions=recipe.parts.map(p=>({...p,amount:p.amount*main.g/recipe.yieldG}));
  for(const side of sides){
    const f=foods.get(side.id);
    portions.push({id:f.id,amount:side.g,unit:f.unit,state:f.state});
  }
  return portions.map(p=>{
    const f=foods.get(p.id), n=intake(f,p.amount,p.unit,p.state).values;
    return '<li><strong>'+f.name+'</strong> · '+fmt(p.amount)+' '+p.unit+'（'+p.state+'）<br><small>'+describe(n)+'</small></li>';
  }).join('');
}
function mealCard(m,j,stale){
  const grams=m.parts.reduce((a,p)=>a+p.g,0);
  return '<section class="paper planned-meal"><div class="meal">'+img(art(m.id))+'<div><small>'+slots[j]+' · 建议整餐 '+fmt(grams)+' g</small><h3>'+m.parts[0].name+'</h3><b>'+Math.round(m.n.kcal)+' kcal</b></div></div><p class="macros">蛋白质 '+fmt(m.n.proteinG)+' g　脂肪 '+fmt(m.n.fatG)+' g　碳水 '+fmt(m.n.carbG)+' g</p><details><summary>食材与份量</summary><ul>'+ingredientRows(m)+'</ul></details><button class="profile-link" data-plan="'+j+'" '+(stale?'disabled':'')+'>换一份'+slots[j]+'</button> '+mealButton(plan.dates[day],j)+'</section>';
}
function summary(n,targets,date){
  return '<section class="board daily-summary"><div class="row"><h2>每日营养汇总</h2><small>'+date+'</small></div><p>三餐计划合计 · 对照建单时的每日参考</p><dl>'+keys.map((k,i)=>{
    const refs=targets.map(t=>fmt(i?t.grams[i-1]:t.target)),value=fmt(n[k]),low=refs[0],high=refs.at(-1),unit=i?' g':' kcal';
    const status=value<low?'低于参考 '+fmt(low-value)+unit:value>high?'高于参考 '+fmt(value-high)+unit:'符合参考';
    return '<div><dt>'+['热量','蛋白质','脂肪','碳水'][i]+'</dt><dd><strong>'+value+unit+'</strong> · '+status+'<br><small>参考 '+(low===high?low:low+'–'+high)+unit+'</small></dd></div>';
  }).join('')+'</dl></section>';
}
function view(){
  const estimate=needs(savedProfile);
  if(estimate.reason)return '<section class="paper"><h2>我的七天菜单</h2><p>'+estimate.reason+'</p><button class="profile-link" data-page="0">查看档案</button></section>';
  const button='<button class="profile-link" data-plan="generate">'+(plan?'重新生成七天菜单':'生成七天菜单')+'</button>';
  const note='<p class="muted">当前食谱覆盖有限，允许合理重复。图为餐型示意，份量按可食状态称重。</p>';
  if(!plan)return '<section class="paper">'+note+button+'<p role="status">'+error+'</p></section>';
  const stale=plan.signature!==signature(savedProfile);
  const meals=plan.days[day],n=total(meals.map(m=>m.n));
  const dates=plan.dates.map((date,i)=>'<button data-day="'+i+'" aria-pressed="'+(day===i)+'"><small>'+['日','一','二','三','四','五','六'][new Date(date+'T12:00').getDay()]+'</small><b>'+date.slice(-2)+'</b></button>').join('');
  return '<section class="board"><div class="row"><h2>七天餐单</h2><small>'+plan.dates[day]+'</small></div><div class="days">'+dates+'</div></section>'+(stale?'<p class="paper" role="status">档案已修改。以下为旧计划，请重新生成。</p>':'')+summary(n,plan.targets,plan.dates[day])+meals.map((m,j)=>mealCard(m,j,stale)).join('')+'<section class="paper">'+ note+button+'<p role="status">'+error+'</p></section>';
}
function persist(next){
  localStorage.setItem(key,JSON.stringify(next));plan=next;error='';
}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-plan]');if(!b)return;
  const t=needs(savedProfile);if(t.reason)return;
  try{
    if(b.dataset.plan==='generate'){
      if(plan&&!confirm('替换已保存的七天菜单？取消可保留原计划。'))return;
      const next=generate(pool,t.estimates,new Date(),(Date.now()>>>0));
      next.signature=signature(savedProfile);persist(next);day=0;
    }else if(plan&&plan.signature===signature(savedProfile)){
      const j=Number(b.dataset.plan), next=structuredClone(plan);
      next.days[day][j]=pick(pool,t.estimates,j,next.days,day,next.seed+(++revision),next.days[day][j].id);
      persist(next);
    }
  }catch{error='生成或保存失败，请检查本地存储和食谱资料后重试。原计划已保留。'}
  render();
});
try{
  const data=await Promise.all(['ingredients','recipes'].map(async n=>(await fetch('nutrition/'+n+'.json')).json()));
  data[0].forEach(f=>foods.set(f.id,f));data[1].forEach(r=>recipes.set(r.id,r));
  pool=candidates(...data);
  const raw=localStorage.getItem(key);
  if(raw){
    const p=JSON.parse(raw);
    if(p?.days?.length!==7||!p.dates?.every(d=>/^\d{4}-\d\d-\d\d$/.test(d))||p.dates.length!==7||!p.targets?.length)throw Error();
    for(const meals of p.days){
      if(meals.length!==3)throw Error();
      for(const m of meals){
        const snapshot=JSON.stringify(m);
        if(!pool.some(c=>c.id===m.id && c.parts.length===m.parts?.length && c.n.kcal===m.n?.kcal && JSON.stringify(c)===snapshot))throw Error();
      }
    }
    plan=p;
  }
}catch{error='本地菜单或营养库读取失败，请核对后再生成。'}
window.planView=view;await initRecords(foods,()=>plan);if(page!==0)render();



