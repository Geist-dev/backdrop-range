(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.BackdropRange=factory()})(typeof globalThis==='object'?globalThis:this,function(){
'use strict';
const EPS=1e-9;
const sample={depth:4.2,backdropWidth:2.7,backdropHeight:2.4,sensorWidth:36,sensorHeight:24,clearance:.6,requestedGap:.75,lenses:[24,35,50,85],shots:[{name:'Wide two-person frame',width:1.5,height:1,orientation:'landscape'},{name:'Full-length portrait',width:1.2,height:1.8,orientation:'portrait'},{name:'Tight portrait',width:.75,height:.6,orientation:'landscape'}]};
function num(x,min,max,label){if(typeof x!=='number'||!Number.isFinite(x)||x<min||x>max)throw new Error(label+' must be '+min+'–'+max+'.');return x}
function validate(x){
 if(!x||typeof x!=='object')throw new Error('Provide a setup.');
 let out={};
 for(const [k,min,max,label] of [['depth',.1,100,'Clear depth'],['backdropWidth',.1,100,'Backdrop width'],['backdropHeight',.1,100,'Backdrop height'],['sensorWidth',1,100,'Sensor width'],['sensorHeight',1,100,'Sensor height'],['clearance',0,50,'Minimum working distance'],['requestedGap',0,100,'Requested gap']])out[k]=num(x[k],min,max,label);
 if(out.sensorWidth<out.sensorHeight)throw new Error('Enter the sensor long side first.');
 if(!Array.isArray(x.lenses)||!x.lenses.length||x.lenses.length>20)throw new Error('Enter 1–20 lens focal lengths.');
 out.lenses=[...new Set(x.lenses.map(v=>num(v,5,1200,'Focal length')))].sort((a,b)=>a-b);
 if(!Array.isArray(x.shots)||!x.shots.length||x.shots.length>20)throw new Error('Enter 1–20 shots.');
 out.shots=x.shots.map((s,i)=>{
  if(!s||typeof s.name!=='string'||!s.name.trim()||s.name.length>80)throw new Error('Shot '+(i+1)+' needs a name up to 80 characters.');
  if(!['landscape','portrait'].includes(s.orientation))throw new Error('Invalid orientation for '+s.name);
  return {name:s.name.trim(),width:num(s.width,.05,30,'Shot width'),height:num(s.height,.05,30,'Shot height'),orientation:s.orientation};
 });
 return out;
}
function solve(input){
 const setup=validate(input);
 const shots=setup.shots.map(shot=>{
  const [sw,sh]=shot.orientation==='landscape'?[setup.sensorWidth,setup.sensorHeight]:[setup.sensorHeight,setup.sensorWidth];
  const candidates=setup.lenses.map(f=>{
   const d=f*Math.max(shot.width/sw,shot.height/sh);
   const maxBy={depth:setup.depth-d,width:setup.backdropWidth*f/sw-d,height:setup.backdropHeight*f/sh-d};
   const raw=Math.min(...Object.values(maxBy));
   const reason=d+EPS<setup.clearance?'minimum working distance':raw<-EPS?Object.entries(maxBy).filter(([,v])=>v<-EPS).map(([k])=>k).join(' + '):null;
   const maxGap=reason?null:Math.max(0,raw);
   const limiter=Object.entries(maxBy).filter(([,v])=>Math.abs(v-raw)<=EPS).map(([k])=>k);
   const requiredWidth=(d+setup.requestedGap)*sw/f,requiredHeight=(d+setup.requestedGap)*sh/f;
   return {f,d,maxGap,limiter,reason,frameWidth:d*sw/f,frameHeight:d*sh/f,requiredWidth,requiredHeight,totalDepth:d+setup.requestedGap,works:maxGap!==null&&setup.requestedGap<=maxGap+EPS};
  });
  const viable=candidates.filter(c=>c.maxGap!==null).sort((a,b)=>b.maxGap-a.maxGap||a.f-b.f);
  const fitting=viable.filter(c=>c.works);
  return {...shot,maxGap:viable[0]?.maxGap??null,best:fitting[0]??viable[0]??null,candidates};
 });
 const impossible=shots.some(s=>s.maxGap===null);
 const maxSharedGap=impossible?null:Math.min(...shots.map(s=>s.maxGap));
 return {version:1,setup,shots,maxSharedGap,works:maxSharedGap!==null&&setup.requestedGap<=maxSharedGap+EPS,bottlenecks:shots.map((s,i)=>s.maxGap===null||maxSharedGap!==null&&Math.abs(s.maxGap-maxSharedGap)<=EPS?i:-1).filter(i=>i>=0)};
}
return {solve,validate,sample};
});
