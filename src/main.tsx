import React, {useEffect, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Pet, Flower} from './art';
import {SensingController, type Quality} from './sensing';
import {localize, type Language} from './i18n';
import {ControlsWindow, SessionControls, type ControlsState, type PanelCommand} from './session-controls';
import {HistoryCard,lastObserved, type Entry, type Observation, type ObservedDirection} from './history';
import '@fontsource/dm-sans/400.css';
import './enka-face.css';
import './style.css';
import './pixel.css';
import './companion.css';

type Screen = 'welcome'|'create'|'join'|'review'|'expired'|'invite'|'members'|'setup'|'camera'|'resume-camera'|'companion'|'garden'|'settings'|'history'|'end'|'delete';
type Direction = 'centered'|'left'|'right'|'unavailable';
declare global { interface Window { desktop?: {setCompact:(v:boolean|'startup'|'settings'|'panel'|'wide')=>void;onSuspended:(callback:()=>void)=>()=>void;minimize:()=>void;close:()=>void;moveBy:(x:number,y:number)=>void;isPinned:()=>Promise<boolean>;setPinned:(value:boolean)=>Promise<boolean>;showControls:(focus:boolean)=>void;publishControls:(state:ControlsState)=>void;requestControlsState:()=>void;sendControlCommand:(command:string)=>void;onControlsState:(callback:(state:ControlsState)=>void)=>()=>void;onControlCommand:(callback:(command:string)=>void)=>()=>void} } }
const stamp=()=>new Date().toLocaleTimeString([], {hour:'numeric',minute:'2-digit'});
type SavedSession={entries:Entry[];rest:boolean;direction:Direction;lastDirection?:ObservedDirection|null;demoDirection:boolean;social:boolean;garden:string;sample?:boolean;lastDemo?:ObservedDirection|null;resumeCameraPrompt?:boolean;cameraOffNotice?:boolean};
function readSession():SavedSession|null {try{const value=JSON.parse(localStorage.getItem('rg-active')||'null');return value&&Array.isArray(value.entries)&&['left','right','centered','unavailable'].includes(value.direction)?value:null}catch{return null}}
const savedSession=readSession();
function App(){
 const [screen,S]=useState<Screen>(savedSession?'companion':'welcome'),[garden,G]=useState(savedSession?.garden||'Study Garden'),[link,L]=useState(''),[social,Q]=useState(!!savedSession?.social),[sharing,H]=useState(false),[camera,C]=useState(false),[calibrated,K]=useState(false),[rest,R]=useState(!!savedSession?.rest || !!savedSession?.resumeCameraPrompt),[direction,D]=useState<Direction>(savedSession?.direction||'centered'),[friend,F]=useState('Working'),[entries,E]=useState<Entry[]>(savedSession?.entries||[]),[archives,A]=useState<Entry[][]>(()=>{try{const a=JSON.parse(localStorage.getItem('rg-history')||'[]');return Array.isArray(a)?a:[]}catch{return []}}),[copy,CP]=useState(false);
 const [sample,setSample]=useState(!!savedSession?.sample);
 const [joined,setJoined]=useState(false);
 const [controlsOpen,setControlsOpen]=useState(()=>localStorage.getItem('rg-final-controls')==='open');
 const [requesting,setRequesting]=useState(false),pendingRef=useRef(false);
 const [resumeReturn,RR]=useState<'companion'|'garden'>('companion'),[cameraOffNotice,CN]=useState(!!savedSession?.cameraOffNotice);
 const [setupReturn,SR]=useState<Screen|null>(null);
 const [starting,SetStarting]=useState(()=>!(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches));
 const toggleRef=useRef<HTMLButtonElement|null>(null);
 useEffect(()=>{localStorage.setItem('rg-final-controls',controlsOpen?'open':'closed')},[controlsOpen]);
 useEffect(()=>{if(!starting)return;const timer=window.setTimeout(()=>SetStarting(false),900);return()=>window.clearTimeout(timer)},[]);
 const [stream,SS]=useState<MediaStream|null>(null),[cameraError,CE]=useState(''),[cameraReturn,CR]=useState<Screen>('setup'),[historyReturn,HR]=useState<Screen>('garden'),[deleteReturn,DR]=useState<Screen>('settings'),[active,AC]=useState(!!savedSession),[demoDirection,DD]=useState(!!savedSession?.demoDirection),[lastDirection,LD]=useState<ObservedDirection|null>(()=>lastObserved(savedSession?.entries||[])),[lastDemo,LDemo]=useState<ObservedDirection|null>(savedSession?.lastDemo ?? (savedSession?.demoDirection&&savedSession.direction!=='unavailable'?savedSession.direction:null)),[motion,M]=useState(true),[facilitator,Fac]=useState(false),[quality,Ql]=useState<Quality>('unavailable'),[engineStatus,ES]=useState<'loading'|'ready'|'calibrating'|'tracking'|'error'>('ready'),[pinned,SP]=useState(true),[language,SL]=useState<Language>(()=>{const l=localStorage.getItem('rg-language');return l==='ja'||l==='zh'?l:'en'});
 const streamRef=useRef<MediaStream|null>(null), requestRef=useRef(0), engineRef=useRef<SensingController|null>(null),previewRef=useRef<HTMLVideoElement|null>(null),activeRef=useRef(!!savedSession),restRef=useRef(rest),lastObservationRef=useRef<Observation|null>(null),dragRef=useRef<{x:number;y:number}|null>(null);
 useEffect(()=>{localStorage.setItem('rg-history',JSON.stringify(archives))},[archives]);
 useEffect(()=>{localStorage.setItem('rg-language',language);document.documentElement.lang=language==='zh'?'zh-CN':language},[language]);
 useEffect(()=>{void window.desktop?.isPinned().then(SP)},[]);
 useEffect(()=>{if(active)localStorage.setItem('rg-active',JSON.stringify({entries,rest,direction,lastDirection,lastDemo,demoDirection,social,garden,sample,cameraOffNotice}));else localStorage.removeItem('rg-active')},[active,entries,rest,direction,lastDirection,lastDemo,demoDirection,social,garden,sample,cameraOffNotice]);
 useEffect(()=>{window.desktop?.setCompact(starting?'startup':screen==='companion'?true:screen==='settings'?'settings':screen==='camera'||screen==='garden'?'wide':'panel')},[starting]);
 useEffect(()=>{activeRef.current=active;restRef.current=rest},[active,rest]);
 useEffect(()=>{const video=previewRef.current;if(video){video.srcObject=stream;if(stream)void video.play().catch(()=>{});return()=>{video.srcObject=null}}},[screen,stream]);
 useEffect(()=>{const closeGap=()=>{try{const saved=JSON.parse(localStorage.getItem('rg-active')||'null') as SavedSession|null;if(!saved||saved.rest)return;const last=[...saved.entries].reverse().find(e=>e.kind==='observation');if(last?.state==='camera-off')return;saved.entries.push({time:stamp(),text:'camera-off',at:Date.now(),kind:'observation',state:'camera-off'});saved.direction='unavailable';saved.demoDirection=false;localStorage.setItem('rg-active',JSON.stringify(saved))}catch{}};window.addEventListener('beforeunload',closeGap);return()=>window.removeEventListener('beforeunload',closeGap)},[]);
 useEffect(()=>()=>{requestRef.current++;engineRef.current?.close();streamRef.current?.getTracks().forEach(t=>t.stop());streamRef.current=null},[]);
 const go=(s:Screen)=>{if(screen==='camera'&&s!=='camera'){requestRef.current++;pendingRef.current=false;setRequesting(false)}if(s==='setup'&&screen!=='camera')SR(screen==='history'?'history':null);if(s==='camera'){CR(screen==='resume-camera'?'resume-camera':screen==='settings'?'settings':'setup');CE('')}if(s==='history'&&['settings','garden','welcome','setup'].includes(screen))HR(screen);if(s==='delete'&&(screen==='settings'||screen==='history')){DR(screen);if(screen==='settings')HR('settings')}S(s);window.desktop?.setCompact(s==='companion'?true:s==='settings'?'settings':s==='camera'||s==='garden'?'wide':'panel')};
 const event=(text:string)=>E(v=>[...v,{time:stamp(),text,at:Date.now(),kind:'event'}]);
 const stop=()=>{requestRef.current++;pendingRef.current=false;setRequesting(false);engineRef.current?.close();engineRef.current=null;streamRef.current?.getTracks().forEach(t=>t.stop());streamRef.current=null;SS(null);C(false);K(false);Ql('unavailable');ES('ready');CE('')};
 useEffect(()=>window.desktop?.onSuspended(()=>{if(streamRef.current||pendingRef.current){stop();CE('Camera released while the window was minimized.')}}),[]);
 useEffect(()=>{const onVisibility=()=>{if(document.hidden&&(streamRef.current||pendingRef.current)){stop();CE('Camera released while the window was hidden.')}};document.addEventListener('visibilitychange',onVisibility);return()=>document.removeEventListener('visibilitychange',onVisibility)},[]);
 const enable=async()=>{
   if(sample||pendingRef.current||streamRef.current)return;
   const request=++requestRef.current;
   pendingRef.current=true;setRequesting(true);CE('');
   try {
     const st=await navigator.mediaDevices.getUserMedia({video:true,audio:false});
     if(request!==requestRef.current||document.hidden){st.getTracks().forEach(t=>t.stop());return}
     streamRef.current=st;SS(st);C(true);CN(false);DD(false);LDemo(null);D('unavailable');
     st.getVideoTracks().forEach(track=>track.addEventListener('ended',()=>{
       if(streamRef.current===st){stop();CE('Camera disconnected.')}
     }));
     engineRef.current=new SensingController(st,{
       status:(value,message)=>{
         if(streamRef.current!==st)return;
         ES(value);if(value==='tracking')K(true);
         if(message)CE(message);
         if(value==='error'){stop();CE(message||'Tracking unavailable.')}
       },
       result:(value,freshness)=>{
         if(streamRef.current!==st)return;
         D(value);Ql(freshness);
         if(freshness==='fresh'&&value!=='unavailable'&&activeRef.current&&!restRef.current)LD(value);
       }
     });
   }catch{
     if(request===requestRef.current){stop();CE('Camera or tracking unavailable. Check permission or continue without it.')}
   }finally{
     if(request===requestRef.current){pendingRef.current=false;setRequesting(false)}
   }
 };
 const start=(example=false)=>{
   if(example){
     stop();Q(true);G('Study Garden');H(true);F('Working');
   }
   setSample(example);
   E([{time:stamp(),text:'Session started',at:Date.now(),kind:'event'}]);
   R(false);CN(false);D(example?'centered':'unavailable');LD(null);
   LDemo(example?'centered':null);DD(example);
   lastObservationRef.current=null;AC(true);go('companion');
 };
 const beginBreak=()=>{
   if(rest)return;
   CN(!!streamRef.current||demoDirection);
   R(true);stop();DD(false);event('Break · observations paused');
 };
 // Opening the choice is reversible. Keep the timeline on break until the user confirms.
 const endBreak=(returnTo:'companion'|'garden')=>{
   if(!rest)return;
   RR(returnTo);go('resume-camera');
 };
 const resume=(withCamera:boolean)=>{
   if(!rest || (withCamera && !sample && (!camera || !calibrated || !streamRef.current)))return;
   if(!withCamera)stop();
   DD(sample&&withCamera);
   if(sample&&withCamera){D('centered');LDemo('centered')}
   if(withCamera&&!sample&&quality==='fresh'&&direction!=='unavailable')LD(direction);
   CN(!withCamera);R(false);event('Working');go(resumeReturn);
 };
 const duringResume=screen==='camera'&&cameraReturn==='resume-camera';
 const observation:Observation=rest?'break':demoDirection?`demo-${direction}` as Observation:!camera?'camera-off':!calibrated||quality==='unavailable'||direction==='unavailable'?'unavailable':quality==='held'?'held':direction;
 useEffect(()=>{if(!active){lastObservationRef.current=null;return}if(lastObservationRef.current===observation)return;lastObservationRef.current=observation;E(v=>[...v,{time:stamp(),text:observation,at:Date.now(),kind:'observation',state:observation}])},[active,observation]);
 const friendDisplay=friend==='Working'||friend==='Taking a break'?friend:'Status unavailable';
 const state=rest?'Observations paused':demoDirection?`Simulated: ${direction}`:!camera?'Camera off':engineStatus==='loading'?'Loading tracker':engineStatus==='calibrating'?'Calibrating':!calibrated?'Calibration needed':direction==='unavailable'?'Tracking unavailable':`Head offset: ${direction}`;
 const flowerStatus=demoDirection?'Simulated flower':!lastDirection&&!lastDemo?'No observation yet':(observation==='left'||observation==='right'||observation==='centered'||observation==='held')?'Live observation':'Last observation · frozen';
 const controls:ControlsState = {language,open:controlsOpen,social,sharing,rest,sample,state,flowerStatus,motion};
 useEffect(()=>{
   if(screen==='companion')window.desktop?.publishControls(controls)
 },[screen,language,controlsOpen,social,sharing,rest,sample,state,flowerStatus,motion]);
 function panelCommand(command:PanelCommand){
   if(screen!=='companion')return;
   if(command==='share'||command==='unshare'){if(social)H(command==='share')}
   else if(command==='hide'){setControlsOpen(false);toggleRef.current?.focus()}
   else if(command==='settings'||command==='end')go(command);
 }
 useEffect(()=>window.desktop?.onControlCommand(command=>panelCommand(command as PanelCommand)));
 const cameraLine=<span className="camera-line">
   {sample&&<span className="sample-tag">Sample</span>}
   {rest?'Camera off · Observations paused':demoDirection?(sample?'Simulated camera on':state):camera?<>{'Camera on'} · {state}</>:'Camera off · Tracking paused'}
 </span>;
 const cameraNotice=cameraOffNotice&&!camera&&!demoDirection?<div className="camera-notice" role="status">
   <span>Camera observations paused</span><button onClick={()=>CN(false)}>Dismiss</button>
 </div>:null;
 const nav=<header tabIndex={0} aria-label="Window controls; use arrow keys to move the window" title="Drag the three bars to move the window" onKeyDown={e=>{if(e.target!==e.currentTarget)return;const movement:Record<string,[number,number]>={ArrowLeft:[-16,0],ArrowRight:[16,0],ArrowUp:[0,-16],ArrowDown:[0,16]};if(movement[e.key]){e.preventDefault();window.desktop?.moveBy(...movement[e.key])}}}><span className="drag-hint" aria-hidden="true" onPointerDown={e=>{dragRef.current={x:e.screenX,y:e.screenY};e.currentTarget.setPointerCapture(e.pointerId)}} onPointerMove={e=>{if(!dragRef.current)return;const dx=Math.max(-256,Math.min(256,Math.round(e.screenX-dragRef.current.x))),dy=Math.max(-256,Math.min(256,Math.round(e.screenY-dragRef.current.y)));dragRef.current={x:e.screenX,y:e.screenY};if(dx||dy)window.desktop?.moveBy(dx,dy)}} onPointerUp={()=>{dragRef.current=null}} onPointerCancel={()=>{dragRef.current=null}}><span></span><span></span><span></span></span><span className="brand"><span className="brandmark" aria-hidden="true"><svg viewBox="0 0 9 9" shapeRendering="crispEdges"><path fill="#ffd477" d="M3 0h3v3h3v3H6v3H3V6H0V3h3z"/><path fill="#d87073" d="M3 3h3v3H3z"/></svg></span> Rhythm<span>Garden</span></span><span className="header-spacer" aria-hidden="true"></span><span className="demo">{sample?'Sample session':''}</span><span className="language-switch"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c-3 3-4 6-4 9s1 6 4 9M12 3c3 3 4 6 4 9s-1 6-4 9M5.5 7.5h13M5.5 16.5h13"/></svg><select className="language" aria-label="Language" value={language} onChange={e=>SL(e.target.value as Language)}><option value="en">English</option><option value="ja">日本語</option><option value="zh">中文</option></select></span>{window.desktop&&<div className="window-tools"><button className="window-action" aria-label={pinned?'Unpin window':'Keep window on top'} aria-pressed={pinned} title={pinned?'Unpin window':'Keep window on top'} onClick={()=>void window.desktop?.setPinned(!pinned).then(SP)}><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 2h6v2h2v2h-2v4H9v4H7v-4H5V6H3V4h2z" fill="currentColor"/></svg></button><button className="window-action" aria-label="Minimize window" title="Minimize window" onClick={()=>window.desktop?.minimize()}><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 11h10v2H3z" fill="currentColor"/></svg></button><button className="window-action" aria-label="Close window" title="Close window" onClick={()=>{stop();window.desktop?.close()}}><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 2h2v2h2v2h2V4h2V2h2v3h-2v2H9v2h2v2h2v3h-2v-2H9v-2H7v2H5v2H3v-3h2V9h2V7H5V5H3z" fill="currentColor"/></svg></button></div>}</header>;
 const content=<div className={`app ${screen==='companion'?'compact':screen==='garden'?'garden-view':''} ${motion?'':'motion-paused'}`}>{nav}{starting&&<div className="startup-screen" role="status" aria-label="Starting RhythmGarden"><div className="startup-cloud" aria-hidden="true"/><div className="sun" aria-hidden="true"/><span className="ground" aria-hidden="true"/><div className="startup-card"><span className="startup-flower" aria-hidden="true"><svg viewBox="0 0 9 9" shapeRendering="crispEdges"><path fill="#d87073" d="M3 0h3v3h3v3H6v3H3V6H0V3h3z"/><path fill="#ffd477" d="M3 3h3v3H3z"/></svg></span><span>RhythmGarden</span><div className="startup-track" aria-hidden="true"><div className="startup-progress"/></div><span className="startup-caption">Starting…</span></div></div>}<main key={screen}>
 {screen==='welcome'&&<><div className="welcome"><div><h1>Make room<br/>for your rhythm.</h1><p className="lead">A quiet companion for work, rest, and everything between.</p><div className="actions"><button className="primary" onClick={()=>go('create')}>Create a garden <span>→</span></button><button onClick={()=>go('join')}>Join a garden <span>→</span></button><button className="text" onClick={()=>{Q(false);go('setup')}}>Continue alone →</button><button className="text" onClick={()=>go('history')}>Private history →</button>
 <button className="sample-start" onClick={()=>start(true)}>Try a sample session<small>Simulated camera and friends</small></button></div></div><div className="heroart"><div className="sun"/><Flower/><Pet/><span className="ground"/></div></div><div className="privacyline"><span>✿ &nbsp; Flower & history: only you</span><span>● &nbsp; Pet status: shared only if you choose</span></div></>}
 {screen==='create'&&<Panel title="Create a garden" sub="A little place to share your rhythm." back={()=>go('welcome')}><label>Garden name<input value={garden} maxLength={40} onChange={e=>G(e.target.value)}/></label><button className="primary wide" disabled={!garden.trim()} onClick={()=>{Q(true);setJoined(false);go('invite')}}>Create garden →</button></Panel>}
 {screen==='join'&&<Panel title="Join a garden" sub="Enter a demo invitation." back={()=>go('welcome')}><label>Invitation<input value={link} onChange={e=>L(e.target.value)} placeholder="Try garden-demo or expired"/></label><button className="primary wide" onClick={()=>{if(link.trim()==='garden-demo'){G('Study Garden');go('review')}else go('expired')}}>Review invitation →</button><p className="hint">Demo invitation: garden-demo</p></Panel>}
 {screen==='review'&&<Panel title="You're invited" sub="A sample invitation from Alex." back={()=>go('join')}><div className="member"><Pet small/><div><b>Study Garden</b><small>Alex · sample member</small></div></div><p className="hint">Camera and sharing stay off until you choose otherwise.</p><button className="primary wide" onClick={()=>{Q(true);setJoined(true);H(false);go('members')}}>Join this garden →</button><button className="wide" onClick={()=>go('join')}>Not now</button></Panel>}
 {screen==='expired'&&<Panel title="Invitation unavailable" sub="This link may have expired or is incomplete." back={()=>go('join')}><div className="illustration"><Pet rest/></div><button className="primary wide" onClick={()=>go('join')}>Try another link</button><button className="wide" onClick={()=>{Q(false);go('setup')}}>Continue alone</button></Panel>}
 {screen==='invite'&&<Panel title="Invite friends" sub={<span data-no-translate>{garden}</span>} back={()=>go('create')}><div className="invite"><span>garden-demo</span><button onClick={async()=>{try{await navigator.clipboard.writeText('garden-demo');CP(true)}catch{CP(false)}}}>{copy?'Copied':'Copy'}</button></div><p className="hint">Sample invitation · no real invitations are sent</p><button className="primary wide" onClick={()=>go('members')}>See members →</button><button className="wide" onClick={()=>go('setup')}>Continue to session</button></Panel>}
 {screen==='members'&&<Panel title="Garden members" sub={<span data-no-translate>{garden}</span>} back={()=>go('welcome')}><div className="member"><Pet small/><div><b>You</b><small>Flower and history stay private</small></div><span>{joined?'Member':'Owner'}</span></div><div className="member"><Pet small/><div><b>Alex</b><small>{joined?'Invited you':'Sample member'}</small></div><span>{friendDisplay}</span></div><button className="primary wide" onClick={()=>go('setup')}>Set up session →</button></Panel>}
 {screen==='setup'&&<Panel title="Your next session" sub="Start fresh, at your own pace." back={()=>{stop();H(false);go(setupReturn||(social?'members':'welcome'))}}><div className="setup-art"><Flower/><Pet/></div><div className="summary"><span>✿ &nbsp; New private flower</span><span>● &nbsp; {social?'Demo garden':'Just you'}</span><span>◉ &nbsp; {camera?'Camera on':'Camera off'}</span></div>{social&&<div className="setting"><div><b>Share pet status</b><small>Only work or break status. Sharing is simulated.</small></div>
 <button role="switch" aria-label="Share pet status" aria-checked={sharing} onClick={()=>H(!sharing)}>{sharing?'On':'Off'}</button></div>}
 <button className="primary wide" onClick={()=>start()}>Start session →</button><button className="wide" onClick={()=>go('camera')}>Camera & calibration</button><button className="text wide" onClick={()=>go('history')}>Private history →</button></Panel>}
 {screen==='camera'&&<Panel className="camera-panel" title={duringResume?'Set your posture reference':'Camera & calibration'}
   sub={sample?'This sample uses a simulated camera.':duringResume?'Sit comfortably and set a new reference before resuming.':'Optional, and separate from sharing.'}
   back={()=>{if(duringResume){stop();CN(true)}go(cameraReturn)}}
   backLabel={duringResume?'Back to camera choice':undefined}>
   {sample?<><div className="illustration"><Pet/></div>
     <button className="primary wide" onClick={()=>resume(true)}>Use this posture &amp; resume</button>
     <button className="wide" onClick={()=>resume(false)}>Resume with camera off</button></>
   :<div className="camera-layout">
     <div className="camera-visual">
       <div className={`camera-box ${camera?'has-preview':''}`}>
         {camera?<video ref={previewRef} autoPlay muted playsInline aria-label="Mirrored camera preview"/>
         :<><span>◉</span><b>{requesting?'Waiting for permission…':'Camera off'}</b>
           <small>{rest&&!duringResume?'Camera stays off during a break.':'You can continue without a camera.'}</small></>}
       </div>
       <p className="hint">Position the camera so your face and both shoulders are visible. Sit comfortably and hold still while setting your reference.</p>
     </div>
     <div className="camera-controls">
       {camera&&calibrated&&engineStatus==='tracking'&&<p className="calibration-success" role="status">
         <span aria-hidden="true">✓</span> {active?'Calibration complete. Tracking is ready.':'Calibration complete. Ready to start your session.'}
       </p>}
       {cameraError&&<p role="alert" className="error">{cameraError}</p>}
       <button className="wide" disabled={(rest&&!duringResume)||requesting} onClick={camera?stop:enable}>{camera?'Turn camera off':'Enable camera'}</button>
       {camera&&<button className="wide" disabled={engineStatus==='loading'||engineStatus==='calibrating'} onClick={()=>{CE('');K(false);engineRef.current?.calibrate()}}>
         {engineStatus==='loading'?'Loading tracker…':engineStatus==='calibrating'?'Calibrating…':calibrated?'Recalibrate':'Set comfortable reference'}
       </button>}
       <p className="hint">Mirrored preview. Frames stay local. Head position only; turns may be misread.</p>
       {duringResume?<><button className="primary wide" disabled={!camera||!calibrated} onClick={()=>resume(true)}>Use this posture &amp; resume</button>
           <button className="wide" onClick={()=>resume(false)}>Resume with camera off</button></>
         :<button className="primary wide" onClick={()=>go(cameraReturn)}>Done</button>}
     </div>
   </div>}
 </Panel>}
 {screen==='resume-camera'&&<Panel className="resume-panel" title="Resume work?"
   sub="Your camera is off. You can keep it off and get back to work."
   backLabel={resumeReturn==='garden'?'Back to garden':'Back to companion'} back={()=>go(resumeReturn)}>
   <section className="info-card tinted">
     <h2>Restarting observations?</h2>
     <p>If you moved during your break, set a new reference so your flower follows your current position.</p>
     <p>{sample?'This sample uses a simulated camera.':'Recalibrating turns on the camera for a private preview.'}</p>
   </section>
   <button className="primary wide" onClick={()=>resume(false)}>Resume with camera off</button>
   <button className="wide" onClick={()=>{go('camera');if(!sample)return enable()}}>Recalibrate &amp; resume</button>
 </Panel>}
 {screen==='companion'&&<div className="companion-layout">
   <section className="companion-stage" role="region" tabIndex={0} aria-label="Companion garden. Enter opens controls. Arrow keys move the window."
     onKeyDown={e=>{
       if(e.key==='Escape'&&controlsOpen){e.preventDefault();panelCommand('hide');return}
       if(e.target!==e.currentTarget)return;
       if(e.key==='Enter'||e.key===' '){e.preventDefault();setControlsOpen(true);window.desktop?.showControls(true);return}
       const movement:Record<string,[number,number]>={ArrowLeft:[-16,0],ArrowRight:[16,0],ArrowUp:[0,-16],ArrowDown:[0,16]};
       if(movement[e.key]){e.preventDefault();window.desktop?.moveBy(...movement[e.key])}
     }}>
     <div className="companion-state" role="status">
       <h1>{rest?'On break':'Working'}</h1>
       {cameraLine}
     </div>
     <div className="companion-scene"
       onPointerDown={e=>{dragRef.current={x:e.screenX,y:e.screenY};e.currentTarget.setPointerCapture(e.pointerId)}}
       onPointerMove={e=>{
         if(!dragRef.current)return;
         const dx=Math.max(-256,Math.min(256,Math.round(e.screenX-dragRef.current.x))),dy=Math.max(-256,Math.min(256,Math.round(e.screenY-dragRef.current.y)));
         dragRef.current={x:e.screenX,y:e.screenY};if(dx||dy)window.desktop?.moveBy(dx,dy)
       }}
       onPointerUp={()=>{dragRef.current=null}} onPointerCancel={()=>{dragRef.current=null}}>
       <div className="sun"/><Flower direction={lastDemo??lastDirection??'unavailable'}/><Pet rest={rest}/><span className="ground"/>
     </div>
     <div className="sharing-line" aria-live="polite"><span>Pet sharing</span><span>{sharing?'Visible to friends':'Hidden from friends'}</span></div>
     {cameraNotice}
     <button className="primary session-action" onClick={()=>rest?endBreak('companion'):beginBreak()}>{rest?'Resume work':'Take a break'}</button>
     <div className="companion-links">
       <button ref={toggleRef} aria-expanded={controlsOpen} onClick={e=>{
         setControlsOpen(!controlsOpen);
         if(!controlsOpen&&e.detail===0)window.desktop?.showControls(true);
       }}>{controlsOpen?'Hide controls':'Session controls'}</button>
       <button className="garden-link" onClick={()=>go('garden')}>{social?'Garden & friends':'Your garden'}</button>
     </div>
   </section>
   {!window.desktop&&controlsOpen&&<SessionControls state={controls} send={panelCommand}/>}
 </div>}
 {screen==='garden'&&<><div className="pagehead"><div><p className="eyebrow">YOUR SPACE</p><h1>{social?<span data-no-translate>{garden}</span>:'Your garden'}</h1></div><button onClick={()=>go('companion')}>Back to companion</button></div>{cameraNotice}<div className="garden-grid"><section className="garden-scene"><div className="sun"/><div className="garden-art"><Flower direction={lastDemo??lastDirection??'unavailable'}/><Pet rest={rest}/>{social&&<Pet rest={friend==='Taking a break'} unavailable={friendDisplay==='Status unavailable'} small/>}</div><span className="ground"/><div className="scene-label">Your flower <span>{flowerStatus} · <span>Private</span></span></div></section><section className="side"><div className="sidecard"><p className="eyebrow">YOUR STATUS</p><h3>{rest?'On break':'Working'}</h3><p>{sharing?'Visible to friends':'Hidden from friends'}</p>{cameraLine}<button onClick={()=>{if(rest)endBreak('garden');else beginBreak()}}>{rest?'Resume work':'Take a break'}</button></div>{social&&<div className="sidecard"><p className="eyebrow">Friends’ status</p><div className="friend"><Pet small rest={friend==='Taking a break'} unavailable={friendDisplay==='Status unavailable'}/><div><b>Alex</b><small>{friendDisplay}</small></div></div><small>Sample member</small>{facilitator&&<label className="demo-label">Simulate friend state<select value={friend} onChange={e=>F(e.target.value)}><option value="Working">Working</option><option value="Taking a break">Taking a break</option><option value="Hidden">Hidden</option><option value="Stale">Stale</option><option value="Disconnected">Disconnected</option></select></label>}</div>}<div className="sidecard"><p className="eyebrow">PRIVATE FLOWER</p><p>{state}</p><div className="links"><button onClick={()=>go('history')}>Timeline →</button><button onClick={()=>go('settings')}>Settings →</button></div></div></section></div></>}
 {screen==='settings'&&<Panel className="settings-panel" title="Your controls" sub="Choose what works for you." back={()=>go('companion')}>
   {sample?<p className="hint">This sample uses a simulated camera.</p>:<div className="setting">
     <div><b>Camera observations</b><small>{rest?'Camera stays off during a break.':camera?'On · experimental':'Off'}</small></div>
     <button role="switch" aria-label="Camera observations" aria-checked={camera} disabled={rest} onClick={()=>camera?stop():go('camera')}>{camera?'On':'Off'}</button>
   </div>}
   <div className="setting">
     <div><b>Share pet status</b><small>{!social?'You are working alone. Your pet status stays private.':sharing?'On · simulated sharing':'Hidden from friends'}</small></div>
     <button role="switch" aria-label="Share pet status" aria-checked={sharing} disabled={!social} onClick={()=>H(!sharing)}>{sharing?'On':'Off'}</button>
   </div>
   <div className="setting"><div><b>Animation</b><small>Respect device motion settings</small></div>
     <button role="switch" aria-label="Animation" aria-checked={motion} onClick={()=>M(!motion)}>{motion?'On':'Off'}</button>
   </div>
   {!sample&&<button className="wide" disabled={rest} onClick={()=>go('camera')}>Camera & recalibration →</button>}
   <details><summary>Sample settings</summary>
     <label className="facilitator-toggle"><input type="checkbox" checked={facilitator} onChange={e=>Fac(e.target.checked)}/> Show sample controls</label>
     {facilitator&&<>
       <p className="hint">Simulated sensing turns off the camera; paused during a break.</p>
       <label>Flower direction<select value={demoDirection?direction:'off'} disabled={rest} onChange={e=>{
         stop();CN(false);
         if(e.target.value==='off'){DD(false);LDemo(null);return}
         const v=e.target.value as Direction;D(v);if(v!=='unavailable')LDemo(v);DD(true)
       }}>
         <option value="off">Off</option><option value="centered">Centered</option><option value="left">Left</option>
         <option value="right">Right</option><option value="unavailable">Tracking unavailable</option>
       </select></label>
     </>}
   </details>
   <button className="wide" onClick={()=>go('history')}>Private history →</button>
   <button className="text danger" onClick={()=>go('delete')}>Delete history</button>
 </Panel>}
 {screen==='history'&&<Panel title="Your timeline" sub="Only you · stored on this device" back={()=>go(historyReturn)}><div className="timeline">{entries.length===0&&archives.length===0?<div className="empty"><Flower direction="unavailable"/><p>No sessions yet.</p></div>:<>{active&&entries.length>0&&<HistoryCard entries={entries} current locale={language}/>} {archives.map((a,i)=><HistoryCard key={i} entries={a} locale={language}/>)}</>}</div>{!active&&<button className="primary wide" onClick={()=>go('setup')}>Start new session</button>}<button className="text danger" onClick={()=>go('delete')}>Delete history</button></Panel>}
 {screen==='end'&&<Panel title="End this session?" sub="This saves your flower privately. A new session starts a new flower." back={()=>go('companion')}><div className="illustration"><Flower direction={lastDemo??lastDirection??'unavailable'}/></div><button className="primary wide" onClick={()=>{A(v=>[[...entries,{time:stamp(),text:'Session ended',at:Date.now(),kind:'event'}],...v]);E([]);AC(false);stop();R(false);H(false);CN(false);DD(false);LDemo(null);Fac(false);
 if(sample){Q(false);setSample(false)}
 HR('welcome');go('history')}}>End & archive</button><button className="wide" onClick={()=>go('companion')}>Keep session open</button></Panel>}
 {screen==='delete'&&<Panel title="Delete private history?" sub="This removes archived sessions and the current timeline from this device." back={()=>go(deleteReturn)}><div className="illustration"><Flower/></div><button className="destructive wide" onClick={()=>{A([]);lastObservationRef.current=active?observation:null;const at=Date.now();E(active?[{time:stamp(),text:observation,at,kind:'observation',state:observation}]:[]);go('history')}}>Delete history</button><button className="wide" onClick={()=>go(deleteReturn)}>Cancel</button></Panel>}
 </main></div>;
 return localize(content,language,[Panel,Pet,Flower]);
}
function Panel({title,sub,back,children,className='',locale='en',backLabel}:{title:string;sub:React.ReactNode;back:()=>void;children:React.ReactNode;className?:string;locale?:Language;backLabel?:string}){return <div className={`panel ${className}`}><button className="back" onClick={back}>{backLabel|| (locale==='ja'?'← 戻る':locale==='zh'?'← 返回':'← Back')}</button><h1>{title}</h1><p className="lead">{sub}</p><div className="panel-content">{children}</div></div>}
if(new URLSearchParams(location.search).has('companionControls')){document.documentElement.classList.add('controls-document')}
createRoot(document.getElementById('root')!).render(new URLSearchParams(location.search).has('companionControls')?<ControlsWindow/>:<App/>);
