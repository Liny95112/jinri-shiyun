const activityFactors = Object.freeze({'久坐':1.2,'轻度活动':1.375,'中度活动':1.55,'高强度活动':1.725});
const goalFactors = Object.freeze({'减脂':0.95,'增肌':1.05,'维持体重':1,'改善饮食习惯':1});
const macroConfig = [
  {name:'蛋白质',share:.20,energy:4},
  {name:'脂肪',share:.30,energy:9},
  {name:'碳水化合物',share:.50,energy:4}
];
function needs(p){
  const stop=reason=>({reason});
  if(!p)return stop('请先在档案页建立个人档案。');
  if(!Number.isInteger(p.age)||p.age<1||!Number.isFinite(p.height)||p.height<30||p.height>280||
    !Number.isFinite(p.weight)||p.weight<1||p.weight>650||!Object.hasOwn(activityFactors,p.activity)||
    !Object.hasOwn(goalFactors,p.goal))return stop('档案缺少有效数据，请检查年龄、身高、体重、目标和活动程度。');
  if(p.age<19||p.age>78)return stop('本工具采用的研究样本为 19–78 岁。此年龄段以外暂不生成成人定量目标。');
  if(!p.context||p.context==='暂不确认')return stop('请编辑档案，确认是否适用一般成年人的估算方式。');
  if(p.context!=='一般健康成人')return stop('孕期、哺乳期、饮食失调风险或需要医疗营养管理时，请向医生或注册营养师了解适合自己的饮食安排。');
  const formula=p.formula??'暂不填写';
  if(!['女性公式','男性公式','暂不填写'].includes(formula))return stop('请核对代谢公式选项。');
  const meters=p.height/100,index=p.weight/meters**2;
  if(index<18.5||index>=30)return stop('当前 BMI 处于偏低或较高范围，建议先核对测量值，并与专业人员讨论合适的目标。');
  if(p.target!=null && (!Number.isFinite(p.target)||p.target/meters**2<18.5||p.target/meters**2>=30||
    (p.goal==='减脂'&&p.target>p.weight)||(p.goal==='增肌'&&p.target<p.weight)))return stop('目标体重与当前目标方向或参考范围不一致，请先核对档案。');
  const base=10*p.weight+6.25*p.height-5*p.age;
  const offsets=formula==='女性公式'?[-161]:formula==='男性公式'?[5]:[-161,5];
  const factor=activityFactors[p.activity], adjustment=goalFactors[p.goal];
  const estimates=offsets.map(offset=>{
    const rest=base+offset,maintenance=rest*factor,target=Math.round(maintenance*adjustment);
    return {rest,maintenance,target,grams:macroConfig.map(m=>target*m.share/m.energy)};
  });
  if(estimates.some(e=>e.rest<=0||e.target<1200))return stop('估算值过低，请复核档案并寻求专业指导。');
  return {formula,factor,adjustment,estimates,note:index>=25?'BMI 较高，仅供筛查参考，应结合身体组成理解。':''};
}
if(typeof module!=='undefined')module.exports={needs,activityFactors,goalFactors,macroConfig};
