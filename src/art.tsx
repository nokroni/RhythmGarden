import React from 'react';
import type {Language} from './i18n';

type Direction = 'centered' | 'left' | 'right' | 'unavailable';
const colors: Record<string, string> = { K:'#3f5143', P:'#d99365', L:'#f3bc8b', D:'#ae694b', E:'#37493c', B:'#efaa9c', W:'#fff8de', G:'#567c51', H:'#86aa6b', F:'#ec8e89', R:'#c45f67', Y:'#f6d271', T:'#b97253', S:'#985a46' };
const pet = [
  '..KK............KK..', '.KPPK..........KPPK.', '.KPLPKKKKKKKKKKPLPK.', '.KPPLPPPPPPPPPPLPPK.', '.KPPPPPPPPPPPPPPPPK.', 'KPPPPPPPPPPPPPPPPPPK', 'KPPPLPPPPPPPPPP LPPPK'.replace(' ',''),
  'KPPPEPPPPPPPPPPEPPPK', 'KPPPPPPPPPPPPPPPPPPK', 'KPPBPPPEEEPPPPBPPPPK', 'KPPPPPPP EPPPPPPPPPPK'.replace(' ',''), 'KPPPPPPPPPPPPPPPPPPK', '.KPPPPPPPPPPPPPPPPK.', '..KKPPPPPPPPPPPPKK..', '....KKKKKKKKKKKK....'
];
const restingPet = pet.map((row, i) => i === 7 ? 'KPPKKKPPPPPPPKKKPPPK' : row);
const blankPet = pet.map((row, i) => i === 7 ? 'KPPPPPPPPPPPPPPPPPPK' : row);
function Pixels({rows}:{rows:string[]}) {return <>{rows.flatMap((row,y)=>[...row].map((ch,x)=>colors[ch]?<rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={colors[ch]}/>:null))}</>}
export function Pet({rest=false, small=false, unavailable=false,locale='en'}:{rest?:boolean;small?:boolean;unavailable?:boolean;locale?:Language}) {
 const label=unavailable?(locale==='ja'?'状態を表示できないペット':locale==='zh'?'状态不可用的宠物':'Pet status unavailable'):rest?(locale==='ja'?'休憩中のペット':locale==='zh'?'休息中的宠物':'Resting pet'):(locale==='ja'?'作業中のペット':locale==='zh'?'工作中的宠物':'Working pet');
 return <svg className={`pet ${small?'small':''} ${rest?'resting':''} ${unavailable?'unavailable':''}`} viewBox="0 0 20 15" shapeRendering="crispEdges" role="img" aria-label={label}><Pixels rows={unavailable?blankPet:rest?restingPet:pet}/></svg>;
}
export function Flower({direction='centered',locale='en'}:{direction?:Direction;locale?:Language}) {
 const shift=direction==='left'?-3:direction==='right'?3:0;
 const labels={en:{centered:'centered',left:'left',right:'right',unavailable:'unavailable'},ja:{centered:'中央',left:'左',right:'右',unavailable:'利用不可'},zh:{centered:'居中',left:'左',right:'右',unavailable:'不可用'}};
 return <svg className="flower" viewBox="0 0 20 23" shapeRendering="crispEdges" role="img" aria-label={`${locale==='ja'?'非公開の花':locale==='zh'?'私密花朵':'Private flower'}: ${labels[locale][direction]}`}>
  <g className="pixel-stem"><rect x={9+shift} y="10" width="2" height="3" fill={colors.G}/><rect x={9+Math.sign(shift)} y="13" width="2" height="2" fill={colors.G}/><rect x={Math.min(9+shift,9+Math.sign(shift))} y="12" width={2+Math.abs(shift-Math.sign(shift))} height="1" fill={colors.G}/><rect x="9" y="15" width="2" height="3" fill={colors.G}/><rect x="6" y="13" width="3" height="2" fill={colors.H}/><rect x="4" y="12" width="2" height="2" fill={colors.G}/><rect x="11" y="15" width="3" height="2" fill={colors.H}/><rect x="14" y="14" width="2" height="2" fill={colors.G}/></g>
  <g transform={`translate(${shift} 0)`}><rect x="9" y="2" width="2" height="2" fill={colors.R}/><rect x="8" y="4" width="4" height="2" fill={colors.F}/><rect x="5" y="5" width="3" height="3" fill={colors.F}/><rect x="12" y="5" width="3" height="3" fill={colors.F}/><rect x="8" y="8" width="4" height="3" fill={colors.F}/><rect x="8" y="5" width="4" height="3" fill={colors.Y}/><rect x="9" y="9" width="2" height="2" fill={colors.R}/></g>
  <rect x="5" y="17" width="10" height="2" fill={colors.S}/><rect x="6" y="19" width="8" height="3" fill={colors.T}/><rect x="7" y="22" width="6" height="1" fill={colors.S}/>
 </svg>;
}
