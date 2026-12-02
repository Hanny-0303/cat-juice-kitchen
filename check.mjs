import assert from 'node:assert/strict';
import {FRUITS,total,createRound,judge,fillFraction} from './docs/core.mjs';
for(let level=1;level<=100;level++)for(let sample=0;sample<30;sample++){
 const round=createRound(level);
 assert(round.recipe.length<=round.limit);
 assert.equal(judge(round,round.recipe).kind,'exact');
 assert.equal(total(round.recipe),round.target);
 assert.equal(judge(round,round.recipe.map((f,i)=>({...f,rotten:i===0}))).kind,'rotten');
}
const r={target:300,limit:5};
assert.equal(judge(r,[{id:'apple'},{id:'apple'},{id:'apple'}]).kind,'exact');
assert.equal(judge(r,[{id:'apple'},{id:'orange'},{id:'pear'}]).kind,'exact');
assert.equal(judge(r,[{id:'pineapple'},{id:'pear'},{id:'grape'}]).kind,'close');
assert.equal(judge(r,[{id:'apple'}]).kind,'miss');
assert.equal(judge(r,[{id:'apple',rotten:true},{id:'apple'},{id:'apple'}]).passed,false);
assert.throws(()=>judge(r,[]));
assert.throws(()=>judge(r,Array(6).fill({id:'apple'})));
assert(Math.abs(fillFraction(.5,80,80)-.5)<1e-8);
assert(fillFraction(.5,60,120)>.5);
assert(fillFraction(.5,120,60)<.5);
assert(fillFraction(0,80,80)<1e-8);
assert(Math.abs(fillFraction(1,80,80)-1)<1e-8);
assert.equal(new Set(FRUITS.map(f=>f.id)).size,FRUITS.length);
console.log('Passed: 3,000 solvable rounds, fixed yields, tolerance, rotten-fruit failure, slot limits and cup geometry.');
