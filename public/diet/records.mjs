import {keys,slots,total} from './nutrition/plan.mjs';
const store='jinri-shiyun:diet:records:v1';
const local=d=>[d.getFullYear(),d.getMonth()+1,d.getDate()].map(n=>String(n).padStart(2,'0')).join('-');
const today=()=>local(new Date());
let selected=today(),catalog=[],foods,readPlan;
const dateKey='jinri-shiyun:diet:journal-date:v1';
try{
 const last=JSON.parse(sessionStorage.getItem(dateKey));
 if(last?.opened===today() && /^\d{4}-\d\d-\d\d$/.test(last.date))selected=last.date;
}catch{}
function selectDate(date){
 selected=date;
 try{sessionStorage.setItem(dateKey,JSON.stringify({date,opened:today()}))}catch{}
}
const hasNutrition=r=>keys.every(k=>Number.isFinite(r.n?.[k]) && r.n[k]>=0);
const fmt=n=>Number(n.toFixed(1));
const text=n=>Math.round(n.kcal)+' kcal · 蛋白质 '+fmt(n.proteinG)+' g · 脂肪 '+fmt(n.fatG)+' g · 碳水 '+fmt(n.carbG)+' g';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const btn=(action,label)=>'<button type="button" class="journal-btn" data-j="'+esc(action)+'">'+label+'</button>';
function records(){const raw=localStorage.getItem(store);return raw?JSON.parse(raw):[]}
function write(id,row){
  const next=records().filter(r=>r.id!==id);
  if(row)next.push(row);
  localStorage.setItem(store,JSON.stringify(next));
}
const mealId=(date,j)=>date+'-meal-'+j;
export function mealButton(date,j){
  try{return btn('meal:'+date+':'+j,records().some(r=>r.id===mealId(date,j))?'编辑已吃记录':'记录已吃')}catch{return '记录读取失败'}
}
function aggregate(rows){
 const meals=rows.filter(r=>r.kind==='food'),known=meals.filter(hasNutrition);
 return {count:meals.length,pending:meals.length-known.length,n:known.length?total(known.map(r=>r.n)):null};
}
function nutritionGrid(n){
 const cells=[['热量',Math.round(n.kcal),'kcal'],['蛋白质',fmt(n.proteinG),'g'],['脂肪',fmt(n.fatG),'g'],['碳水',fmt(n.carbG),'g']];
 return '<dl class="intake-grid">'+cells.map(([label,value,unit])=>'<div><dt>'+label+'</dt><dd>'+value+' <small>'+unit+'</small></dd></div>').join('')+'</dl>';
}
function actualLine(rows){
 const a=aggregate(rows);
 if(!a.count)return '<p>暂无饮食记录</p>';
 const note=a.pending?' · '+a.pending+' 项营养待补，统计不完整':' · 已记项目均可核算';
 return '<p class="coverage">已记 '+a.count+' 项'+note+'</p>'+(a.n?'<p>'+(a.pending?'可核算部分小计':'已记食物小计')+'</p>'+nutritionGrid(a.n):'<p>暂无可核算摄入</p>');
}
const dateInput=()=>'<label>记录日期 <input type="date" data-jdate value="'+selected+'"></label>';
function ledger(rows){
 return rows.sort((a,b)=>a.time.localeCompare(b.time)).map(r=>'<div class="journal-row"><span><small>'+esc(r.time)+'</small> '+esc(r.name)+' · '+fmt(r.amount)+' '+r.unit+(r.kind==='food'&&!hasNutrition(r)?' <b class="pending-note">营养待补</b>':'')+'</span>'+btn('edit:'+r.id,'编辑')+'</div>').join('');
}
function actual(){
 const rows=records().filter(r=>r.date===selected),plan=readPlan(),meals=plan?.days[plan.dates.indexOf(selected)];
 const water=rows.filter(r=>r.kind==='water');
 return '<section class="paper section journal">'+dateInput()+'<h2>计划摄入</h2>'+(meals?nutritionGrid(total(meals.map(m=>m.n))):'<p>当天暂无菜单</p>')+'<h2>实际摄入</h2>'+actualLine(rows)+'<small>仅汇总已记食物，每日参考见上方。</small>'+ledger(rows.filter(r=>r.kind==='food'))+btn('free','从图鉴记一笔')+'</section><section class="board section journal"><h2>饮水手记</h2><p>'+(water.length?water.reduce((s,r)=>s+r.amount,0)+' mL · '+water.length+' 次':'暂无饮水记录')+'</p><div class="water-actions">'+[150,250,300,500].map(n=>btn('water:'+n,n+' mL')).join(' ')+btn('water','自定义')+'</div>'+ledger(water)+'</section><section class="paper section journal"><h2>体重记录</h2>'+ledger(rows.filter(r=>r.kind==='weight'))+btn('weight','填写当日体重')+'</section>';
}
function report(){
 const start=new Date(selected+'T12:00');start.setDate(start.getDate()-(start.getDay()+6)%7);
 const dates=Array.from({length:7},(_,i)=>{const d=new Date(start);d.setDate(d.getDate()+i);return local(d)});
 const rows=records().filter(r=>dates.includes(r.date)), meals=rows.filter(r=>r.kind==='food'),water=rows.filter(r=>r.kind==='water'),weights=rows.filter(r=>r.kind==='weight').sort((a,b)=>a.date.localeCompare(b.date));
 const vals=weights.map(r=>r.amount),lo=Math.min(...vals),hi=Math.max(...vals);
 const pts=weights.map(r=>[16+dates.indexOf(r.date)*44,hi===lo?42:70-52*(r.amount-lo)/(hi-lo)]);
 const chart=pts.length?'<svg class="trend" viewBox="0 0 300 88" aria-label="本周已记录体重趋势"><polyline points="'+pts.map(p=>p.join(',')).join(' ')+'" fill="none" stroke="#65523a" stroke-width="3"/>'+pts.map(([x,y])=>'<rect x="'+(x-3)+'" y="'+(y-3)+'" width="6" height="6" fill="#785536"/>').join('')+'</svg><small>'+weights.map(r=>r.date.slice(5)+' · '+r.amount+' kg').join(' ／ ')+'</small>':'本周暂无体重记录';
 const daysRecorded=new Set(rows.map(r=>r.date)).size;
 const foodCount=new Set(meals.flatMap(r=>r.items)).size;
 const mealCount=new Set(meals.map(r=>r.date+':'+r.slot)).size;
 const waterDays=new Set(water.map(r=>r.date)).size;
 const volume=water.reduce((sum,r)=>sum+r.amount,0);
 const daily=dates.map(date=>aggregate(rows.filter(r=>r.date===date)));
 const usable=daily.filter(day=>day.n && !day.pending);
 const pendingDays=daily.filter(day=>day.pending).length;
 const totals=total(usable.map(day=>day.n));
 const reference=needs(savedProfile).estimates;
 const nutrients=usable.length?'<dl class="intake-grid">'+keys.map((key,i)=>{
   const unit=i?'g':'kcal',round=i?fmt:Math.round;
   const refs=reference?.map(e=>round(i?e.grams[i-1]:e.target));
   return '<div><dt>'+['热量','蛋白质','脂肪','碳水'][i]+'</dt><dd>'+round(totals[key]/usable.length)+' <small>'+unit+'</small></dd><small>'+(refs?'当前参考 '+refs.join('–')+' '+unit:'暂无个人参考')+'</small></div>';
 }).join('')+'</dl>':'<p>暂无可计算的日均值。</p>';
 const weightNote=weights.length>1?'首次 '+vals[0]+' kg · 最近 '+vals.at(-1)+' kg · 变化 '+(vals.at(-1)>vals[0]?'+':'')+fmt(vals.at(-1)-vals[0])+' kg':weights.length?'仅有一次称重，暂时无法观察变化。':'';
 const summary=daysRecorded===0?'这周还没有留下记录。':[
   '这周有 '+daysRecorded+' 天留下了记录。',
   meals.length?'餐桌上记下了 '+foodCount+' 种不同食物。':'还没有饮食记录。',
   waterDays?'其中有 '+waterDays+' 天记下了饮水量。':'',
   usable.length<3?'目前可核算的饮食记录较少，暂不评价营养趋势。':'日均数值仅反映已记下的食物。'
 ].join('');
 const entries=dates.map((d,i)=>'<section class="report-day"><h3><time>'+d.slice(5)+'</time> · 周'+'一二三四五六日'[i]+'</h3>'+actualLine(rows.filter(r=>r.date===d))+'</section>').join('');
 return '<section class="board journal week-cover">'+dateInput()+'<div class="week-heading">'+img('sandwich')+'<h2>'+dates[0].slice(5)+' — '+dates[6].slice(5)+'</h2></div>'+stats([['记录天数',daysRecorded+' / 7 天'],['已记餐次',mealCount+' 餐'],['不同食物',foodCount+' 种'],['已记饮水总量',waterDays?fmt(volume)+' mL':'暂无记录']])+'<p>'+(waterDays?'饮水日均 '+Math.round(volume/waterDays)+' mL · 按有饮水记录的 '+waterDays+' 天计算':'暂无饮水日均值')+'</p></section>'+
 '<section class="paper section journal week-sheet"><h2>每日平均营养</h2><p>纳入 '+usable.length+' / 7 天 · '+pendingDays+' 天营养待补</p>'+nutrients+'<small>仅平均已记食物均可核算的日期。漏记的餐次无法估算。</small><h2>体重趋势</h2>'+chart+'<p>'+weightNote+'</p><h2>本周小结</h2><p>'+summary+'</p></section>'+
 '<section class="paper section journal"><details class="week-days"><summary>查看七天饮食明细</summary>'+entries+'</details></section>';
}
let draft;
let lastWaterTap;
function editor(r,isNew){
 draft={...r,isNew};
 const dialog=document.createElement('dialog');dialog.id='journal-editor';
 const free=r.kind==='food'&&!r.planned;
 const choice=free&&isNew?'<label>图鉴项目<select name="item">'+catalog.map((c,i)=>'<option value="'+i+'">'+(c.kind==='drink'?'饮品':'美食')+' · '+esc(c.name)+'</option>').join('')+'</select></label>':'';
 dialog.innerHTML='<form class="journal"><h2>'+esc(r.name)+'</h2>'+choice+(free?'<label>餐次<select name="slot">'+[...slots,'加餐'].map((s,i)=>'<option value="'+i+'" '+(i===r.slot?'selected':'')+'>'+s+'</option>').join('')+'</select></label>':'')+(r.planned?[.5,.75,1].map((v,i)=>btn('ratio:'+v,['半份','四分之三份','一份'][i])).join(' '):'')+'<label><span class="amount-caption">实际'+(r.kind==='weight'?'体重':'份量')+'（<span data-unit>'+r.unit+'</span>）</span><input name="amount" type="number" min="0.01" step="any" required value="'+(r.amount||'')+'"></label><label>日期<input name="date" type="date" required value="'+r.date+'" '+(r.planned?'readonly':'')+'></label><label>时间<input name="time" type="time" required value="'+r.time+'"></label><p data-spec></p><label data-check hidden><span><input type="checkbox" name="matches"> 符合上述规格，按此计算营养</span></label><p role="status"></p><button class="profile-link">保存记录</button> '+btn('cancel','取消')+(isNew?'':btn('remove','撤销 / 删除记录'))+'</form>';
 document.body.append(dialog);dialog.addEventListener('close',()=>dialog.remove());dialog.showModal();
 const select=dialog.querySelector('[name=item]');
 const spec=()=>{const c=select?catalog[select.value]:null;dialog.querySelector('[data-spec]').textContent=c?.condition||((free&&(c?!c.ingredient:!r.baseN))?'营养待补，可以只记份量。':'');dialog.querySelector("[data-check]").hidden=!c?.condition;dialog.querySelector("[name=matches]").checked=false;if(c){draft.unit=c.ingredient?foods.get(c.ingredient).unit:c.kind==='drink'?'mL':'g';dialog.querySelector('[data-unit]').textContent=draft.unit}};
 select?.addEventListener('change',spec);spec();
 dialog.querySelector('form').onsubmit=e=>{
  e.preventDefault();const f=new FormData(e.target),amount=Number(f.get('amount')),date=f.get('date');
  if(!Number.isFinite(amount)||amount<=0)return;
  const row={...draft,amount,date,time:f.get('time')};delete row.isNew;
  if(free){row.slot=Number(f.get('slot'));if(select){const c=catalog[select.value],ingredient=foods.get(c.ingredient);Object.assign(row,{name:c.name,items:[c.id],baseN:(!c.condition||f.has("matches"))?(ingredient?.nutrients??null):null,baseG:100})}}
  if(row.kind==='food')row.n=hasNutrition({n:row.baseN})?Object.fromEntries(keys.map(k=>[k,row.baseN[k]*amount/row.baseG])):null;
  try{
   if(row.kind==='weight'){
    const id=date+'-weight';
    if(id!==row.id && records().some(x=>x.id===id) && !confirm('该日期已有体重记录，替换它？'))return;
    const next=records().filter(x=>x.id!==row.id&&x.id!==id);
    localStorage.setItem(store,JSON.stringify([...next,{...row,id}]));
   }else write(row.id,row);
   selectDate(date);dialog.close();dialog.remove();render();
  }catch{dialog.querySelector('[role=status]').textContent='保存失败，请重试。'}
 };
}
document.addEventListener('change',e=>{if(e.target.matches('[data-jdate]')&&e.target.value){selectDate(e.target.value);render()}});
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-j]');if(!b)return;
 const [a,v,j]=b.dataset.j.split(':'),dlg=document.querySelector('#journal-editor');
 try{
 if(a==='ratio'){dlg.querySelector('[name=amount]').value=draft.baseG*Number(v);return}
 if(a==='cancel'){dlg.close();dlg.remove();return}
 if(a==='remove'){if(confirm('撤销这条记录？')){write(draft.id,null);dlg.close();dlg.remove();render()}return}
 const rows=records(),now=new Date(),time=now.toTimeString().slice(0,5);
 const base={id:crypto.randomUUID(),date:selected,time,amount:null};
 if(a==='edit'){editor(rows.find(x=>x.id===v),false);return}
 if(a==='meal'){
  const id=mealId(v,j),old=rows.find(x=>x.id===id);
  if(old){editor(old,false);return}
  const plan=readPlan(),m=plan.days[plan.dates.indexOf(v)][j],g=m.parts.reduce((s,p)=>s+p.g,0);
  editor({...base,id,date:v,slot:Number(j),planned:true,kind:'food',name:m.parts[0].name,amount:g,baseG:g,baseN:m.n,items:m.parts.map(p=>p.id),unit:'g'},true);
 }else if(a==='free')editor({...base,kind:'food',name:'自由饮食记录',slot:1,unit:'g'},true);
 else if(a==='water'){const r={...base,kind:'water',name:'饮水',amount:Number(v)||null,unit:'mL'};if(v){const now=performance.now();if(lastWaterTap?.date===r.date && lastWaterTap.amount===r.amount && now-lastWaterTap.time<450)return;write(r.id,r);lastWaterTap={date:r.date,amount:r.amount,time:now};render()}else editor(r,true)}
 else if(a==='weight'){const old=rows.find(r=>r.date===selected&&r.kind==='weight');editor(old||{...base,kind:'weight',name:'体重',unit:'kg'},!old)}
 }catch{alert('无法读取或保存本地记录。')}
});
export async function initRecords(ingredients,planGetter){
 foods=ingredients;readPlan=planGetter;catalog=await (await fetch('nutrition/catalog-links.json')).json();
 window.actualView=()=>{try{return actual()}catch{return '记录读取失败，请检查本地存储。'}};
 window.weekReport=()=>{try{return report()}catch{return '记录读取失败，请检查本地存储。'}};
}








