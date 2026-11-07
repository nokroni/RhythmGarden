// Frozen engineering regression cases distinct from the development fixtures.
// These hand-authored proxies are not independent human recordings or error-rate estimates.
import {PostureInterpreter} from './interpreter.mjs';
import {writeFileSync} from 'node:fs';
function sample({head=0,turn=0,shoulder=0,shift=0,eyeScore=.95}={}){
 return {nose:{x:.51+shift+head+turn,y:.18,score:.95},left_eye:{x:.47+shift+head,y:.16,score:eyeScore},right_eye:{x:.55+shift+head,y:.16,score:eyeScore},left_shoulder:{x:.41+shift+shoulder,y:.36,score:.95},right_shoulder:{x:.61+shift+shoulder,y:.36,score:.95}};
}
const cases=[
 {name:'face-turn proxy',input:{turn:.030},expected:'unavailable'},
 {name:'shoulder-only proxy',input:{shoulder:-.033},expected:'unavailable'},
 {name:'coherent head shift',input:{head:-.060},expected:'left'},
 {name:'whole-view shift',input:{shift:.09},expected:'centered'},
 {name:'eye occluded',input:{eyeScore:.2},expected:'unavailable'},
 // The same eye/nose geometry can arise from another motion; no gate can distinguish it here.
 {name:'ambiguous coupled facial movement',input:{head:.06},expected:'centered',knownAmbiguity:true}
];
const results=[];
for(const c of cases){const engine=new PostureInterpreter();if(!engine.calibrate(Array.from({length:7},()=>sample())))throw Error('Calibration failed');const states=Array.from({length:40},(_,i)=>engine.update(sample(c.input),i*100).state);const row={name:c.name,expected:c.expected,final:states.at(-1),directionalFrames:states.filter(s=>s==='left'||s==='right').length,frames:states.length,knownAmbiguity:!!c.knownAmbiguity};if(!c.knownAmbiguity&&row.final!==c.expected)throw Error(`${c.name}: ${row.final}`);results.push(row)}
const report={scope:'Hand-authored synthetic engineering cases distinct from development fixtures, not independent real-user validation or a human error rate.',generatedAt:new Date().toISOString(),results};writeFileSync(new URL('./held-out-synthetic-results.json',import.meta.url),JSON.stringify(report,null,2)+'\n');console.table(results);
