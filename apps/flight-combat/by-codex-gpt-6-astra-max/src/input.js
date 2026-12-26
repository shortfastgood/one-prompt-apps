import { clamp } from './math.js';

const FLIGHT_KEYS=new Set(['KeyW','KeyS','KeyA','KeyD','KeyQ','KeyE','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight','ControlLeft','ControlRight','Space']);

export class Input {
  constructor(canvas,{active,onPause,onBlur}) {
    this.canvas=canvas;this.active=active;this.onPause=onPause;this.onBlur=onBlur;
    this.mode='keyboard';this.keys=new Set();this.mouse={x:0,y:0,fire:false};this.touch={x:0,y:0,fire:false,up:false,down:false};
    this.stick=document.getElementById('stick');this.knob=document.getElementById('stick-knob');this.stickPointer=null;
    window.addEventListener('keydown',event=>{
      const tag=event.target.tagName;
      if(document.querySelector('dialog[open]')||['SELECT','INPUT','TEXTAREA'].includes(tag)) return;
      if(event.code==='Escape'||event.code==='KeyP') {
        if(!event.repeat&&this.onPause()) event.preventDefault();
        return;
      }
      if(this.active()&&FLIGHT_KEYS.has(event.code)) {event.preventDefault();this.keys.add(event.code);}
    });
    window.addEventListener('keyup',event=>this.keys.delete(event.code));
    window.addEventListener('blur',()=>{this.clear();this.onBlur();});
    document.addEventListener('visibilitychange',()=>{if(document.hidden) {this.clear();this.onBlur();}});
    canvas.addEventListener('pointermove',event=>{
      if(event.pointerType==='touch'||!this.active()||this.mode!=='mouse') return;
      const rect=canvas.getBoundingClientRect();
      this.mouse.x=clamp((event.clientX-rect.left-rect.width/2)/(rect.width*.3),-1,1);
      this.mouse.y=clamp((event.clientY-rect.top-rect.height/2)/(rect.height*.3),-1,1);
    });
    canvas.addEventListener('pointerdown',event=>{
      if(event.button===0&&event.pointerType!=='touch'&&this.active()&&this.mode==='mouse') {
        this.mouse.fire=true;canvas.setPointerCapture(event.pointerId);event.preventDefault();
      }
    });
    window.addEventListener('pointerup',()=>{this.mouse.fire=false;});
    canvas.addEventListener('pointerleave',()=>{if(!this.mouse.fire) {this.mouse.x=0;this.mouse.y=0;}});
    canvas.addEventListener('pointercancel',()=>this.clear());
    this.stick.addEventListener('pointerdown',event=>{
      if(!this.active()) return;
      this.stickPointer=event.pointerId;this.stick.setPointerCapture(event.pointerId);this.moveStick(event);event.preventDefault();
    });
    this.stick.addEventListener('pointermove',event=>{if(event.pointerId===this.stickPointer) this.moveStick(event);});
    const releaseStick=event=>{if(event.pointerId===this.stickPointer) {this.stickPointer=null;this.touch.x=0;this.touch.y=0;this.knob.style.transform='';}};
    for(const name of ['pointerup','pointercancel','lostpointercapture']) this.stick.addEventListener(name,releaseStick);
    this.holdButton('touch-fire','fire');this.holdButton('throttle-up','up');this.holdButton('throttle-down','down');
  }

  holdButton(id,key) {
    const button=document.getElementById(id);
    button.addEventListener('pointerdown',event=>{
      if(!this.active()) return;this.touch[key]=true;button.setPointerCapture(event.pointerId);event.preventDefault();
    });
    for(const name of ['pointerup','pointercancel','lostpointercapture']) button.addEventListener(name,()=>{this.touch[key]=false;});
    button.addEventListener('keydown',event=>{if(this.active()&&(event.code==='Space'||event.code==='Enter')) {event.preventDefault();this.touch[key]=true;}});
    button.addEventListener('keyup',()=>{this.touch[key]=false;});
    button.addEventListener('blur',()=>{this.touch[key]=false;});
  }

  moveStick(event) {
    const rect=this.stick.getBoundingClientRect(),r=rect.width*.36;
    let x=(event.clientX-rect.left-rect.width/2)/r,y=(event.clientY-rect.top-rect.height/2)/r;
    const distance=Math.hypot(x,y);if(distance>1) {x/=distance;y/=distance;}
    this.touch.x=x;this.touch.y=y;this.knob.style.transform=`translate(${x*r}px,${y*r}px)`;
  }

  read() {
    if(!this.active()) return {pitch:0,roll:0,yaw:0,throttle:0,fire:false};
    const held=(...codes)=>codes.some(code=>this.keys.has(code))?1:0;
    const mouse=this.mode==='mouse';
    const deadzone=v=>Math.abs(v)<.06?0:v;
    return {
      pitch:clamp(held('KeyS','ArrowDown')-held('KeyW','ArrowUp')+deadzone(this.touch.y)+(mouse?deadzone(this.mouse.y):0),-1,1),
      roll:clamp(held('KeyD','ArrowRight')-held('KeyA','ArrowLeft')+deadzone(this.touch.x)+(mouse?deadzone(this.mouse.x):0),-1,1),
      yaw:held('KeyE')-held('KeyQ'),
      throttle:clamp(held('ShiftLeft','ShiftRight')-held('ControlLeft','ControlRight')+Number(this.touch.up)-Number(this.touch.down),-1,1),
      fire:Boolean(held('Space')||this.mouse.fire||this.touch.fire),
    };
  }

  clear() {
    this.keys.clear();this.mouse={x:0,y:0,fire:false};this.touch={x:0,y:0,fire:false,up:false,down:false};this.stickPointer=null;
    this.knob.style.transform='';
  }
}
