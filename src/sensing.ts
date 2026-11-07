export type Direction = 'left' | 'centered' | 'right' | 'unavailable';
export type Quality = 'fresh' | 'held' | 'unavailable';
type Message = {type:string; state?:Direction; quality?:Quality; success?:boolean; message?:string};
type Callbacks = {
  status: (status:'loading'|'ready'|'calibrating'|'tracking'|'error', message?:string) => void;
  result: (state:Direction, quality:Quality) => void;
};

/** Experimental local inference. No bitmap is retained by this host after transfer. */
export class SensingController {
  private worker: Worker;
  private video = document.createElement('video');
  private running = true;
  private ready = false;
  private busy = false;
  private timer: number | undefined;
  private calibrating = false;
  private calibrationStarted = false;
  private samples = 0;
  private finishPending = false;
  private calibrated = false;
  private lastTimestamp = 0;
  private callbacks: Callbacks;
  constructor(stream:MediaStream, callbacks:Callbacks) {
    this.callbacks=callbacks;
    const base=new URL('sensing/', document.baseURI);
    this.worker=new Worker(new URL('worker.bundle.js',base));
    this.video.muted=true; this.video.playsInline=true; this.video.srcObject=stream;
    this.worker.onmessage=(event:MessageEvent<Message>)=>this.onMessage(event.data);
    this.worker.onerror=()=>this.fail('The sensing worker could not start.');
    const wasm=new URL('mediapipe-wasm/',base).href;
    const model=new URL('pose_landmarker_full.task',base).href;
    this.callbacks.status('loading');
    this.worker.postMessage({type:'init',kind:'mediapipe-full',wasmPath:wasm,modelPath:model,options:{mirror:true}});
    void this.video.play().catch(()=>this.fail('Camera preview could not start.'));
  }
  calibrate() {
    if (!this.running || !this.ready || this.calibrating) return false;
    this.calibrated=false; this.calibrating=true; this.calibrationStarted=false; this.samples=0; this.finishPending=false;
    this.callbacks.result('unavailable','unavailable'); this.callbacks.status('calibrating');
    window.clearTimeout(this.timer);this.timer=undefined;
    if(!this.busy)this.worker.postMessage({type:'calibrate'});
    return true;
  }
  private onMessage(data:Message) {
    if (!this.running) { if(data.type==='result') this.worker.postMessage({type:'stop'}); return; }
    if(data.type==='ready') { this.ready=true; this.callbacks.status('ready'); this.schedule(); }
    else if(data.type==='result') {
      this.busy=false;
      if(this.calibrating && !this.calibrationStarted) {this.worker.postMessage({type:'calibrate'});return;}
      if(this.calibrating) {
        this.samples++;
        if(this.samples>=7 && !this.finishPending) {this.finishPending=true;this.worker.postMessage({type:'finish-calibration'});return;}
      } else if(this.calibrated && data.state) this.callbacks.result(data.state,data.quality??'unavailable');
      this.schedule();
    } else if(data.type==='calibration-started') {this.calibrationStarted=true;this.schedule();}
    else if(data.type==='calibration-finished') {
      this.calibrating=false;this.finishPending=false;this.calibrated=!!data.success;
      this.callbacks.status(data.success?'tracking':'ready',data.success?undefined:'Could not calibrate. Make sure your face and both shoulders are in view, then try again.');
      if(!data.success)this.callbacks.result('unavailable','unavailable');
      this.schedule();
    } else if(data.type==='error') this.fail(data.message||'Tracking is unavailable.');
  }
  private schedule() {
    if(!this.running || !this.ready || this.busy || this.finishPending || this.timer!==undefined) return;
    this.timer=window.setTimeout(()=>{this.timer=undefined;void this.capture();},100);
  }
  private async capture() {
    if(!this.running || this.busy) return;
    if(this.video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {this.schedule();return;}
    this.busy=true;
    try {
      const bitmap=await createImageBitmap(this.video);
      if(!this.running){bitmap.close();return;}
      const timestamp=Math.max(performance.now(),this.lastTimestamp+1);this.lastTimestamp=timestamp;
      this.worker.postMessage({type:'frame',bitmap,timestamp},[bitmap]);
    } catch {this.busy=false;this.fail('Unable to read a camera frame.');}
  }
  private fail(message:string) {if(!this.running)return;this.callbacks.status('error',message);this.callbacks.result('unavailable','unavailable');this.close();}
  close() {
    if(!this.running)return;
    this.running=false; window.clearTimeout(this.timer); this.video.pause();this.video.srcObject=null;
    // A frame in flight is allowed to finish and close its bitmap before the worker stops.
    if(!this.busy)this.worker.postMessage({type:'stop'});
    window.setTimeout(()=>this.worker.terminate(),1000);
  }
}
