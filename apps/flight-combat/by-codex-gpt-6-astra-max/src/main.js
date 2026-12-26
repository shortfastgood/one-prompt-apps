import { AIRCRAFT, LIMITS, getAircraft } from './aircraft.js';
import { RAD, add, sub, scale, dot, normalize, distance, axes, clamp } from './math.js';
import { terrainHeight } from './geometry.js';
import { Renderer } from './renderer.js';
import { Simulation, FIXED_STEP } from './simulation.js';
import { Radar } from './radar.js';
import { Input } from './input.js';

const $=id=>document.getElementById(id);
export const simulation=new Simulation();
export let renderer;
const scene=$('scene'),overlay=$('target-overlay'),overlayContext=overlay.getContext('2d');
const radar=new Radar($('radar'),$('radar-range'));
let selected=AIRCRAFT[0],previousPhase='hangar',accumulator=0,previousTime=null,previewTime=0,hitTimer=0;
const ui=Object.fromEntries(['hangar','hud','pause-screen','blackout','wave','enemy-count','speed','altitude','hull','hull-value','heat','heat-value','throttle','throttle-value','heading','heading-left','heading-right','flight-message','flight-warning','damage-flash','pause-button'].map(id=>[id,$(id)]));

const silhouettes={
  kestrel:'M0 1 L3 15 L6 21 L27 34 L27 38 L5 33 L4 43 L12 49 L12 52 L1 49 L0 54 L-1 49 L-12 52 L-12 49 L-4 43 L-5 33 L-27 38 L-27 34 L-6 21 L-3 15 Z',
  peregrine:'M0 1 L3 5 L4 21 L27 24 L28 30 L4 29 L3 43 L11 46 L11 50 L2 49 L0 54 L-2 49 L-11 50 L-11 46 L-3 43 L-4 29 L-28 30 L-27 24 L-4 21 L-3 5 Z',
  bastion:'M0 1 L4 7 L4 21 L30 25 L30 32 L5 31 L8 34 L8 43 L14 44 L14 49 L3 48 L0 54 L-3 48 L-14 49 L-14 44 L-8 43 L-8 34 L-5 31 L-30 32 L-30 25 L-4 21 L-4 7 Z',
};

for(const [index,aircraft] of AIRCRAFT.entries()) {
  const button=document.createElement('button');button.className='aircraft-option';button.dataset.aircraft=aircraft.id;
  button.setAttribute('aria-pressed',String(aircraft.id===selected.id));
  button.innerHTML=`<svg viewBox="-33 0 66 56" aria-hidden="true"><path d="${silhouettes[aircraft.id]}"></path></svg><span><span class="option-name">${aircraft.name}</span><span class="option-type">${aircraft.type}</span></span><span class="option-number">0${index+1}</span>`;
  button.addEventListener('click',()=>selectAircraft(aircraft.id));$('aircraft-options').append(button);
}

export function selectAircraft(id) {
  selected=getAircraft(id);
  for(const button of document.querySelectorAll('[data-aircraft]')) button.setAttribute('aria-pressed',String(button.dataset.aircraft===id));
  $('aircraft-role').textContent=selected.role.toUpperCase();$('loadout-title').textContent=selected.name;
  $('aircraft-designation').textContent=selected.designation;$('aircraft-description').textContent=selected.description;
  $('preview-name').textContent=`${selected.name.toUpperCase()} ${selected.designation}`;
  $('preview-index').textContent=`0${AIRCRAFT.indexOf(selected)+1} / 03`;
  $('performance').replaceChildren();
  for(const limit of LIMITS) {
    const row=document.createElement('div');row.className='performance-item';
    const label=document.createElement('div');label.className='performance-label';
    const name=document.createElement('span');name.textContent=limit.label;
    const value=document.createElement('b');value.textContent=limit.format(selected[limit.key]);label.append(name,value);
    const track=document.createElement('div');track.className='performance-track';track.setAttribute('role','meter');
    track.setAttribute('aria-label',limit.label);track.setAttribute('aria-valuemin','0');track.setAttribute('aria-valuemax',String(limit.maximum));
    track.setAttribute('aria-valuenow',String(selected[limit.key]));track.setAttribute('aria-valuetext',value.textContent);
    const fill=document.createElement('div');fill.className='performance-fill';fill.style.width=`${selected[limit.key]/limit.maximum*100}%`;
    track.append(fill);row.append(label,track);$('performance').append(row);
  }
}

const input=new Input(scene,{
  active:()=>simulation.state.phase==='playing'&&!simulation.state.paused&&!$('manual').open,
  onPause:()=>{
    if(simulation.state.phase!=='playing') return false;
    pauseFlight(!simulation.state.paused);return true;
  },
  onBlur:()=>{previousTime=null;accumulator=0;if(simulation.state.phase==='playing') pauseFlight(true);},
});

export function launch() {
  if(!renderer) return;
  input.clear();input.mode=$('control-mode').value;radar.reset();hitTimer=0;
  simulation.start(selected.id);accumulator=0;previousTime=null;renderer.cameraReady=false;
  $('flight-aircraft').textContent=`${selected.name.toUpperCase()} ${selected.designation}`;
  document.activeElement?.blur();synchronizeScreens();
}

export function pauseFlight(paused) {
  if(simulation.state.phase!=='playing') return;
  simulation.setPaused(paused);input.clear();accumulator=0;previousTime=null;synchronizeScreens();
  if(paused) $('resume').focus({preventScroll:true});else document.activeElement?.blur();
}

export function returnHome() {
  simulation.reset();input.clear();radar.reset();accumulator=0;hitTimer=0;synchronizeScreens();
  $('launch').focus({preventScroll:true});
}

function synchronizeScreens() {
  const s=simulation.state,home=s.phase==='hangar',black=s.phase==='blackout';
  ui.hangar.hidden=!home;ui.hud.hidden=home||black;ui.blackout.hidden=!black;
  ui['pause-screen'].hidden=!s.paused;ui['pause-button'].hidden=s.phase!=='playing';
  document.body.classList.toggle('in-flight',!home);document.body.classList.toggle('is-paused',s.paused);
  if(s.phase!==previousPhase) {
    input.clear();accumulator=0;
    if(home) {radar.reset();renderer.cameraReady=false;$('launch').focus({preventScroll:true});}
    previousPhase=s.phase;
  }
}

function openManual() {
  if(simulation.state.phase==='playing'&&!simulation.state.paused) pauseFlight(true);
  input.clear();$('manual').showModal();
}
$('launch').addEventListener('click',launch);
$('pause-button').addEventListener('click',()=>pauseFlight(true));
$('resume').addEventListener('click',()=>pauseFlight(false));
$('return-home').addEventListener('click',returnHome);
$('help-home').addEventListener('click',openManual);$('help-pause').addEventListener('click',openManual);
$('close-manual').addEventListener('click',()=>$('manual').close());
$('manual').addEventListener('close',()=>input.clear());
$('pause-screen').addEventListener('keydown',event=>{
  if(event.key!=='Tab') return;
  const buttons=[...$('pause-screen').querySelectorAll('button')],first=buttons[0],last=buttons.at(-1);
  if(event.shiftKey&&document.activeElement===first) {event.preventDefault();last.focus();}
  else if(!event.shiftKey&&document.activeElement===last) {event.preventDefault();first.focus();}
});

function drawTargets(state,dt) {
  const width=scene.clientWidth,height=scene.clientHeight,dpr=Math.min(devicePixelRatio||1,2),ctx=overlayContext;
  if(overlay.width!==Math.round(width*dpr)||overlay.height!==Math.round(height*dpr)) {overlay.width=Math.round(width*dpr);overlay.height=Math.round(height*dpr);}
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,width,height);
  if(state.phase!=='playing') return;
  const player=state.player,forward=axes(player.yaw,player.pitch).forward;
  const aim=renderer.project(add(player.position,scale(forward,1200)));
  ctx.lineWidth=1.2;ctx.strokeStyle=player.overheated?'#ffb18e':'#d3e9b7';ctx.fillStyle=ctx.strokeStyle;
  ctx.beginPath();ctx.arc(aim.x,aim.y,17,0,Math.PI*2);ctx.stroke();
  ctx.beginPath();ctx.moveTo(aim.x-26,aim.y);ctx.lineTo(aim.x-10,aim.y);ctx.moveTo(aim.x+10,aim.y);ctx.lineTo(aim.x+26,aim.y);ctx.moveTo(aim.x,aim.y-25);ctx.lineTo(aim.x,aim.y-13);ctx.stroke();
  ctx.fillRect(aim.x-1,aim.y-1,2,2);
  let target=null,best=.85;
  for(const enemy of state.enemies) {
    if(enemy.health<=0) continue;
    const p=renderer.project(enemy.position),range=distance(player.position,enemy.position);
    const alignment=dot(forward,normalize(sub(enemy.position,player.position)));
    if(alignment>best) {best=alignment;target=enemy;}
    ctx.strokeStyle='#ffb58a';ctx.fillStyle='#ffd2ae';ctx.font='10px Consolas, monospace';ctx.textAlign='center';
    if(p.front&&p.x>35&&p.x<width-35&&p.y>100&&p.y<height-75) {
      const size=clamp(9500/range,9,24);
      ctx.beginPath();ctx.moveTo(p.x,p.y-size);ctx.lineTo(p.x+size,p.y);ctx.lineTo(p.x,p.y+size);ctx.lineTo(p.x-size,p.y);ctx.closePath();ctx.stroke();
      ctx.fillText(`${enemy.id} · ${(range/1000).toFixed(1)} km`,p.x,p.y+size+16);
      ctx.fillStyle='#2b3a3e';ctx.fillRect(p.x-15,p.y-size-8,30,2);ctx.fillStyle='#ffb58a';ctx.fillRect(p.x-15,p.y-size-8,30*enemy.health/enemy.maxHealth,2);
    } else {
      let dx=p.x-width/2,dy=p.y-height/2;if(!p.front) {dx=-dx;dy=-dy;}
      const factor=Math.min((width/2-35)/(Math.abs(dx)||1),(height/2-100)/(Math.abs(dy)||1));
      const x=width/2+dx*factor,y=height/2+dy*factor,angle=Math.atan2(dy,dx);
      ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.beginPath();ctx.moveTo(7,0);ctx.lineTo(-5,-4);ctx.lineTo(-5,4);ctx.closePath();ctx.fill();ctx.restore();
      ctx.fillText(enemy.id,x,y+19);
    }
  }
  if(target) {
    const t=distance(player.position,target.position)/(1250+player.speed);
    const lead=renderer.project(add(target.position,scale(sub(target.velocity,player.velocity),t)));
    if(lead.front) {ctx.setLineDash([3,4]);ctx.strokeStyle='#e0edc3a8';ctx.beginPath();ctx.arc(lead.x,lead.y,7,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);}
  }
  if(!state.paused) hitTimer=Math.max(0,hitTimer-dt);
  if(hitTimer>0) {
    ctx.strokeStyle='#fff2cc';ctx.lineWidth=2;ctx.beginPath();
    for(const x of [-1,1]) for(const y of [-1,1]) {ctx.moveTo(aim.x+x*27,aim.y+y*27);ctx.lineTo(aim.x+x*20,aim.y+y*20);}
    ctx.stroke();
  }
}

function updateHUD(state) {
  const p=state.player,c=p.config;
  const heading=((p.yaw/RAD)%360+360)%360;
  ui.wave.textContent=String(state.wave).padStart(2,'0');
  ui['enemy-count'].textContent=`${state.enemies.length}${state.pending?` +${state.pending}`:''}`;
  ui['enemy-count'].title=`${state.enemies.length} active; ${state.pending} incoming`;
  ui.speed.textContent=String(Math.round(p.speed*3.6)).padStart(3,'0');ui.altitude.textContent=String(Math.round(p.position[1])).padStart(4,'0');
  ui.hull.max=p.maxHealth;ui.hull.value=p.health;ui['hull-value'].textContent=`${Math.ceil(p.health)}/${p.maxHealth}`;
  ui.heat.value=p.heat;ui['heat-value'].textContent=p.overheated?'COOLING':p.heat>.65?'HOT':'READY';
  ui.throttle.value=p.throttle;ui['throttle-value'].textContent=`${Math.round(p.throttle*100)}%`;
  ui.heading.textContent=String(Math.round(heading)%360).padStart(3,'0');
  ui['heading-left'].textContent=String(Math.round((heading+330)%360)).padStart(3,'0');ui['heading-right'].textContent=String(Math.round((heading+30)%360)).padStart(3,'0');
  if(ui['flight-message'].textContent!==state.message) ui['flight-message'].textContent=state.message;
  const clearance=p.position[1]-terrainHeight(p.position[0],p.position[2]);
  ui['flight-warning'].textContent=state.phase==='crashing'?'CONTROLS OFFLINE':p.stalled?'STALL · LOWER NOSE / INCREASE THROTTLE':clearance<160?'TERRAIN · PULL UP':p.overheated?'CANNON COOLING':p.position[1]>c.ceiling-80?'SERVICE CEILING':'';
  ui['damage-flash'].style.opacity=String(state.damageFlash*.65);
  radar.draw(state);
}

export function frame(timestamp) {
  const now=timestamp/1000,dt=previousTime===null?0:Math.min(.1,Math.max(0,now-previousTime));previousTime=now;
  if(!document.hidden) {
    if(simulation.state.phase==='hangar') previewTime+=dt;
    if(!simulation.state.paused&&simulation.state.phase!=='hangar') {
      accumulator+=dt;
      while(accumulator>=FIXED_STEP) {
        simulation.step(FIXED_STEP,input.read());accumulator-=FIXED_STEP;
        if(simulation.state.events.some(event=>event.type==='hit'&&event.team==='enemy')) hitTimer=.15;
        if(simulation.state.phase==='hangar') {accumulator=0;break;}
      }
    } else accumulator=0;
    synchronizeScreens();
    const state=simulation.state;
    if(state.phase!=='blackout') {
      renderer.render(state,selected,state.phase==='hangar'?previewTime:state.time,state.paused?0:dt);
      if(state.player) {updateHUD(state);drawTargets(state,dt);}
    }
  } else accumulator=0;
  requestAnimationFrame(frame);
}

selectAircraft(selected.id);
try {
  renderer=new Renderer(scene);
  scene.addEventListener('webglcontextlost',event=>{
    event.preventDefault();if(simulation.state.phase==='playing') pauseFlight(true);
    $('compatibility').hidden=false;$('compatibility-detail').textContent='The graphics context was interrupted. Reload this page to start a fresh sortie.';
  });
  requestAnimationFrame(frame);
} catch(error) {
  $('launch').disabled=true;$('compatibility').hidden=false;$('compatibility-detail').textContent=error.message;
}
