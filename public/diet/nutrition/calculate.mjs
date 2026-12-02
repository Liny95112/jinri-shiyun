export const nutrients = ['kcal','proteinG','fatG','carbG','fiberG','sodiumMg'];
function positive(n){if(!Number.isFinite(n)||n<=0)throw RangeError('份量须为有限正数');}
function result(values){
  const missing=nutrients.filter(k=>values[k]===null);
  return {values,missing,complete:missing.length===0};
}
export function intake(food,amount,unit,state){
  positive(amount);
  if(food.basis!==100 || !['g','mL'].includes(unit)||unit!==food.unit||state!==food.state)throw Error('单位或生熟状态不一致');
  return result(Object.fromEntries(nutrients.map(k=>{
    const n=food.nutrients[k];
    if(n!=null && (!Number.isFinite(n)||n<0))throw Error('无效营养值');
    return [k,n==null?null:n*amount/100];
  })));
}
export function portions(recipe,grams){
  positive(grams);positive(recipe.servings);positive(recipe.yieldG);
  return grams*recipe.servings/recipe.yieldG;
}
export function recipeIntake(recipe,foods,count=1){
  positive(count);positive(recipe.servings);positive(recipe.yieldG);
  if(!recipe.parts.length)throw Error('缺少食材');
  const rows=recipe.parts.map(p=>intake(foods.get(p.id),p.amount,p.unit,p.state).values);
  return result(Object.fromEntries(nutrients.map(k=>[k,rows.some(r=>r[k]===null)?null:rows.reduce((sum,r)=>sum+r[k],0)*count/recipe.servings])));
}
