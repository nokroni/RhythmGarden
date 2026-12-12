// Calculate two nonoverlapping windows inside one display work area.
function nearbyPlacement(b, area) {
  const gap=6, w=Math.min(286,area.width), h=Math.min(480,area.height);
  const candidates=[{x:b.x+b.width+gap,y:b.y},{x:b.x-w-gap,y:b.y},{x:b.x,y:b.y+b.height+gap},{x:b.x,y:b.y-h-gap}];
  for(const c of candidates){
    const x=Math.max(area.x,Math.min(c.x,area.x+area.width-w));
    const y=Math.max(area.y,Math.min(c.y,area.y+area.height-h));
    if(!(x<b.x+b.width&&x+w>b.x&&y<b.y+b.height&&y+h>b.y))return {garden:b,controls:{x,y,width:w,height:h},adjusted:false};
  }
  // Reserve a strip when a user-expanded garden leaves no space for controls.
  // Tiny work areas use a smaller scrollable control window; never cover the garden.
  if(area.width < 3 && area.height < 3) throw new Error('Display work area is too small for two windows');
  if(area.width>=area.height && area.width>=3){
    const g=Math.min(gap,Math.max(0,area.width-2));
    const cw=Math.min(286,Math.max(1,Math.floor((area.width-g)/2)));
    const gw=area.width-g-cw;
    const left=b.x+b.width/2 < area.x+area.width/2;
    const size=Math.max(1,Math.min(b.width,b.height,gw,area.height));
    const garden={x:left?area.x:area.x+area.width-size,y:Math.max(area.y,Math.min(b.y,area.y+area.height-size)),width:size,height:size};
    const controls={x:left?garden.x+size+g:garden.x-g-cw,y:Math.max(area.y,Math.min(garden.y,area.y+area.height-h)),width:cw,height:h};
    return {garden,controls,adjusted:true};
  }
  const g=Math.min(gap,Math.max(0,area.height-2));
  const ch=Math.min(480,Math.max(1,Math.floor((area.height-g)/2)));
  const gh=area.height-g-ch;
  const top=b.y+b.height/2 < area.y+area.height/2;
  const size=Math.max(1,Math.min(b.width,b.height,area.width,gh));
  const garden={x:Math.max(area.x,Math.min(b.x,area.x+area.width-size)),y:top?area.y:area.y+area.height-size,width:size,height:size};
  const controls={x:Math.max(area.x,Math.min(garden.x,area.x+area.width-w)),y:top?garden.y+size+g:garden.y-g-ch,width:w,height:ch};
  return {garden,controls,adjusted:true};
}
module.exports={nearbyPlacement};
