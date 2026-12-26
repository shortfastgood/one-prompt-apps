import { distance } from './math.js';

export function radarRange(player,enemies) {
  const farthest=enemies.reduce((range,enemy)=>Math.max(range,Math.hypot(enemy.position[0]-player.position[0],enemy.position[2]-player.position[2])),0);
  const needed=Math.max(1000,farthest*1.18),step=needed>4000?1000:500;
  return Math.ceil(needed/step)*step;
}

export function projectContacts(player,enemies,range) {
  const sy=Math.sin(player.yaw),cy=Math.cos(player.yaw);
  return enemies.filter(enemy=>enemy.health>0).map(enemy=>{
    const dx=enemy.position[0]-player.position[0],dz=enemy.position[2]-player.position[2],altitude=enemy.position[1]-player.position[1];
    return {
      id:enemy.id,x:(dx*cy+dz*sy)/range,y:-(dx*sy-dz*cy)/range,
      distance:distance(player.position,enemy.position),horizontal:Math.hypot(dx,dz),altitude,
      symbol:altitude>60?'▲':altitude< -60?'▼':'=',
    };
  }).sort((a,b)=>a.id.localeCompare(b.id));
}

export class Radar {
  constructor(canvas,rangeLabel) {this.canvas=canvas;this.context=canvas.getContext('2d');this.rangeLabel=rangeLabel;this.reset();}
  reset() {this.range=3000;this.contraction=0;this.lastTime=0;this.context.clearRect(0,0,this.canvas.width,this.canvas.height);}

  draw(state) {
    const player=state.player;
    if(!player) {this.reset();return;}
    const enemies=state.enemies.filter(enemy=>enemy.health>0),wanted=radarRange(player,enemies);
    const dt=Math.max(0,state.time-this.lastTime);this.lastTime=state.time;
    if(wanted>this.range) {this.range=wanted;this.contraction=0;}
    else if(wanted<this.range) {this.contraction+=dt;if(this.contraction>=3) {this.range=wanted;this.contraction=0;}}
    else this.contraction=0;
    const canvas=this.canvas,ctx=this.context,width=canvas.clientWidth,height=canvas.clientHeight,dpr=Math.min(devicePixelRatio||1,2);
    if(canvas.width!==Math.round(width*dpr)||canvas.height!==Math.round(height*dpr)) {canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);}
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,width,height);
    const radius=Math.min(82,width*.225,(height-40)/2),cx=radius+5,cy=height*.52;
    ctx.lineWidth=1;ctx.strokeStyle='#bdd9d02c';ctx.fillStyle='#c0d5cb';ctx.font='8px Consolas, monospace';ctx.textAlign='center';
    for(const f of [.33,.66,1]) {ctx.beginPath();ctx.arc(cx,cy,radius*f,0,Math.PI*2);ctx.stroke();}
    ctx.beginPath();ctx.moveTo(cx-radius,cy);ctx.lineTo(cx+radius,cy);ctx.moveTo(cx,cy-radius);ctx.lineTo(cx,cy+radius);ctx.stroke();
    ctx.fillText('FWD',cx,cy-radius-9);ctx.fillText('AFT',cx,cy+radius+13);
    ctx.fillStyle='#83a39e';ctx.fillText(`${(this.range*.33/1000).toFixed(1)}`,cx+7,cy-radius*.33-3);
    ctx.fillText(`${(this.range*.66/1000).toFixed(1)}`,cx+7,cy-radius*.66-3);
    // The sweep is decorative; every contact stays visible on every frame.
    const angle=state.time*.4;
    ctx.strokeStyle='#c6e8a629';ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(cx+Math.sin(angle)*radius,cy-Math.cos(angle)*radius);ctx.stroke();
    ctx.fillStyle='#d5efb8';ctx.beginPath();ctx.moveTo(cx,cy-6);ctx.lineTo(cx-4,cy+4);ctx.lineTo(cx,cy+2);ctx.lineTo(cx+4,cy+4);ctx.closePath();ctx.fill();
    const contacts=projectContacts(player,enemies,this.range),labelX=radius*2+22;
    ctx.textAlign='left';ctx.font='8px Consolas, monospace';ctx.fillStyle='#a7c1b8';ctx.fillText('CONTACT   km / Δm',labelX,17);
    const rowHeight=Math.min(22,(height-35)/Math.max(1,contacts.length));
    for(let i=0;i<contacts.length;i++) {
      const c=contacts[i],x=cx+c.x*radius,y=cy+c.y*radius,rowY=36+i*rowHeight;
      ctx.strokeStyle='#e6ab7c50';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(labelX-13,rowY-3);ctx.lineTo(labelX-4,rowY-3);ctx.stroke();
      ctx.fillStyle='#ffb185';ctx.beginPath();ctx.moveTo(x,y-4);ctx.lineTo(x+4,y);ctx.lineTo(x,y+4);ctx.lineTo(x-4,y);ctx.closePath();ctx.fill();
      ctx.font='10px Consolas, monospace';ctx.fillStyle='#ffd1a8';ctx.fillText(c.id,labelX,rowY);
      ctx.fillStyle='#d7e5dc';
      const alt=Math.round(c.altitude/10)*10;
      ctx.fillText(`${(c.distance/1000).toFixed(1)} ${c.symbol}${alt>=0?'+':''}${alt}`,labelX+29,rowY);
    }
    if(!contacts.length) {ctx.fillStyle='#c6e8a6';ctx.font='10px Consolas, monospace';ctx.fillText(state.pending?'INBOUND CONTACTS':'AIRSPACE CLEAR',labelX,43);}
    this.rangeLabel.textContent=`RANGE ${(this.range/1000).toFixed(1)} km`;
    canvas.setAttribute('aria-label',`Radar, range ${this.range/1000} kilometers. ${contacts.length?contacts.map(c=>`${c.id}: ${Math.round(c.distance)} meters, ${Math.round(c.altitude)} meters relative altitude`).join('. '):'No active enemy contacts.'}`);
  }
}
