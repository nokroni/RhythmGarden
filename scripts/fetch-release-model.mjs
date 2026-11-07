import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
const dir=path.resolve('posture-engine/assets'),name='pose_landmarker_full.task';
const manifest=JSON.parse(await readFile(path.join(dir,'manifest.json'),'utf8'))[name];
await mkdir(dir,{recursive:true});
let data,missing=false;
try{data=await readFile(path.join(dir,name));}catch(error){if(error.code!=='ENOENT')throw error;missing=true;const response=await fetch(manifest.source,{signal:AbortSignal.timeout(120000)});if(!response.ok)throw new Error(`Model download failed: ${response.status}`);data=Buffer.from(await response.arrayBuffer());}
if(data.length!==manifest.bytes||createHash('sha256').update(data).digest('hex')!==manifest.sha256)throw new Error('Model hash mismatch; existing asset preserved.');
if(missing)await writeFile(path.join(dir,name),data,{flag:'wx'});
console.log('Release model verified.');
