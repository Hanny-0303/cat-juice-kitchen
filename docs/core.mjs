export const FRUITS = Object.freeze([
  {id:'apple',name:'苹果',yield:100,color:'#ee7168'},
  {id:'orange',name:'橙子',yield:80,color:'#ffb54d'},
  {id:'pear',name:'雪梨',yield:120,color:'#c3d77c'},
  {id:'strawberry',name:'草莓',yield:30,color:'#f27c95'},
  {id:'grape',name:'葡萄',yield:40,color:'#a18ac5'},
  {id:'pineapple',name:'菠萝',yield:150,color:'#eac358'}
]);
export const total = items => items.reduce((sum,item)=>sum+FRUITS.find(f=>f.id===item.id).yield,0);
export function createRound(level,random=Math.random){
  const limit=level<5?5:6;
  const count = level <= 3 ? level + 2 : 3 + Math.floor(random() * (limit - 2));
  const recipe=Array.from({length:count},()=>({id:FRUITS[Math.floor(random()*FRUITS.length)].id}));
  const target=total(recipe);
  return {level,limit,recipe,target,shape:(level-1)%6,capacity:Math.max(500,Math.ceil(target*1.25/50)*50)};
}
export function judge(round,items){
  if(!items.length||items.length>round.limit) throw new Error('Invalid fruit count');
  const amount=total(items),delta=amount-round.target;
  if(items.some(item=>item.rotten)) return {kind:'rotten',amount,delta,passed:false};
  const kind=delta===0?'exact':Math.abs(delta)<=Math.max(10,round.target*0.05)?'close':'miss';
  return {kind,amount,delta,passed:kind!=='miss'};
}
// A cup's width varies with height. Integrating its circular cross-section
// keeps the liquid volume consistent even when the glass is tapered.
export function fillFraction(volumeFraction,bottomWidth,topWidth){
  const f=Math.max(0,Math.min(1,volumeFraction));
  const b=bottomWidth,d=topWidth-b;
  const integral=h=>b*b*h+b*d*h*h+d*d*h*h*h/3;
  const wanted=f*integral(1);
  let low=0,high=1;
  for(let i=0;i<40;i++){const mid=(low+high)/2;if(integral(mid)<wanted)low=mid;else high=mid;}
  return (low+high)/2;
}
