const PROFILE_KEY = 'jinri-shiyun:diet:profile:v1';
const goals = ['减脂','增肌','维持体重','改善饮食习惯'];
const activities = ['久坐','轻度活动','中度活动','高强度活动'];
const fields = [
  ['age','年龄（岁）',1,125,1],
  ['height','身高（cm）',30,280,0.1],
  ['weight','当前体重（kg）',1,650,0.1],
  ['target','目标体重（kg，可选）',1,650,0.1]
];
let savedProfile = null;
let editing = false;
let profileNotice = '';
let readProblem = false;

function validProfile(p) {
  return p && goals.includes(p.goal) && activities.includes(p.activity) &&
    fields.every(([key,,min,max,step]) => {
      const v=p[key];
      return key==='target' && v===null || Number.isFinite(v) && v>=min && v<=max &&
        Number.isInteger(step===1?v:v*10);
    });
}
try {
  const raw=localStorage.getItem(PROFILE_KEY);
  if(raw!==null){
    const p=JSON.parse(raw);
    if(!validProfile(p))throw Error();
    savedProfile=p;
  }
} catch { readProblem=true;profileNotice='无法读取本机档案。请检查浏览器存储设置，或清空此档案后重新建立。'; }

function bmi(p){return (p.weight/(p.height/100)**2).toFixed(1)}
function bmiNote(age){return age<18?'未成年人仅显示计算值，不使用成人 BMI 标准。':'BMI 仅作参考，不用于医疗诊断。'}
function choices(name,title,options,value){
  return '<label>'+title+'<select name="'+name+'" required><option value="">请选择</option>'+options.map(s=>'<option '+(value===s?'selected':'')+'>'+s+'</option>').join('')+'</select></label>';
}
function profile(){
  const p=savedProfile;
  const figure='<img src="assets/body-guide.png" alt="固定中性人体示意图">';
  const status='<p id="profile-status" role="status">'+profileNotice+'</p>';
  const erase='<button type="button" data-profile="clear">清空资料</button>';
  const confirmBox='<dialog id="erase-profile"><h2>清空个人档案？</h2><p>本机保存的身体数据、目标和活动程度将被删除。</p><form method="dialog"><button value="cancel" autofocus>保留资料</button><button value="erase">确认清空</button></form></dialog>';
  if(readProblem)return status+erase+confirmBox;
  if(editing || !p){
    return '<form id="profile-form" class="paper"><h2>'+(p?'编辑档案':'首次建档')+'</h2><p class="muted">资料只保存在当前浏览器。</p><div class="profile-fields">'+
      fields.map(([key,label,min,max,step])=>'<label>'+label+'<input type="number" inputmode="'+(step===1?'numeric':'decimal')+'" name="'+key+'" min="'+min+'" max="'+max+'" step="'+step+'" '+(key==='target'?'':'required')+' value="'+(p?.[key]??'')+'"></label>').join('')+
      choices('goal','饮食目标',goals,p?.goal)+choices('activity','活动程度',activities,p?.activity)+choices('formula','代谢公式（可选）',['暂不填写','女性公式','男性公式'],p?.formula??'暂不填写')+choices('context','估算适用情况',['暂不确认','一般健康成人','孕期或哺乳期','需医疗营养管理或有饮食失调风险'],p?.context??'暂不确认')+'</div><p class="muted">公式选项仅用于能量估算，与性别认同及示意图无关。暂不填写时展示两种公式的区间。</p><p id="bmi-preview" aria-live="polite"></p><button class="save-profile">保存档案</button>'+(p?'<button type="button" data-profile="cancel">取消编辑</button>':'')+'</form>'+status;
  }
  return '<section class="paper"><div class="row"><h2>身体档案</h2><small>'+p.age+' 岁</small></div><div class="body-map"><div><small>身高</small><b>'+p.height+' cm</b><small>目标体重</small><b>'+(p.target===null?'未设定':p.target+' kg')+'</b></div>'+figure+'<div><small>当前体重</small><b>'+p.weight+' kg</b><small>BMI 参考值</small><b>'+bmi(p)+'</b></div></div><p class="muted">'+bmiNote(p.age)+'</p></section><section class="board section"><h2>我的目标</h2>'+stats([['饮食目标',p.goal],['活动程度',p.activity]])+'</section><div class="profile-actions"><button data-profile="edit">编辑档案</button>'+erase+'</div>'+confirmBox+status;
}
document.addEventListener('input',e=>{
  const f=e.target.closest('#profile-form');if(!f)return;
  const [age,height,weight]=['age','height','weight'].map(k=>f.elements[k]);
  document.querySelector('#bmi-preview').textContent=[age,height,weight].every(el=>el.validity.valid)?
    'BMI 参考值 '+bmi({height:height.valueAsNumber,weight:weight.valueAsNumber})+' · '+bmiNote(age.valueAsNumber):'';
});
document.addEventListener('submit',e=>{
  const f=e.target;if(f.id!=='profile-form')return;e.preventDefault();
  const data=Object.fromEntries(new FormData(f));
  for(const [key] of fields)data[key]=data[key]===''?null:Number(data[key]);
  if(!f.reportValidity() || !validProfile(data))return;
  try{localStorage.setItem(PROFILE_KEY,JSON.stringify(data))}
  catch{document.querySelector('#profile-status').textContent='保存失败，请检查浏览器存储后重试。';return}
  savedProfile=data;editing=false;profileNotice='档案已保存在本机。';render();
});
document.addEventListener('click',e=>{
  const action=e.target.closest('[data-profile]')?.dataset.profile;if(!action)return;
  if(action==='clear'){
    const d=document.querySelector('#erase-profile');d.returnValue='';
    d.addEventListener('close',()=>{
      if(d.returnValue!=='erase')return;
      try{localStorage.removeItem(PROFILE_KEY)}catch{profileNotice='清空失败，请重试。';render();return}
      readProblem=false;savedProfile=null;editing=false;profileNotice='个人档案已清空。';render();
    },{once:true});d.showModal();return;
  }
  editing=action==='edit';profileNotice='';render();
});
