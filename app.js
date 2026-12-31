'use strict';
const {solve,sample}=BackdropRange, $=id=>document.getElementById(id);
const fields=['depth','backdropWidth','backdropHeight','sensorWidth','sensorHeight','clearance','requestedGap'];
let result=null;
const el=(tag,cls,text)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(text!==undefined)a.textContent=text;return a};
const fmt=v=>v===null?'—':Math.abs(v)<.0005?'0.00':v.toFixed(2);
const capFmt=v=>v===null?'—':(Math.floor((v+1e-10)*100)/100).toFixed(2);
function invalidate(){result=null;$('results').hidden=true;$('error').textContent=''}
function addShot(s={name:'New shot',width:1,height:1,orientation:'landscape'}){
 if($('shots').children.length>=20){$('error').textContent='Maximum 20 shots.';return}
 const row=el('div','shot');
 for(const [key,label,type] of [['name','Shot name','text'],['width','Frame width (m)','number'],['height','Frame height (m)','number']]){
  const l=el('label','',label),input=el('input');input.type=type;input.dataset.key=key;input.value=s[key];if(type==='number')input.step='any';else input.maxLength=80;l.append(input);row.append(l);
 }
 const l=el('label','','Orientation'),select=el('select');select.dataset.key='orientation';for(const val of ['landscape','portrait']){const opt=el('option','',val);opt.value=val;select.append(opt)}select.value=s.orientation;l.append(select);row.append(l);
 const remove=el('button','secondary remove','Remove');remove.type='button';remove.addEventListener('click',()=>{if($('shots').children.length===1){$('error').textContent='Keep at least one shot.';return}row.remove();invalidate()});row.append(remove);$('shots').append(row);
}
function getSetup(){
 const x={};for(const k of fields){const raw=$(k).value;if(!raw.trim())throw new Error('Fill all studio fields.');x[k]=Number(raw)}
 const raw=$('lenses').value.split(',').map(s=>s.trim());if(raw.some(v=>!v||!/^\d+(?:\.\d+)?$/.test(v)))throw new Error('Enter focal lengths separated by commas, e.g. 24, 35, 50.');
 x.lenses=raw.map(Number);
 x.shots=[...$('shots').children].map(row=>{const s={};for(const input of row.querySelectorAll('[data-key]')){const k=input.dataset.key; if((k==='width'||k==='height')&&!input.value.trim())throw new Error('Fill each shot dimension.');s[k]=k==='width'||k==='height'?Number(input.value):input.value}return s});return x
}
const ns='http://www.w3.org/2000/svg';function svg(tag,attrs,text){const e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);if(text)e.textContent=text;return e}
function diagram(c,setup){
 const v=svg('svg',{viewBox:'0 0 600 145',class:'diagram',role:'img','aria-label':'Top view: camera, subject plane and usable backdrop, schematic, independent horizontal and vertical scales, not a physical room plan.'});
 const scale=420/Math.max(.01,setup.depth,c.totalDepth), bg=540, sub=bg-setup.requestedGap*scale, cam=sub-c.d*scale, half=48, h=half*setup.backdropWidth/Math.max(setup.backdropWidth,c.requiredWidth), fan=half*c.requiredWidth/Math.max(setup.backdropWidth,c.requiredWidth), subjectFan=fan*c.d/c.totalDepth;
 v.append(svg('path',{d:`M${cam} 66 L${bg} ${66-fan} L${bg} ${66+fan} Z`,fill:c.works?'#9bd8b7':'#ffc89f','fill-opacity':'.55',stroke:c.works?'#27774d':'#a75026','stroke-width':'1.4'}));
 v.append(svg('line',{x1:bg,y1:66-h,x2:bg,y2:66+h,stroke:'#244b42','stroke-width':5,'stroke-linecap':'round'}));
 v.append(svg('line',{x1:sub,y1:66-subjectFan,x2:sub,y2:66+subjectFan,stroke:'#375d63','stroke-width':2,'stroke-dasharray':'4 3'}));v.append(svg('circle',{cx:cam,cy:66,r:6,fill:'#244b42'}));
 v.append(svg('text',{x:Math.max(10,cam),y:135,fill:'#244b42','font-size':14},'Camera')); v.append(svg('text',{x:540,y:135,'text-anchor':'end',fill:'#244b42','font-size':14},'Backdrop'));
 v.append(svg('text',{x:300,y:18,'text-anchor':'middle',fill:'#244b42','font-size':14},'Camera → subject '+fmt(c.d)+' m · subject → backdrop '+fmt(setup.requestedGap)+' m'));
 return v
}
function render(r){
 $('results').hidden=false;$('maximum').textContent=r.maxSharedGap===null?'No fit':capFmt(r.maxSharedGap)+' m';
 $('verdict').textContent=r.works?'All shots fit at your '+fmt(r.setup.requestedGap)+' m target.':r.maxSharedGap===null?'At least one shot cannot fit even with zero gap.':'Your '+fmt(r.setup.requestedGap)+' m target exceeds the common range.';
 $('limit').textContent='Limiting shot'+(r.bottlenecks.length===1?'':'s')+': '+r.bottlenecks.map(i=>r.shots[i].name).join(', ')+'. Gap caps rounded down to 0.01 m; JSON retains full precision. Try a smaller target, wider or taller usable backdrop, different framing or available lenses.';
 const range=$('range');range.replaceChildren();
 if(r.maxSharedGap!==null){range.append(el('div','','Usable gap: 0 – '+capFmt(r.maxSharedGap)+' m'));const track=el('div','track'),fill=el('div','fill'),marker=el('div','marker'),axis=Math.max(.001,r.maxSharedGap,r.setup.requestedGap);fill.style.width=100*r.maxSharedGap/axis+'%';marker.style.left=100*r.setup.requestedGap/axis+'%';track.append(fill,marker);range.append(track,el('div','','Orange marker = requested '+fmt(r.setup.requestedGap)+' m'))}
 const cards=$('cards');cards.replaceChildren();
 for(const s of r.shots){
  const card=el('article','card'),head=el('div','card-head');head.append(el('h3','',s.name),el('span','badge'+(s.best?.works?'':' bad'),s.best?.works?'Target fits':s.best?'Reduce gap':'No viable lens'));card.append(head);
  card.append(el('p','',s.maxGap===null?'No lens meets even the base framing and working-distance limits.':'Maximum gap for this shot: '+capFmt(s.maxGap)+' m. '+(s.best.works?'Suggested lens: ':'Best available lens (target fails): ')+s.best.f+' mm. Limit: '+s.best.limiter.join(' / ')+'.'));
  if(s.best){card.append(diagram(s.best,r.setup));card.append(el('p','','Camera to subject '+fmt(s.best.d)+' m. At target: backdrop needs '+fmt(s.best.requiredWidth)+' × '+fmt(s.best.requiredHeight)+' m; total camera-to-backdrop length '+fmt(s.best.totalDepth)+' m.'))}
  const wrap=el('div','tablewrap'),table=el('table'),thead=el('thead'),tr=el('tr');for(const t of ['Lens','Camera → subject','Max gap','Target status'])tr.append(el('th','',t));thead.append(tr);table.append(thead);const body=el('tbody');for(const c of s.candidates){const row=el('tr');row.append(el('td','',c.f+' mm'),el('td','',fmt(c.d)+' m'),el('td','',c.maxGap===null?'—':capFmt(c.maxGap)+' m'),el('td',c.works?'good':'badtext',c.works?'Fits':c.reason?'No fit: '+c.reason:'Limited by '+c.limiter.join(' / ')));body.append(row)}table.append(body);wrap.append(table);card.append(wrap);cards.append(card);
 }
}
function calculate(){invalidate();try{result=solve(getSetup());render(result)}catch(e){$('error').textContent=e.message}}
function reset(){for(const k of fields)$(k).value=sample[k];$('lenses').value=sample.lenses.join(', ');$('shots').replaceChildren();sample.shots.forEach(addShot);calculate()}
$('shots').addEventListener('input',invalidate);$('shots').addEventListener('change',invalidate);fields.concat('lenses').forEach(k=>$(k).addEventListener('input',invalidate));
$('add').addEventListener('click',()=>{if($('shots').children.length<20){addShot();invalidate()}else $('error').textContent='Maximum 20 shots.'});
$('calculate').addEventListener('click',calculate);$('reset').addEventListener('click',reset);
$('export').addEventListener('click',()=>{if(!result)return;const u=URL.createObjectURL(new Blob([JSON.stringify(result,null,2)+'\n'],{type:'application/json'})),a=el('a');a.href=u;a.download='backdrop-range-report.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),500)});
reset();
