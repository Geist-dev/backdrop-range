const test=require('node:test');
const assert=require('node:assert/strict');
const {solve,sample}=require('../engine.js');
const approx=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
const S=patch=>({...structuredClone(sample),...patch});
test('worked example has a single limiting portrait and 0.8333 m range',()=>{let r=solve(sample);approx(r.maxSharedGap,5/6);assert.deepEqual(r.bottlenecks,[1]);assert.equal(r.works,true);assert.equal(r.shots[1].best.f,50);assert.equal(r.shots[1].candidates.find(c=>c.f===85).maxGap,null)});
test('target can fail without changing the solved range',()=>{let a=solve(sample),b=solve(S({requestedGap:1}));approx(a.maxSharedGap,b.maxSharedGap);assert.equal(b.works,false);assert.equal(b.shots[0].best.works,true);assert.equal(b.shots[1].best.works,false)});
test('exact boundary and zero-gap-only are valid',()=>{let a=solve(S({requestedGap:5/6}));assert.equal(a.works,true);let r=solve({depth:1,backdropWidth:1,backdropHeight:1,sensorWidth:20,sensorHeight:20,clearance:0,requestedGap:0,lenses:[20],shots:[{name:'Square',width:1,height:1,orientation:'portrait'}]});assert.equal(r.maxSharedGap,0);assert.equal(r.works,true)});
test('zero-gap infeasibility cannot be disguised as zero range',()=>{let r=solve(S({depth:.1}));assert.equal(r.maxSharedGap,null);assert.equal(r.works,false);assert.equal(r.shots[0].best,null)});
test('minimum working distance eliminates too-close lenses',()=>{let r=solve(S({clearance:2}));assert.equal(r.shots[0].candidates[0].reason,'minimum working distance');assert.equal(r.shots[2].candidates[2].reason,'minimum working distance');assert.ok(r.shots[2].candidates[3].maxGap>0)});
test('portrait orientation swaps actual sensor sides',()=>{const shot={name:'rectangle',width:1,height:2,orientation:'portrait'},p=solve(S({depth:20,backdropWidth:10,backdropHeight:10,lenses:[50],shots:[shot]})).shots[0].candidates[0],l=solve(S({depth:20,backdropWidth:10,backdropHeight:10,lenses:[50],shots:[{...shot,orientation:'landscape'}]})).shots[0].candidates[0];approx(p.d,50*2/36);approx(l.d,50*2/24)});
test('aspect ratio mismatch preserves actual extra frame dimension',()=>{const r=solve(S({shots:[{name:'tall',width:.4,height:1.6,orientation:'landscape'}],lenses:[35]})),c=r.shots[0].candidates[0];approx(c.frameHeight,1.6);approx(c.frameWidth,2.4);assert.ok(c.frameWidth>.4)});
test('duplicate lens labels are deduplicated and sorted',()=>{assert.deepEqual(solve(S({lenses:[50,24,50,35]})).setup.lenses,[24,35,50])});
test('input validation rejects non-numbers, missing fields, invalid orientation and bounds',()=>{for(const patch of [{depth:NaN},{depth:'4.2'},{lenses:[]},{lenses:[0]},{sensorWidth:10,sensorHeight:20},{requestedGap:-1},{shots:[]},{shots:[{...sample.shots[0],orientation:'diagonal'}]},{shots:[{...sample.shots[0],width:0}]},{shots:[{...sample.shots[0],name:''}]},{shots:Array(21).fill(sample.shots[0])}])assert.throws(()=>solve(S(patch)))});
test('max dimensions and 20x20 matrix are bounded and finite',()=>{const r=solve(S({depth:100,backdropWidth:100,backdropHeight:100,lenses:Array.from({length:20},(_,i)=>10+i*20),shots:Array.from({length:20},(_,i)=>({name:'Shot '+i,width:1,height:1,orientation:'landscape'}))}));assert.equal(r.shots.flatMap(s=>s.candidates).length,400);assert.ok(Number.isFinite(r.maxSharedGap))});
// Independent oracle: physical inequalities by projecting two planes,
// with exhaustive choice of one focal length for each shot and candidate endpoint.
function physical(x,s,f,g){
 const sw=s.orientation==='portrait'?x.sensorHeight:x.sensorWidth,sh=s.orientation==='portrait'?x.sensorWidth:x.sensorHeight;
 const d=Math.max(s.width*f/sw,s.height*f/sh);
 return {ok:d>=x.clearance-1e-9&&d+g<=x.depth+1e-9&&(d+g)*sw/f<=x.backdropWidth+1e-9&&(d+g)*sh/f<=x.backdropHeight+1e-9,d};
}
function brute(x){
 const boundaries=new Set([0]);for(const s of x.shots)for(const f of x.lenses){const sw=s.orientation==='portrait'?x.sensorHeight:x.sensorWidth,sh=s.orientation==='portrait'?x.sensorWidth:x.sensorHeight,d=physical(x,s,f,0).d;for(const value of [x.depth-d,x.backdropWidth*f/sw-d,x.backdropHeight*f/sh-d])if(value>=0)boundaries.add(value)}
 const all=(g,i=0)=>i===x.shots.length||x.lenses.some(f=>physical(x,x.shots[i],f,g).ok&&all(g,i+1));
 return [...boundaries].sort((a,b)=>b-a).find(g=>all(g))??null
}
test('600 seeded setups match exhaustive boundary / lens-combination search',()=>{let seed=26917;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32);for(let i=0;i<600;i++){
 const x=S({depth:1+9*rand(),backdropWidth:.6+5*rand(),backdropHeight:.6+5*rand(),clearance:2*rand(),requestedGap:4*rand(),lenses:[14,24,35,50,85,105].slice(0,2+Math.floor(rand()*5)),shots:Array.from({length:1+Math.floor(rand()*4)},(_,j)=>({name:'S'+j,width:.1+3*rand(),height:.1+3*rand(),orientation:rand()<.5?'portrait':'landscape'}))});
 const expected=brute(x),r=solve(x);
 if(expected===null)assert.equal(r.maxSharedGap,null);else approx(r.maxSharedGap,expected);
 assert.equal(r.works,x.shots.every(s=>x.lenses.some(f=>physical(x,s,f,x.requestedGap).ok)));
 for(const s of r.shots)for(const c of s.candidates)assert.equal(c.works,physical(x,s,c.f,x.requestedGap).ok);
}});
test('serialization contains the exact input and stable results',()=>{let r=solve(sample),restored=JSON.parse(JSON.stringify(r));assert.deepEqual(solve(restored.setup),restored);assert.deepEqual(sample.lenses,[24,35,50,85])});
