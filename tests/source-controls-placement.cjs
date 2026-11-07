const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const {nearbyPlacement}=require('../electron/controls-placement.cjs');
function inside(b,a){return b.x>=a.x&&b.y>=a.y&&b.x+b.width<=a.x+a.width&&b.y+b.height<=a.y+a.height}
function overlap(a,b){return a.x<b.x+b.width&&b.x<a.x+a.width&&a.y<b.y+b.height&&b.y<a.y+a.height}
for(const area of [{x:0,y:0,width:1920,height:1080},{x:-400,y:50,width:640,height:480},{x:0,y:0,width:320,height:240}]){
 for(const b of [{x:area.x,y:area.y,width:area.width,height:area.height},...[[0,0],[1,0],[0,1],[1,1],[.5,.5]].map(([x,y])=>{const w=Math.min(390,area.width),h=Math.min(390,area.height);return {x:area.x+Math.floor((area.width-w)*x),y:area.y+Math.floor((area.height-h)*y),width:w,height:h}})]){
  const p=nearbyPlacement(b,area);assert(inside(p.garden,area));assert(inside(p.controls,area));assert(!overlap(p.garden,p.controls));assert(p.controls.width>0&&p.controls.height>0);assert(p.garden.width>0&&p.garden.height>0);
 }
}
// Exercise the actual IPC activation handler and placement, with mocked Electron windows.
const handlers={},area={x:0,y:0,width:800,height:600};let b={...area},panel,shown=0,focused=0;
const win={webContents:{send(){}},isDestroyed:()=>false,isMinimized:()=>false,getBounds:()=>b,setBounds:v=>{b=v},setMinimumSize(){},isAlwaysOnTop:()=>true};
const controls={isDestroyed:()=>false,isVisible:()=>false,getBounds:()=>panel||{x:0,y:0,width:0,height:0},setBounds:v=>{panel=v},show(){shown++;focused++},showInactive(){shown++},webContents:{send(){},isLoadingMainFrame:()=>false}};
const electron={app:{whenReady:()=>({then(){}}),on(){}},BrowserWindow:function(){},ipcMain:{on:(n,f)=>handlers[n]=f,handle(){}},session:{},screen:{getDisplayMatching:()=>({workArea:area})}};
const root=path.resolve(__dirname,'..');const context=vm.createContext({console,process:{env:{},argv:[]},URL,__dirname:path.join(root,'electron'),setTimeout(){},clearTimeout(){},require:n=>n==='electron'?electron:n==='./controls-placement.cjs'?{nearbyPlacement}:require(n)});
vm.runInContext(fs.readFileSync(path.join(root,'electron/main.cjs'),'utf8')+'\nwin=globalThis.testWin; controlsWin=globalThis.testControls; mode="compact";',Object.assign(context,{testWin:win,testControls:controls}));
handlers['controls-show']({sender:win.webContents},true);assert.equal(shown,1);assert.equal(focused,1);assert(inside(b,area)&&inside(panel,area)&&!overlap(b,panel));
console.log('Placement geometry and keyboard activation checks passed.');
