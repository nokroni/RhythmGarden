/** Experimental head-offset interpretation. No camera frames are retained. */
export class PostureInterpreter {
  constructor({minConfidence=0.6,neutralBand=0.10,smoothing=0.3,stableMs=500,lossGraceMs=700,mirror=false,maxYawChange=0.30,shoulderMove=0.12}={}) {
    Object.assign(this,{minConfidence,neutralBand,smoothing,stableMs,lossGraceMs,mirror,maxYawChange,shoulderMove});this.reset();
  }
  reset(){this.reference=null;this.filtered=null;this.state='unavailable';this.candidate=null;this.candidateSince=0;this.lossSince=null}
  calibrate(samples){
    this.reset();const valid=samples.map(s=>this.measure(s)).filter(Boolean);if(valid.length<5)return false;
    const median=key=>{const values=valid.map(x=>x[key]).sort((a,b)=>a-b);return values[Math.floor(values.length/2)]};
    this.reference={offset:median('offset'),yaw:median('yaw'),nose:median('nose'),shoulder:median('shoulder'),width:median('width')};
    this.filtered=this.reference.offset;this.state='centered';return true;
  }
  measure(landmarks){
    if(!landmarks)return null;
    const p=['left_shoulder','right_shoulder','nose','left_eye','right_eye'].map(k=>landmarks[k]);
    if(p.some(v=>!v||!Number.isFinite(v.x)||!Number.isFinite(v.y)||!Number.isFinite(v.score)||v.score<this.minConfidence||v.x<0||v.x>1||v.y<0||v.y>1))return null;
    const width=Math.abs(p[0].x-p[1].x),eyeWidth=Math.abs(p[3].x-p[4].x);if(width<.05||eyeWidth<.015)return null;
    const shoulder=(p[0].x+p[1].x)/2,nose=p[2].x,offset=(nose-shoulder)/width;
    return {offset:this.mirror?-offset:offset,yaw:(nose-(p[3].x+p[4].x)/2)/eyeWidth,nose,shoulder,width};
  }
  update(landmarks,timestamp){
    const m=this.measure(landmarks),r=this.reference;
    const shoulderDelta=m&&r?(m.shoulder-r.shoulder)/r.width:0;
    const noseDelta=m&&r?(m.nose-r.nose)/r.width:0;
    // Reject obvious changes in face orientation or shoulder-only shifts. Other
    // ambiguous motions remain possible; this is not a posture classification.
    const ambiguous=m&&r&&(Math.abs(m.yaw-r.yaw)>this.maxYawChange||(Math.abs(shoulderDelta)>this.shoulderMove&&Math.abs(noseDelta)<Math.abs(shoulderDelta)*.6));
    if(!r){this.state='unavailable';return {state:this.state,calibrated:false,quality:'unavailable'}}
    if(!m||ambiguous){
      if(this.lossSince===null)this.lossSince=timestamp;
      this.candidate=null;
      if(timestamp-this.lossSince>=this.lossGraceMs){this.state='unavailable';this.filtered=null}
      return {state:this.state,calibrated:true,quality:this.state==='unavailable'?'unavailable':'held'};
    }
    this.lossSince=null;
    this.filtered=this.filtered===null?m.offset:this.smoothing*m.offset+(1-this.smoothing)*this.filtered;
    const delta=this.filtered-r.offset,next=delta < -this.neutralBand?'left':delta > this.neutralBand?'right':'centered';
    if(next!==this.candidate){this.candidate=next;this.candidateSince=timestamp}
    if(timestamp-this.candidateSince>=this.stableMs)this.state=next;
    return {state:this.state,calibrated:true,quality:'fresh'};
  }
}
