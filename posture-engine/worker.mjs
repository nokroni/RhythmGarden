// Runs only in a dedicated worker. Host transfers ImageBitmap; each is closed immediately after inference.
// The host must provide locally packaged model and runtime paths and install the listed packages.
import { PostureInterpreter } from './interpreter.mjs';
import { FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision';
let detector, kind, interpreter, samples = [], calibrating = false, busy = false, diagnostics = false;
const mpNames = {nose: 0, left_eye: 2, right_eye: 5, left_shoulder: 11, right_shoulder: 12};
function mpMap(points) { return Object.fromEntries(Object.entries(mpNames).map(([name, i]) => [name, points?.[i] ? {x: points[i].x, y: points[i].y, score: points[i].visibility ?? 0} : null])); }
self.onmessage = async ({data}) => {
  try {
    if (data.type === 'init') {
      kind = data.kind; interpreter = new PostureInterpreter(data.options); diagnostics = data.diagnostics === true;
      if (kind !== 'mediapipe-full') throw new Error('Unknown sensing model');
      const vision = await FilesetResolver.forVisionTasks(data.wasmPath);
      detector = await PoseLandmarker.createFromOptions(vision, {baseOptions: {modelAssetPath: data.modelPath, delegate: 'CPU'}, runningMode: 'VIDEO', numPoses: 1});
      self.postMessage({type: 'ready', kind});
    } else if (data.type === 'calibrate') { samples = []; interpreter.reset(); calibrating = true; self.postMessage({type:'calibration-started'}); }
    else if (data.type === 'finish-calibration') { calibrating = false; self.postMessage({type:'calibration-finished', success: interpreter.calibrate(samples), sampleCount: samples.length}); samples = []; }
    else if (data.type === 'frame') {
      const bitmap = data.bitmap;
      if (busy || !detector) { bitmap.close(); return; }
      busy = true; const start = performance.now();
      try {
        let landmarks;
        landmarks = mpMap(detector.detectForVideo(bitmap, data.timestamp).landmarks[0]);
        if (calibrating) samples.push(landmarks);
        const output = interpreter.update(landmarks, data.timestamp);
        // Diagnostic landmarks are opt-in for controlled offline evaluation only.
        self.postMessage({type:'result', ...output, inferenceMs: performance.now() - start, ...(diagnostics ? {landmarks} : {})});
      } finally { bitmap.close(); busy = false; }
    } else if (data.type === 'stop') { detector?.close?.(); detector?.dispose?.(); detector = null; interpreter?.reset(); samples = []; self.postMessage({type:'stopped'}); }
  } catch (error) { self.postMessage({type:'error', message: String(error)}); }
};
