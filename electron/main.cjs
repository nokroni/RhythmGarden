const { app, BrowserWindow, ipcMain, session, screen } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const {nearbyPlacement} = require('./controls-placement.cjs');
// Squirrel handles installer events and exits before opening the app.
if (require('electron-squirrel-startup')) app.quit();
if (process.env.RG_TEST_USER_DATA) app.setPath('userData', process.env.RG_TEST_USER_DATA);
const devUrl = process.argv.includes('--dev') ? process.env.RG_DEV_URL : null;
if (process.argv.includes('--dev') && (!devUrl || !/^http:\/\/127\.0\.0\.1:\d+\/$/.test(devUrl))) throw new Error('A local development URL is required.');
let win, controlsWin, mode='startup', saveTimer, controlsTimer, controlsState, controlsRequested=false, controlsFocusRequested=false, controlsHover=false;
const defaults={layoutVersion:2,pinned:true, compact:{width:390,height:390}, startup:{width:390,height:390}, settings:{width:600,height:740}, panel:{width:600,height:740}, wide:{width:760,height:740}, expanded:{width:920,height:740}};
let placement={...defaults};
function loadPlacement() {
  try {
    const saved=JSON.parse(fs.readFileSync(path.join(app.getPath('userData'),'window-placement.json'),'utf8'));
    for(const key of ['compact','settings','panel','wide','expanded']) if(saved[key] && Number.isFinite(saved[key].width) && Number.isFinite(saved[key].height)) placement[key]={width:Math.max(360,Math.min(1800,Math.round(saved[key].width))),height:Math.max(360,Math.min(1400,Math.round(saved[key].height)))};
    if(saved.layoutVersion!==2)placement.compact.height=Math.min(1400,placement.compact.width);
    if(Number.isFinite(saved.x)&&Number.isFinite(saved.y)){placement.x=Math.round(saved.x);placement.y=Math.round(saved.y)}
    if(typeof saved.pinned==='boolean')placement.pinned=saved.pinned;
  } catch {}
}
function fit(bounds) {
  const area=screen.getDisplayMatching(bounds).workArea;
  const width=Math.min(Math.max(360,bounds.width),area.width),height=Math.min(Math.max(360,bounds.height),area.height);
  return {width,height,x:Math.max(area.x,Math.min(bounds.x,area.x+area.width-width)),y:Math.max(area.y,Math.min(bounds.y,area.y+area.height-height))};
}
function remember() {
  if(!win || win.isDestroyed() || win.isMinimized() || win.isMaximized())return;
  const b=win.getBounds();placement.x=b.x;placement.y=b.y;placement[mode]={width:b.width,height:b.height};placement.pinned=win.isAlwaysOnTop();
  clearTimeout(saveTimer);saveTimer=setTimeout(()=>{try{fs.writeFileSync(path.join(app.getPath('userData'),'window-placement.json'),JSON.stringify(placement,null,2))}catch{}},250);
}
function placeControls() {
  if(!win||!controlsWin||win.isDestroyed()||controlsWin.isDestroyed())return false;
  const b=win.getBounds(), area=screen.getDisplayMatching(b).workArea;
  const result=nearbyPlacement(b,area);
  if(result.adjusted){
    win.setMinimumSize(Math.min(360,result.garden.width),Math.min(360,result.garden.height));
    win.setBounds(result.garden);
  }
  const current=controlsWin.getBounds();
  if(['x','y','width','height'].some(key=>current[key]!==result.controls[key]))controlsWin.setBounds(result.controls);
  return true;
}
function hideControls(){clearTimeout(controlsTimer);controlsRequested=false;controlsFocusRequested=false;controlsHover=false;if(controlsWin&&!controlsWin.isDestroyed())controlsWin.hide()}
function hideControlsSoon(){clearTimeout(controlsTimer);controlsTimer=setTimeout(()=>{
  if(controlsState?.notice)return;
  const p=screen.getCursorScreenPoint(),inside=w=>w&&!w.isDestroyed()&&w.isVisible()&&(()=>{const b=w.getBounds();return p.x>=b.x&&p.x<b.x+b.width&&p.y>=b.y&&p.y<b.y+b.height})();
  if(controlsHover||inside(win)||inside(controlsWin)||BrowserWindow.getFocusedWindow()===controlsWin){hideControlsSoon();return;}
  hideControls();
},650)}
function createControls(){
  if(controlsWin&&!controlsWin.isDestroyed())return;
  controlsWin=new BrowserWindow({width:260,height:420,show:false,frame:false,transparent:true,hasShadow:false,resizable:false,skipTaskbar:true,parent:win,alwaysOnTop:win.isAlwaysOnTop(),title:'RhythmGarden controls',webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false}});
  controlsWin.webContents.setWindowOpenHandler(()=>({action:'deny'}));
  controlsWin.webContents.on('will-navigate',(event,url)=>{if(devUrl ? !url.startsWith(devUrl) : !url.startsWith('file://'))event.preventDefault()});
  controlsWin.webContents.on('did-finish-load',()=>{if(controlsState)controlsWin?.webContents.send('controls-state',controlsState);if(controlsRequested&&mode==='compact'&&!win?.isMinimized()){if(controlsFocusRequested)controlsWin?.show();else if(!controlsWin?.isVisible())controlsWin?.showInactive();controlsFocusRequested=false}});
  controlsWin.on('closed',()=>{controlsWin=null});
  if(devUrl){const url=new URL(devUrl);url.searchParams.set('companionControls','1');controlsWin.loadURL(url.toString())}
  else controlsWin.loadFile(path.join(__dirname,'../dist/index.html'),{query:{companionControls:'1'}});
}
function showControls(focus){
  if(!win||win.isDestroyed()||mode!=='compact'||win.isMinimized())return;
  clearTimeout(controlsTimer);controlsRequested=true;controlsFocusRequested ||= focus;createControls();
  if(!placeControls())return;
  if(!controlsWin.webContents.isLoadingMainFrame()){if(focus)controlsWin.show();else if(!controlsWin.isVisible())controlsWin.showInactive();controlsFocusRequested=false;}
  if(controlsState)controlsWin.webContents.send('controls-state',controlsState);
}
function createWindow() {
  loadPlacement();
  const size=Math.min(placement.compact.width,placement.compact.height);
  const initial={width:size,height:size};
  if(Number.isFinite(placement.x)&&Number.isFinite(placement.y))Object.assign(initial,fit({...initial,x:placement.x,y:placement.y}));
  win = new BrowserWindow({ ...initial, minWidth:360, minHeight:360, frame:false, resizable:true, alwaysOnTop:placement.pinned, show:!process.env.RG_TEST_USER_DATA || process.env.RG_TEST_SHOW==='1', backgroundColor:'#faf2d8', title:'RhythmGarden', webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false} });
  win.setMenuBarVisibility(false);
  win.on('focus',()=>{if(mode!=='compact'||win.isMinimized())return;if(controlsWin?.isVisible())controlsWin.moveTop();const p=screen.getCursorScreenPoint(),b=win.getBounds();if(p.x>=b.x&&p.x<b.x+b.width&&p.y>=b.y&&p.y<b.y+b.height)showControls(false)});
  win.on('move',()=>{remember();if(controlsWin?.isVisible()&&!placeControls())hideControls()});win.on('resize',()=>{remember();if(controlsWin?.isVisible()&&!placeControls())hideControls()});
  const suspend=()=>{hideControls();win?.webContents.send('window-suspended')};
  win.on('minimize',suspend);win.on('hide',suspend);
  win.on('close',()=>{remember();clearTimeout(saveTimer);try{fs.writeFileSync(path.join(app.getPath('userData'),'window-placement.json'),JSON.stringify(placement,null,2))}catch{}});
  win.on('closed',()=>{if(controlsWin&&!controlsWin.isDestroyed())controlsWin.destroy();win=null});
  win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
  win.webContents.on('will-navigate',(event,url)=>{if(devUrl ? !url.startsWith(devUrl) : !url.startsWith('file://'))event.preventDefault()});
  if(devUrl)win.loadURL(devUrl);else win.loadFile(path.join(__dirname,'../dist/index.html'));
}
function own(event){return win && !win.isDestroyed() && event.sender===win.webContents}
ipcMain.on('window-size',(event,compact)=>{
  if(!own(event)||(typeof compact!=='boolean'&&!['startup','settings','panel','wide'].includes(compact)))return;
  const next=typeof compact==='string'?compact:compact?'compact':'panel';if(next===mode)return;
  if(next!=='compact'){hideControls();win.setMinimumSize(360,360);}
  const b=win.getBounds();placement[mode]={width:b.width,height:b.height};mode=next;
  win.setBounds(fit({...placement[next],x:b.x,y:b.y}),true);remember();
  if(next==='compact')setTimeout(()=>{if(!win||win.isDestroyed()||mode!=='compact')return;const p=screen.getCursorScreenPoint(),r=win.getBounds();if(p.x>=r.x&&p.x<r.x+r.width&&p.y>=r.y&&p.y<r.y+r.height)showControls(false)},150);
});
ipcMain.on('window-minimize',event=>{if(own(event))win.minimize()});
ipcMain.on('window-close',event=>{if(own(event))win.close()});
ipcMain.on('window-move',(event,dx,dy)=>{if(!own(event)||!Number.isInteger(dx)||!Number.isInteger(dy)||Math.abs(dx)>256||Math.abs(dy)>256)return;const b=win.getBounds();win.setBounds(fit({...b,x:b.x+dx,y:b.y+dy}));remember()});
ipcMain.handle('window-pin',(event,value)=>{if(!own(event)||typeof value!=='boolean')return false;win.setAlwaysOnTop(value);if(controlsWin&&!controlsWin.isDestroyed())controlsWin.setAlwaysOnTop(value);remember();return win.isAlwaysOnTop()});
ipcMain.handle('window-is-pinned',event=>!!own(event)&&win.isAlwaysOnTop());
ipcMain.on('controls-show',(event,focus)=>{if(own(event))showControls(focus===true)});
ipcMain.on('controls-hide-soon',event=>{if(own(event))hideControlsSoon()});
ipcMain.on('controls-enter',event=>{if(controlsWin&&!controlsWin.isDestroyed()&&event.sender===controlsWin.webContents){controlsHover=true;clearTimeout(controlsTimer)}});
ipcMain.on('controls-leave',event=>{if(controlsWin&&!controlsWin.isDestroyed()&&event.sender===controlsWin.webContents){controlsHover=false;hideControlsSoon()}});
ipcMain.on('controls-focus',event=>{if(controlsWin&&!controlsWin.isDestroyed()&&event.sender===controlsWin.webContents)clearTimeout(controlsTimer)});
ipcMain.on('controls-blur',event=>{if(controlsWin&&!controlsWin.isDestroyed()&&event.sender===controlsWin.webContents)hideControlsSoon()});
ipcMain.on('controls-state',(event,state)=>{if(!own(event)||!state||typeof state!=='object')return;const dismissed=!!controlsState?.notice&&!state.notice;controlsState=state;if(controlsWin&&!controlsWin.isDestroyed())controlsWin.webContents.send('controls-state',state);if(dismissed&&controlsWin?.isVisible()){const point=screen.getCursorScreenPoint(),inside=b=>point.x>=b.x&&point.x<b.x+b.width&&point.y>=b.y&&point.y<b.y+b.height;if(!inside(controlsWin.getBounds())&&!inside(win.getBounds()))hideControlsSoon()}});
ipcMain.on('controls-request-state',event=>{if(controlsWin&&!controlsWin.isDestroyed()&&event.sender===controlsWin.webContents&&controlsState)controlsWin.webContents.send('controls-state',controlsState)});
ipcMain.on('controls-command',(event,command)=>{if(!controlsWin||controlsWin.isDestroyed()||event.sender!==controlsWin.webContents||!['working','break','garden','settings','end','minimize','close','toggle-pin','dismiss-notice','language-en','language-ja','language-zh','hide'].includes(command))return;if(command==='hide'){hideControls();win?.focus();return}win?.webContents.send('controls-command',command)});
app.whenReady().then(()=>{
  session.defaultSession.webRequest.onBeforeRequest((details,callback)=>{
    try {const url=new URL(details.url);if(['http:','https:','ws:','wss:'].includes(url.protocol)){const allowed=!!devUrl&&url.hostname==='127.0.0.1'&&url.port===new URL(devUrl).port;callback({cancel:!allowed});return}}catch{}
    callback({cancel:false});
  });
  createWindow();
});
app.on('window-all-closed',()=>{if(process.platform!=='darwin')app.quit()});
app.on('activate',()=>{if(BrowserWindow.getAllWindows().length===0){mode='startup';createWindow()}});
