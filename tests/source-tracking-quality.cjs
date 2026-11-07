const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const esbuild=require('../posture-engine/node_modules/esbuild');
(async()=>{
 const {PostureInterpreter}=await import('../posture-engine/interpreter.mjs');
 const pose=(head=0,turn=0)=>({nose:{x:.5+head+turn,y:.18,score:.95},left_eye:{x:.46+head,y:.16,score:.95},right_eye:{x:.54+head,y:.16,score:.95},left_shoulder:{x:.4,y:.35,score:.95},right_shoulder:{x:.6,y:.35,score:.95}});
 const p=new PostureInterpreter();assert(p.calibrate(Array.from({length:7},()=>pose())));for(let t=0;t<=700;t+=100)p.update(pose(-.06),t);
 const fresh=p.update(pose(-.06),800),held=p.update(null,900);assert.equal(fresh.state,'left');assert.equal(fresh.quality,'fresh');assert.equal(held.state,'left');assert.equal(held.quality,'held');assert.equal(p.update(null,1599).quality,'held');assert.equal(p.update(null,1600).quality,'unavailable');assert.equal(p.update(null,1600).state,'unavailable');
 for(let t=1700;t<=2300;t+=100)p.update(pose(),t);assert.equal(p.state,'centered');assert.equal(p.update(pose(0,.04),2400).quality,'held');assert.equal(p.update(pose(),2500).quality,'fresh');assert.equal(p.update(null,2600).quality,'held');assert.equal(p.update(null,3200).quality,'held');
 const callbacks=[];class FakeWorker{postMessage(){} terminate(){}};const context=vm.createContext({URL,Worker:FakeWorker,document:{baseURI:'file:///test/',createElement:()=>({muted:false,playsInline:false,play:()=>Promise.resolve(),pause(){}})},window:{setTimeout:()=>1,clearTimeout(){}},console});
 const code=esbuild.transformSync(fs.readFileSync(path.join(__dirname,'../src/sensing.ts'),'utf8'),{loader:'ts',format:'cjs'}).code;const mod={exports:{}};vm.runInContext('(function(module,exports){'+code+'\n})',context)(mod,mod.exports);
 const c=new mod.exports.SensingController({}, {status(){},result:(state,quality)=>callbacks.push({state,quality})});c.calibrated=true;c.onMessage({type:'result',state:'left',quality:'held'});c.onMessage({type:'result',state:'left',quality:'fresh'});assert.deepEqual(callbacks,[{state:'left',quality:'held'},{state:'left',quality:'fresh'}]);
 // Exercise the actual worker message handler with synthetic landmarks and a mocked detector.
 let current=pose(),messages=[];const points=()=>{const out=[];for(const [name,i] of Object.entries({nose:0,left_eye:2,right_eye:5,left_shoulder:11,right_shoulder:12})){const q=current?.[name];if(q)out[i]={x:q.x,y:q.y,visibility:q.score}}return out};
 const self={postMessage:m=>messages.push(m)};const fakeVision={FilesetResolver:{forVisionTasks:async()=>({})},PoseLandmarker:{createFromOptions:async()=>({detectForVideo:()=>({landmarks:[points()]})})}};
 const workerCode=esbuild.transformSync(fs.readFileSync(path.join(__dirname,'../posture-engine/worker.mjs'),'utf8'),{loader:'js',format:'cjs'}).code;
 const workerContext=vm.createContext({self,performance:{now:()=>0},console});const wm={exports:{}};vm.runInContext('(function(require,module,exports){'+workerCode+'\n})',workerContext)(n=>n==='./interpreter.mjs'?{PostureInterpreter}:n==='@mediapipe/tasks-vision'?fakeVision:require(n),wm,wm.exports);
 const send=data=>self.onmessage({data});await send({type:'init',kind:'mediapipe-full'});await send({type:'calibrate'});for(let t=0;t<7;t++)await send({type:'frame',timestamp:t*100,bitmap:{close(){}}});await send({type:'finish-calibration'});await send({type:'frame',timestamp:700,bitmap:{close(){}}});current=null;await send({type:'frame',timestamp:800,bitmap:{close(){}}});assert.equal(messages.filter(m=>m.type==='result').at(-1).quality,'held');
 console.log('Synthetic quality boundaries, recovery, worker and controller propagation passed.');
})().catch(e=>{console.error(e);process.exitCode=1});
