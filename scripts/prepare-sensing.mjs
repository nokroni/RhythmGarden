import {cp, mkdir, access, readFile, rm} from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';

// Copy the reviewed experiment's runtime into Vite's local static asset directory.
// The experiment owns model acquisition and pins; this step never downloads files.
const root = process.cwd();
const engine = path.join(root, 'posture-engine');
const out = path.join(root, 'public', 'sensing');
const manifest=JSON.parse(await readFile(path.join(engine,'assets/manifest.json'),'utf8'));
for(const name of ['pose_landmarker_full.task']) {
  const data=await readFile(path.join(engine,'assets',name));
  const hash=createHash('sha256').update(data).digest('hex');
  if(!manifest[name]||manifest[name].sha256!==hash||manifest[name].bytes!==data.length) throw new Error(`Model asset differs from pinned manifest: ${name}`);
}
const items = [
  ['worker.bundle.js', 'worker.bundle.js'],
  ['assets/pose_landmarker_full.task', 'pose_landmarker_full.task'],
  ['node_modules/@mediapipe/tasks-vision/wasm', 'mediapipe-wasm']
];
await mkdir(out, {recursive:true});
// Remove only obsolete runtime assets from earlier builds; research fixtures remain intact.
for (const obsolete of ['pose_landmarker_lite.task', 'movenet-thunder-v4', 'tfjs-wasm']) await rm(path.join(out, obsolete), {recursive:true, force:true});
for (const [source, target] of items) {
  const from = path.join(engine, source), to = path.join(out, target);
  try { await access(from); } catch { throw new Error(`Missing ${source}; see posture-engine/README.md for preparation.`); }
  await mkdir(path.dirname(to), {recursive:true});
  await cp(from, to, {recursive:true});
}
console.log('Local sensing assets prepared.');
