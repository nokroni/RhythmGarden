import React,{useEffect,useState} from 'react';
import {Flower} from './art';
import {translate, type Language} from './i18n';

export type Observation='camera-off'|'unavailable'|'held'|'break'|'left'|'right'|'centered'|'demo-left'|'demo-right'|'demo-centered'|'demo-unavailable';
export type Entry={time:string;text:string;at?:number;kind?:'observation'|'event';state?:Observation};
export type ObservedDirection='left'|'right'|'centered';
const labels:Record<Language,Record<Observation,string>>={
 en:{'camera-off':'Camera off',unavailable:'Tracking unavailable',held:'Brief tracking gap',break:'Break',left:'Observed left',right:'Observed right',centered:'Observed centered','demo-left':'Demo: left','demo-right':'Demo: right','demo-centered':'Demo: centered','demo-unavailable':'Demo: unavailable'},
 ja:{'camera-off':'カメラオフ',unavailable:'追跡できません',held:'一時的な追跡中断',break:'休憩',left:'観測：左',right:'観測：右',centered:'観測：中央','demo-left':'デモ：左','demo-right':'デモ：右','demo-centered':'デモ：中央','demo-unavailable':'デモ：追跡不可'},
 zh:{'camera-off':'相机已关闭',unavailable:'无法追踪',held:'短暂追踪中断',break:'休息',left:'观测：向左',right:'观测：向右',centered:'观测：居中','demo-left':'模拟：向左','demo-right':'模拟：向右','demo-centered':'模拟：居中','demo-unavailable':'模拟：不可用'}
};
const text={en:{current:'Current session',archived:'Archived session',unknown:'Earlier events may not distinguish missing observations',unknownState:'Earlier observation unknown',none:'No observation',last:'Last observed flower',details:'Details',timeline:'Session timeline'},ja:{current:'現在のセッション',archived:'保存済みセッション',unknown:'以前の記録では観測できなかった時間を区別できない場合があります',unknownState:'以前の観測は不明',none:'観測なし',last:'最後に観測した花',details:'詳細',timeline:'セッションのタイムライン'},zh:{current:'当前会话',archived:'已归档会话',unknown:'旧记录可能无法区分未观测的时段',unknownState:'旧记录的观测状态不明',none:'无观测记录',last:'最后观测到的花',details:'详情',timeline:'会话时间线'}};
export function lastObserved(entries:Entry[]):ObservedDirection|null {
 for(let i=entries.length-1;i>=0;i--){const e=entries[i];if(e.kind==='observation'&&(e.state==='left'||e.state==='right'||e.state==='centered'))return e.state}
 return null;
}
function formatDuration(ms:number,locale:Language){const seconds=Math.max(0,Math.floor(ms/1000));return locale==='en'?(seconds<60?`${seconds}s`:`${Math.floor(seconds/60)}m ${seconds%60}s`):(seconds<60?`${seconds}秒`:`${Math.floor(seconds/60)}分${seconds%60}秒`)}
export function observationDurations(entries:Entry[],endTime:number){
 const segments=entries.filter(e=>e.kind==='observation'&&e.state&&typeof e.at==='number');
 return segments.map((e,i)=>Math.max(0,(segments[i+1]?.at??endTime)-(e.at??endTime)));
}
export function HistoryCard({entries,current=false,locale='en'}:{entries:Entry[];current?:boolean;locale?:Language}){
 const [now,setNow]=useState(Date.now());useEffect(()=>{if(!current)return;const id=window.setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(id)},[current]);
 const segments=entries.filter(e=>e.kind==='observation'&&e.state&&typeof e.at==='number');
 const legacy=entries.filter(e=>!e.kind);
 const end=current?now:[...entries].reverse().find(e=>typeof e.at==='number')?.at;
 const endTime=end??now;
 const durations=observationDurations(entries,endTime);
 const total=durations.reduce((a,b)=>a+b,0);const observed=lastObserved(entries);const t=text[locale];
 const heading=current?t.current:entries[0]?.at?new Intl.DateTimeFormat(locale==='zh'?'zh-CN':locale==='ja'?'ja-JP':'en-US',{year:'numeric',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}).format(entries[0].at):t.archived;
 return <article className="history-card"><div className="history-summary"><div className="history-flower"><Flower direction={observed??'unavailable'} locale={locale}/></div><div className="history-summary-text"><h3>{heading}</h3><p>{observed?t.last:legacy.length?t.unknownState:t.none}</p>{legacy.length>0&&<p>{t.unknown}</p>}</div></div>
 {segments.length>0&&<><div className="history-bar" role="img" aria-label={t.timeline}>{segments.map((e,i)=><span key={i} className={`history-segment segment-${e.state}`} style={{flexGrow:Math.max(total?durations[i]/total:1,0.015)}} title={`${labels[locale][e.state!]} · ${formatDuration(durations[i],locale)}`}/>)}</div><div className="history-legend">{[...new Set(segments.map(e=>e.state!))].map(state=><span key={state}><i aria-hidden="true" className={`history-key segment-${state}`}/>{labels[locale][state]}</span>)}</div></>}
 {(segments.length>0||legacy.length>0)&&<details className="history-details"><summary>{t.details}</summary><ol>{legacy.map((e,i)=><li key={`old-${i}`}><span>{translate(/^Session ended · flower /.test(e.text)?'Session ended':e.text,locale)}</span><span>{e.time}</span></li>)}{segments.map((e,i)=><li key={`segment-${i}`}><span>{labels[locale][e.state!]}</span><span>{formatDuration(durations[i],locale)}</span></li>)}</ol></details>}
 </article>
}
