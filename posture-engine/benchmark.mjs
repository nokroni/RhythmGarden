import { PostureInterpreter } from './interpreter.mjs';
import { performance } from 'node:perf_hooks';
import { writeFileSync } from 'node:fs';
// Synthetic normalized landmarks, not images or recordings.
function pose({head=0,turn=0,shift=0,shoulderShift=0,confidence=.95,noseConfidence=confidence,shoulderConfidence=confidence,noseX}={}) {
  return {nose:{x:noseX??(.5+shift+head+turn),y:.18,score:noseConfidence},left_eye:{x:.46+shift+head,y:.16,score:confidence},right_eye:{x:.54+shift+head,y:.16,score:confidence},left_shoulder:{x:.4+shift+shoulderShift,y:.35,score:shoulderConfidence},right_shoulder:{x:.6+shift+shoulderShift,y:.35,score:shoulderConfidence}};
}
const cases=[
 {name:'normal seated',expected:'centered',sample:()=>pose()},
 {name:'hips absent',expected:'centered',sample:()=>pose()},
 {name:'sustained head shift',expected:'right',sample:()=>pose({head:.065})},
 {name:'mirrored head shift',expected:'left',mirror:true,sample:()=>pose({head:.065})},
 {name:'brief head shift',expected:'centered',sample:i=>pose({head:i<4?.065:0})},
 {name:'whole body translation',expected:'centered',sample:()=>pose({shift:.12})},
 {name:'low face confidence',expected:'unavailable',sample:()=>pose({noseConfidence:.2})},
 {name:'low shoulder confidence',expected:'unavailable',sample:()=>pose({shoulderConfidence:.2})},
 {name:'nose outside frame',expected:'unavailable',sample:()=>pose({noseX:1.05})},
 {name:'leaving frame',expected:'unavailable',sample:()=>null}
];
const results=[];
for(const c of cases){
 const engine=new PostureInterpreter({mirror:c.mirror});
 if(!engine.calibrate(Array.from({length:7},(_,i)=>pose({head:(i-3)*.001}))))throw Error('Calibration failed');
 const states=[];let first=null;const before=performance.now();
 for(let i=0;i<40;i++){const out=engine.update(c.sample(i),i*100);states.push(out.state);if(out.state===c.expected&&first===null)first=i*100}
 results.push({scenario:c.name,expected:c.expected,final:states.at(-1),falseDirectionalCues:c.expected==='centered'?states.filter(x=>x==='left'||x==='right').length:null,transitions:states.slice(1).filter((s,i)=>s!==states[i]).length,firstExpectedMs:first,availabilityPercent:states.filter(s=>s!=='unavailable').length/40*100,interpreterMsTotal:+(performance.now()-before).toFixed(3)});
}
const p=new PostureInterpreter();
if(p.calibrate([pose()]))throw Error('Insufficient calibration accepted');
if(p.update(pose(),0).state!=='unavailable')throw Error('Uncalibrated output');
if(!p.calibrate(Array.from({length:7},()=>pose())))throw Error('Valid calibration rejected');
if(p.calibrate([pose()])||p.update(pose(),100).state!=='unavailable')throw Error('Failed recalibration retained old reference');
const grace=new PostureInterpreter();
if(!grace.calibrate(Array.from({length:7},()=>pose())))throw Error('Grace test calibration failed');
grace.update(pose(),0);
if(grace.update(null,100).state!=='centered'||grace.update(null,799).state!=='centered')throw Error('Short tracking loss should retain the prior status');
if(grace.update(null,800).state!=='unavailable')throw Error('Prolonged tracking loss should become unavailable');
for(let t=900;t<=1500;t+=100)grace.update(pose(),t);
if(grace.state!=='centered')throw Error('Tracking did not recover after prolonged loss');
grace.update(null,1600);grace.update(pose(),1700);grace.update(null,1800);
if(grace.update(null,2300).state!=='centered')throw Error('A recovered frame must reset the loss timer');
for(const name of ['normal seated','hips absent','sustained head shift','mirrored head shift','brief head shift','whole body translation','low face confidence','low shoulder confidence','nose outside frame','leaving frame']){const r=results.find(x=>x.scenario===name);if(r.final!==r.expected)throw Error(`${name} ended ${r.final}, expected ${r.expected}`)}
const report={generatedAt:new Date().toISOString(),runtime:process.version,source:'synthetic development landmark cases; no model inference or camera frames',frameRateHz:10,durationMs:4000,results};
writeFileSync(new URL('./fixture-results.json',import.meta.url),JSON.stringify(report,null,2)+'\n');console.table(results);
