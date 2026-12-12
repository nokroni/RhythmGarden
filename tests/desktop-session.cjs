// Run after release:prepare. Uses a disposable profile and blocks real camera access.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { _electron: electron } = require('../posture-engine/node_modules/playwright-core');

const root = path.resolve(__dirname,'..');
const profile = fs.mkdtempSync(path.join(os.tmpdir(),'rhythmgarden-regression-'));
const output = process.env.RG_TEST_SHOTS;
const packaged = process.env.RG_TEST_EXECUTABLE;
const errors = [];
let application;
if(output)fs.mkdirSync(output,{recursive:true});
const button = (p,name) => p.getByRole('button',{name,exact:true});
const click = (p,name) => button(p,name).click();
const visible = (p,selector) => p.locator(selector).waitFor({state:'visible'});
const check = (p,value) => p.getByText(value,{exact:true}).first().waitFor({state:'visible'});
const delay = ms => new Promise(resolve=>setTimeout(resolve,ms));

async function shot(p,name) {
  await p.evaluate(async()=>{
    await document.fonts.ready;
    document.getAnimations().filter(a=>a.effect?.getTiming().iterations!==Infinity).forEach(a=>a.finish());
  });
  await delay(350);
  const layout=await p.evaluate(()=>({
    width:innerWidth,height:innerHeight,contentWidth:document.documentElement.scrollWidth,
    contentHeight:document.documentElement.scrollHeight,
    loaded:document.fonts.check("18px Jua"),
    clipped:[...document.querySelectorAll('button')].filter(el=>el.clientWidth<el.scrollWidth-2).map(el=>el.innerText)
  }));
  console.log(name,layout.width,layout.height,layout.contentHeight);
  assert(layout.loaded && layout.contentWidth<=layout.width+1, name+' '+JSON.stringify(layout));
  assert.deepEqual(layout.clipped,[]);
  if(name!=='11-timeline') {
    assert(layout.contentHeight<=layout.height+2, name+' overflow '+JSON.stringify(layout));
  }
  if(output) {
    const window=await application.browserWindow(p);
    await window.evaluate(win=>win.webContents.invalidate());
    await delay(150);
    const png=await window.evaluate(async win=>{
      const snapshot=await win.webContents.capturePage(undefined,{stayHidden:true,stayAwake:true});
      if(snapshot.isEmpty())throw new Error('Empty window snapshot');
      return snapshot.resize({width:win.getContentBounds().width,quality:'best'}).toPNG().toString('base64');
    });
    fs.writeFileSync(path.resolve(output,name+'.png'),Buffer.from(png,'base64'));
    await window.dispose();
  }
}

async function run(){
  const env={...process.env, RG_TEST_USER_DATA:profile, RG_TEST_SHOW:process.env.RG_TEST_SHOW==='1'?'1':'0'};
  delete env.ELECTRON_RUN_AS_NODE;
  const app=await electron.launch({
    executablePath:packaged||require('electron'),
    args:[...(packaged?[]:[root]),'--disable-gpu','--use-fake-device-for-media-stream','--disable-background-timer-throttling','--disable-renderer-backgrounding'],
    env, timeout:25000
  });
  application=app;
  const watch=page=>{
    page.setDefaultTimeout(5000);
    page.on('pageerror',err=>errors.push(err.message));
    page.on('console',message=>{if(message.type()==='error') errors.push(message.text())});
  };
  let main;
  try {
    main=await app.firstWindow();
    watch(main);
    await app.evaluate(({session,BrowserWindow,app})=>{
      for(const w of BrowserWindow.getAllWindows()) w.webContents.setBackgroundThrottling(false);
      app.on('browser-window-created',(_,w)=>w.webContents.setBackgroundThrottling(false));
      session.defaultSession.setPermissionRequestHandler((_contents,_permission,callback)=>callback(false));
      session.defaultSession.setPermissionCheckHandler(()=>false);
    });
    await main.locator('.startup-screen').waitFor({state:'hidden'});
    async function blockCamera() {
      await main.evaluate(()=>{
        window.testCameraRequests=0;
        Object.defineProperty(navigator.mediaDevices,'getUserMedia',{configurable:true,value:async()=>{
          window.testCameraRequests++;
          throw new DOMException('Camera denied during isolated test','NotAllowedError');
        }});
      });
    }
    const requests=()=>main.evaluate(()=>window.testCameraRequests);
    const history=()=>main.evaluate(()=>JSON.parse(localStorage.getItem('rg-active')||'null'));
    const expand=async()=>{
      await click(main,'Session controls');
      for(let i=0; i<100; i++){
        const child=app.windows().find(w=>w.url().includes('companionControls'));
        if(child){child.setDefaultTimeout(5000);await visible(child,'.session-controls');return child}
        await delay(60);
      }
      throw Error('Missing session controls window');
    };
    const collapsed=async()=>{
      await check(main,'Session controls');
      assert.equal(await button(main,'Session controls').getAttribute('aria-expanded'),'false');
    };
    const companion=async(rest,shared)=>{
      await check(main,rest?'On break':'Working');
      await check(main,shared?'Visible to friends':'Hidden from friends');
      await check(main,rest?'Resume work':'Take a break');
      await main.waitForFunction(value=>JSON.parse(localStorage.getItem('rg-active')||'null')?.rest===value,rest,{polling:50});
    };
    async function expectObservation(expected) {
      await main.waitForFunction(value=>{
        const session=JSON.parse(localStorage.getItem('rg-active')||'null');
        return session?.entries.filter(e=>e.kind==='observation').at(-1)?.state===value;
      },expected,{polling:50});
    }
    await blockCamera();
    await shot(main,'01-welcome');
    await main.getByRole('button',{name:/Try a sample session/}).click();
    await companion(false,true);
    await collapsed();
    await shot(main,'02-working');
    const size=await main.evaluate(()=>[innerWidth,innerHeight]);
    await click(main,'Take a break');
    await companion(true,true);
    await expectObservation('break');
    await shot(main,'03-break');
    await click(main,'Resume work');
    await shot(main,'04-resume');
    await click(main,'Back to companion');
    await companion(true,true);
    await click(main,'Resume work');
    await click(main,'Recalibrate & resume');
    await shot(main,'05-sample-reference');
    await click(main,'Back to camera choice');
    await click(main,'Resume with camera off');
    await companion(false,true);
    await expectObservation('camera-off');
    await shot(main,'06-camera-off');
    const side=await expand();watch(side);
    await shot(side,'07-controls-before');
    await click(side,'Hide pet status');
    await companion(false,false);
    await check(side,'Share pet status');
    await shot(side,'07-controls');
    await shot(main,'08-hidden');
    await click(main,'Garden & friends');
    await check(main,'Alex');
    assert.equal(await main.locator('.friend small').innerText(),'Working');
    await shot(main,'09-garden');
    assert(await main.evaluate(()=>{
      const label=document.querySelector('.scene-label').getBoundingClientRect();
      const sun=document.querySelector('.sun').getBoundingClientRect();
      return label.bottom+8<=sun.top;
    }),'Keep garden label away from the sun');
    await click(main,'Back to companion');
    await companion(false,false);
    await check(main,'Hide controls');
    await check(side,'Share pet status');
    await expectObservation('camera-off');
    await check(side,'Your flower keeps its last observation while the camera is off.');
    await click(main,'Hide controls');
    await main.reload();
    await main.locator('.startup-screen').waitFor({state:'hidden'});
    await blockCamera();
    await companion(false,false);
    assert.equal((await history()).lastDemo,'centered');
    await collapsed();
    await expand();
    await check(side,'Your flower keeps its last observation while the camera is off.');
    await click(main,'Dismiss');
    await click(main,'Take a break');
    await companion(true,false);
    await click(main,'Resume work');
    await click(main,'Recalibrate & resume');
    await click(main,'Use this posture & resume');
    await companion(false,false);
    await expectObservation('demo-centered');
    await click(side,'Share pet status');
    await companion(false,true);
    await click(side,'Settings');
    await shot(main,'10-settings');
    await main.getByRole('switch',{name:'Share pet status'}).click();
    await click(main,'← Back');
    await companion(false,false);
    await click(main,'Garden & friends');
    await click(main,'Take a break');
    await click(main,'Resume work');
    await click(main,'Back to garden');
    await click(main,'Resume work');
    await click(main,'Resume with camera off');
    await check(main,'Back to companion');
    await click(main,'Back to companion');
    await companion(false,false);
    assert.equal(await requests(),0);
    await side.locator('button').first().press('Escape');
    await collapsed();
    await main.locator('.companion-stage').press('Enter');
    await check(main,'Hide controls');
    await click(side,'End session');
    await click(main,'Keep session open');
    await companion(false,false);
    await click(side,'End session');
    await click(main,'End & archive');
    await shot(main,'11-timeline');
    assert.equal(await history(),null);
    await click(main,'← Back');
    await click(main,'Create a garden →');
    await click(main,'Create garden →');
    await click(main,'Continue to session');
    await main.getByRole('switch',{name:'Share pet status'}).click();
    await shot(main,'12-start');
    await click(main,'Start session →');
    await companion(false,true);
    await check(main,'Hide controls');
    await click(main,'Take a break');
    await click(main,'Resume work');
    await click(main,'Recalibrate & resume');
    await visible(main,'[role=alert]');
    await shot(main,'13-camera-denied');
    assert.equal(await requests(),1);
    await expectObservation('break');
    await click(main,'Resume with camera off');
    await companion(false,true);
    assert.equal(await requests(),1);
    await click(side,'Hide pet status');
    await companion(false,false);
    await click(main,'Garden & friends');
    await check(main,'Alex');await click(main,'Back to companion');
    await companion(false,false);
    await click(main,'Hide controls');
    await collapsed();
    await main.reload();
    await main.locator('.startup-screen').waitFor({state:'hidden'});
    await companion(false,false);
    await collapsed();await expectObservation('camera-off');
    await blockCamera();
    await expand();await click(side,'End session');await click(main,'End & archive');
    await click(main,'← Back');
    await click(main,'Continue alone →');await click(main,'Start session →');
    await companion(false,false);
    await check(side,'You are working alone. Your pet status stays private.');
    assert.equal(await button(side,'Share pet status').count(),0);
    await click(main,'Your garden');
    await check(main,'Back to companion');
    assert.equal(await main.locator('.friend').count(),0);
    await click(main,'Back to companion');
    await companion(false,false);
    assert.equal(await requests(),0);
    const finalSize=await main.evaluate(()=>[innerWidth,innerHeight]);
    assert(finalSize.every((d,i)=>Math.abs(d-size[i])<=2),'Window size drift '+size+' -> '+finalSize);
    await click(side,'End session');
    await click(main,'End & archive');
    const archiveCount=()=>main.evaluate(()=>JSON.parse(localStorage.getItem('rg-history')).length);
    assert((await archiveCount())>=3);
    await click(main,'Delete history');
    await click(main,'Cancel');
    assert((await archiveCount())>=3);
    // Only the tests' disposable local profile contains these example sessions.
    await click(main,'Delete history');
    await click(main,'Delete history');
    await check(main,'No sessions yet.');
    assert.equal(await archiveCount(),0);
    await click(main,'← Back');
    await click(main,'Join a garden →');
    await main.getByRole('textbox').fill('expired');
    await click(main,'Review invitation →');
    await click(main,'Try another link');
    await main.getByRole('textbox').fill('garden-demo');
    await click(main,'Review invitation →');
    await click(main,'Not now');
    await click(main,'Review invitation →');
    await click(main,'Join this garden →');
    await check(main,'Member');
    await shot(main,'14-invitation');
    await click(main,'Set up session →');
    await click(main,'Start session →');
    await companion(false,false);
    await click(main,'Hide controls');
    await collapsed();
    await click(main,'Unpin window');
    await click(main,'Keep window on top');
    const testWindow=await app.browserWindow(main);
    try {
      await testWindow.evaluate(w=>w.setSize(360,360));
      await main.waitForFunction(()=>innerWidth<=362 && innerHeight<=362,null,{polling:50});
      await shot(main,'15-small');
      const fits=()=>main.evaluate(()=>{
        const btn=document.querySelector('.session-action').getBoundingClientRect();
        return btn.bottom<=innerHeight+1 && btn.top>=-1;
      });
      assert(await fits(),'Break control fits at minimum size');
      await click(main,'Take a break');
      await companion(true,false);
      assert(await fits(),'Resume control fits at minimum size');
      await click(main,'Resume work');
      await click(main,'Resume with camera off');
      await companion(false,false);
      await shot(main,'16-small-off');
      assert(await fits(),'Break control fits after resume');
      await testWindow.evaluate((w,wh)=>w.setSize(wh[0],wh[1]),size);
    } finally {await testWindow.dispose()}
    await expand();
    for(const lang of ['ja','zh','en']) {
      await main.locator('select.language').selectOption(lang);
      const locale=lang==='zh'?'zh-CN':lang;
      await side.waitForFunction(value=>document.documentElement.lang===value,locale,{polling:50});
      if(lang!=='en') {
        await shot(main,'17-locale-'+lang);
        await shot(side,'18-locale-controls-'+lang);
      }
    }
    await check(side,'Share pet status');
    assert.equal(await requests(),0);
    assert.deepEqual(errors,[]);
    console.log('PASS: sample, camera choice, garden, controls, private history, permission denial, restart, solo, archive deletion, join, pin, small window and language settings.');
  } catch(err) {
    console.error(errors);
    for(const p of app.windows()){
      console.error(p.url().split('/').pop(),await p.locator('body').innerText({timeout:1500}).catch(()=>''));
    }
    throw err;
  } finally {
    await app.close();
  }
}
run().catch(err=>{console.error(err);process.exitCode=1});
