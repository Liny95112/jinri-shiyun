const pages=['档案','菜单','营养','周报'],titles=['我的档案','七天饮食计划','今日营养','本周饮食成长报告'];
const tabIds=['profile','menu','nutrition','report'];
const currentTab=()=>Math.max(0,tabIds.indexOf(location.hash.slice(1)));
let page=currentTab(),day=0;
window.addEventListener('hashchange',()=>{page=currentTab();editing=false;render()});
const img=(name,alt='')=>'<img src="assets/'+name+'.png" alt="'+alt+'">';
const stats=rows=>'<div class="stats">'+rows.map(([key,v])=>'<div><small>'+key+'</small><b>'+v+'</b></div>').join('')+'</div>';
const bar=(n)=>'<div class="bar"><i style="width:'+n+'%"></i></div>';
function menu(){return window.planView?.() ?? '<section class="paper">正在读取本地营养库…</section>'}
function dashboard(){
  const r=needs(savedProfile);
  const actual=window.actualView?.() ?? '正在读取记录…';
  if(r.reason)return '<section class="paper"><h2>每日参考目标</h2><p>'+r.reason+'</p><button class="profile-link" data-page="0">查看档案</button></section>'+actual;
  const range=(read,places=0)=>r.estimates.map(e=>read(e).toFixed(places)).join(' – ');
  return '<section class="board"><small>'+savedProfile.goal+' · 每日参考热量</small><h2 class="need-energy">'+range(e=>e.target)+' kcal</h2><p>'+ (savedProfile.goal==='改善饮食习惯'?'以维持热量为参考，不要求限制摄入。':'按本地档案估算，实际需求因人而异。')+'</p></section><section class="paper"><h2>三大营养素参考量</h2>'+macroConfig.map((m,i)=>'<div class="line"><b>'+m.name+' · '+Math.round(m.share*100)+'%</b><span>'+range(e=>e.grams[i],1)+' g</span></div>').join('')+'</section>'+actual+'<section class="paper basis"><h2>计算依据</h2><p>Mifflin-St Jeor · '+r.formula+'。静息消耗约 '+range(e=>e.rest)+' kcal/日，乘活动系数 '+r.factor+'，维持热量约 '+range(e=>e.maintenance)+' kcal/日。</p><p>目标乘数 '+r.adjustment+'。活动系数和目标调整为产品初始估算参数。营养素比例取自成人 AMDR 范围，克数显示到一位小数。</p><p>'+r.note+'仅作一般饮食参考。</p></section>';
}
function report(){return window.weekReport?.() ?? '正在读取记录…'}
function render(){document.querySelector("header small").textContent=page===0?"本地个人资料":page===1?"本地七天计划":page===2?"本地估算":"本地成长手记";document.querySelector("article").dataset.view=["profile","menu","nutrition","report"][page];document.querySelector('nav').innerHTML=pages.map((s,i)=>'<button data-page="'+i+'" aria-pressed="'+(page===i)+'">'+s+'</button>').join('');document.querySelector('article').innerHTML='<h1>'+titles[page]+'</h1>'+[profile,menu,dashboard,report][page]()}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b || !(b.hasAttribute('data-page') || b.hasAttribute('data-day')))return;if(b.hasAttribute('data-page')){page=+b.dataset.page;if(currentTab()!==page)history.pushState(null,"","#"+tabIds[page]);editing=false;if(!readProblem)profileNotice='';}if(b.hasAttribute('data-day'))day=+b.dataset.day;render();const selector=[...b.attributes].find(a=>a.name.startsWith('data-'));if(selector)document.querySelector('['+selector.name+'="'+selector.value+'"]').focus({preventScroll:true})});render();



