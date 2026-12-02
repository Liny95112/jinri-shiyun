import {intake,recipeIntake} from './calculate.mjs';
export const slots=['早餐','午餐','晚餐'];
export const split=[.25,.40,.35];
export const keys=['kcal','proteinG','fatG','carbG'];
const breakfast=new Set('banana-yogurt berry-yogurt kiwi-yogurt apple-cheese egg-sandwich avocado-toast cheese-tomato yam-milk fruit-bowl peanut-bagel walnut-toast egg-bagel seed-yogurt'.split(' '));
const sides=[['toast',40],['egg',50],['yogurt',100],['apple',100],['brown',100],['avocado',60],['chickpea',70],['salmon',65],['broccoli',90],['orange',90],['cheddar',20],['bagel',65],['bagel',100],['almonds',15],['almonds',30],['greek',120],['chicken',70],['rice',150]];
export function total(rows){return Object.fromEntries(keys.map(k=>[k,rows.reduce((s,r)=>s+r[k],0)]));}
export function candidates(items,recipes){
  const foods=new Map(items.map(f=>[f.id,f]));
  const extras=sides.flatMap(([id,g])=>{
    const f=foods.get(id);if(!f)return [];
    const n=intake(f,g,'g',f.state);
    return n.complete?[{id,name:f.name,g,n:n.values}]:[];
  });
  const pool=[];
  for(const r of recipes){
    if(r.parts.some(p=>!foods.has(p.id)))continue;
    for(const portion of [.75,1,1.25,1.5]){
      const base=recipeIntake(r,foods,portion);if(!base.complete)continue;
      const g=r.yieldG/r.servings*portion;
      const main={id:r.id,name:r.name,g,n:base.values};
      const options=extras.filter(e=>!r.parts.some(p=>p.id===e.id));
      for(const add of [[],...options.map(e=>[e]),...options.flatMap((e,i)=>options.slice(i+1).filter(f=>f.id!==e.id).map(f=>[e,f]))]){
        const parts=[main,...add], grams=parts.reduce((s,p)=>s+p.g,0);
        if(grams>(breakfast.has(r.id)?550:720))continue;
        pool.push({id:r.id,breakfast:breakfast.has(r.id),parts,n:total(parts.map(p=>p.n)),ingredients:[...r.parts.map(p=>p.id),...add.map(e=>e.id)]});
      }
    }
  }
  return pool;
}
function dist(x,lo,hi){return Math.max(lo-x,0,x-hi)/lo}
export function pick(pool,targets,slot,week,d,salt,exclude){
  const choices=pool.filter(c=>c.breakfast===(slot===0));
  if(!choices.length)throw Error('该餐次缺少可完整核算的食谱。');
  const used=new Map(), ingredients=new Map(),recent=new Set();
  week.forEach((meals,i)=>meals.forEach((m,j)=>{
    if(i===d&&j===slot||!m)return;
    used.set(m.id,(used.get(m.id)||0)+1);
    for(const id of m.ingredients)ingredients.set(id,(ingredients.get(id)||0)+1);
    if(Math.abs(i-d)<=1)recent.add(m.id);
  }));
  const goals=targets.map(t=>[t.target,...t.grams]);
  const other=total((week[d]||[]).filter((m,j)=>m&&j!==slot).map(m=>m.n));
  const completesDay=week[d]?.filter((m,j)=>m&&j!==slot).length===2;
  let best,lowest=Infinity,seed=(salt+31*d+slot)>>>0;
  for(const c of choices){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    let score=(used.get(c.id)||0)*.22+(recent.has(c.id)?1:0)+(c.id===exclude?5:0)+seed/4294967296*.13;
    score+=c.ingredients.reduce((s,id)=>s+(ingredients.get(id)||0),0)/c.ingredients.length*.008;
    keys.forEach((k,i)=>{
      const lo=goals[0][i],hi=goals.at(-1)[i];
      score+=(i===0?5:1.6)*dist(c.n[k],lo*split[slot],hi*split[slot]);
      if(completesDay)score+=(i===0?12:4)*dist(other[k]+c.n[k],lo,hi);
    });
    if(score<lowest){best=c;lowest=score}
  }
  return best;
}
export function generate(pool,targets,start,seed){
  if(!targets?.length)throw Error('请先完成适用性确认。');
  const days=[],dates=[];
  for(let d=0;d<7;d++){
    const date=new Date(start.getFullYear(),start.getMonth(),start.getDate()+d,12);
    dates.push([date.getFullYear(),date.getMonth()+1,date.getDate()].map(n=>String(n).padStart(2,'0')).join('-'));
    days.push([]);for(let j=0;j<3;j++)days[d].push(pick(pool,targets,j,days,d,seed));
    // Refine side choices and serving sizes while keeping all three chosen mains.
    for(const slot of [0,1,2]){
      const alternatives=pool.filter(c=>c.id===days[d][slot].id);
      days[d][slot]=pick(alternatives,targets,slot,days,d,seed);
    }
  }
  return {dates,days,seed,targets};
}

