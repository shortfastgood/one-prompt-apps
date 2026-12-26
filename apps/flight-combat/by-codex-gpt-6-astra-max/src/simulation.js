import { AIRCRAFT, getAircraft } from './aircraft.js';
import { RAD, TAU, clamp, add, sub, scale, dot, length, distance, normalize, axes, wrapAngle, segmentSphere } from './math.js';
import { terrainHeight } from './geometry.js';

export const FIXED_STEP = 1 / 60;
export const BLACKOUT_SECONDS = 2;

function makeAircraft(config, position, team, id) {
  return {
    config,position:[...position],team,id,yaw:0,pitch:0,roll:0,
    speed:config.maxSpeed*.7,throttle:.72,health:config.hull,maxHealth:config.hull,
    velocity:[0,0,-config.maxSpeed*.7],heat:0,overheated:false,cooldown:0,
    stalled:false,trailTimer:0,breakTimer:0,aiTimer:0,aiControls:{pitch:0,roll:0,yaw:0},
  };
}

export function fly(aircraft, input, dt) {
  const a=aircraft,c=a.config;
  a.throttle=clamp(a.throttle+(input.throttle||0)*dt*.42,0,1);
  const authority=clamp(a.speed/c.stallSpeed,.22,1);
  a.roll=clamp(a.roll+(input.roll||0)*c.rollRate*RAD*authority*dt,-1.27,1.27);
  if(!input.roll) a.roll*=Math.exp(-dt*.8);
  a.pitch=clamp(a.pitch+(input.pitch||0)*c.pitchRate*RAD*authority*dt,-1.25,1.25);
  const bankTurn=Math.sin(a.roll)*c.yawRate*RAD*1.45;
  a.yaw=wrapAngle(a.yaw+(bankTurn+(input.yaw||0)*c.yawRate*RAD)*authority*dt);
  const acceleration=clamp((a.throttle*c.maxSpeed-a.speed)*.4-Math.sin(a.pitch)*12,-c.acceleration,c.acceleration);
  a.speed=clamp(a.speed+acceleration*dt,0,c.maxSpeed);
  a.stalled=a.speed<c.stallSpeed;
  const stallFactor=clamp(1-a.speed/c.stallSpeed,0,1);
  if(a.stalled) a.pitch=Math.max(-.65,a.pitch-dt*(.25+stallFactor*.5));
  let vertical=Math.sin(a.pitch)*a.speed;
  if(a.stalled) vertical=Math.min(vertical,-8-stallFactor*42);
  vertical=clamp(vertical,-c.maxSpeed,c.climb);
  const horizontal=Math.sqrt(Math.max(0,a.speed*a.speed-Math.min(vertical*vertical,a.speed*a.speed)));
  a.velocity=[Math.sin(a.yaw)*horizontal,vertical,-Math.cos(a.yaw)*horizontal];
  a.position=add(a.position,scale(a.velocity,dt));
  if(a.position[1]>=c.ceiling) {a.position[1]=c.ceiling;a.velocity[1]=Math.min(0,a.velocity[1]);a.pitch=Math.min(0,a.pitch);}
}

export class Simulation {
  constructor(random=Math.random) {this.random=random;this.reset();}

  reset() {
    this.state={phase:'hangar',paused:false,time:0,player:null,enemies:[],bullets:[],particles:[],events:[],wave:0,pending:0,reinforcementTimer:0,nextWave:0,blackout:0,kills:0,nextId:1,message:'',messageTime:0,damageFlash:0};
  }

  start(id) {
    this.reset();
    const s=this.state,c=getAircraft(id);
    s.player=makeAircraft(c,[0,900,2800],'player','YOU');s.phase='playing';
    this.beginWave();
    this.announce('OPERATION FROSTLINE\nCLEAR THE AIRSPACE',4);
  }

  setPaused(paused) {
    if(this.state.phase==='playing') this.state.paused=Boolean(paused);
  }

  announce(text,seconds=3) {this.state.message=text;this.state.messageTime=seconds;}

  beginWave() {
    const s=this.state;
    s.wave++;s.pending=Math.min(8,s.wave+2);s.nextWave=0;s.reinforcementTimer=6;
    const initial=Math.min(s.pending,2+Math.floor((s.wave-1)/2));
    for(let i=0;i<initial;i++) {this.spawnEnemy(i);s.pending--;}
    this.announce(`WAVE ${String(s.wave).padStart(2,'0')}\n${initial+s.pending} HOSTILES INBOUND`,3);
  }

  spawnEnemy(index=0) {
    const s=this.state,p=s.player;
    const config=s.wave===1?p.config:AIRCRAFT[Math.floor(this.random()*AIRCRAFT.length)];
    const bearing=p.yaw+(index===0?0:(this.random()-.5)*2.5);
    const range=1450+this.random()*700+index*240;
    const x=p.position[0]+Math.sin(bearing)*range,z=p.position[2]-Math.cos(bearing)*range;
    const y=clamp(p.position[1]+(this.random()-.5)*260,terrainHeight(x,z)+260,config.ceiling-100);
    const enemy=makeAircraft(config,[x,y,z],'enemy',`E${String(s.nextId++).padStart(2,'0')}`);
    enemy.yaw=wrapAngle(bearing+Math.PI);enemy.health=enemy.maxHealth=Math.round(config.hull*(.65+(s.wave-1)*.13));
    enemy.throttle=clamp(p.config.maxSpeed*.68/config.maxSpeed,.38,.88);enemy.speed=config.maxSpeed*enemy.throttle;
    enemy.velocity=scale(axes(enemy.yaw,0).forward,enemy.speed);enemy.cooldown=1+this.random()*2;
    s.enemies.push(enemy);
  }

  step(dt,input={}) {
    if(!Number.isFinite(dt)||dt<=0||this.state.paused||this.state.phase==='hangar') return;
    let remaining=dt;
    this.state.events=[];
    while(remaining>1e-9&&this.state.phase!=='hangar') {
      const slice=Math.min(FIXED_STEP,remaining);
      this.tick(slice,input);remaining-=slice;
    }
  }

  tick(dt,input) {
    const s=this.state;
    s.time+=dt;
    if(s.phase==='blackout') {
      s.blackout=Math.max(0,s.blackout-dt);
      if(s.blackout<1e-9) this.reset();
      return;
    }
    s.damageFlash=Math.max(0,s.damageFlash-dt*2.2);
    s.messageTime=Math.max(0,s.messageTime-dt);
    if(!s.messageTime) s.message='';
    this.updateParticles(dt);
    if(s.phase==='crashing') {this.updateCrash(dt);return;}
    const p=s.player;
    fly(p,input,dt);this.coolWeapon(p,dt);
    const ground=terrainHeight(p.position[0],p.position[2])+3;
    if(p.position[1]<=ground) {p.position[1]=ground;this.damage(p,p.health);this.impact();return;}
    if(input.fire) this.fire(p);
    this.trail(p,dt);
    for(const enemy of s.enemies) {
      this.updateEnemy(enemy,dt,true);this.trail(enemy,dt);
      if(enemy.position[1]<=terrainHeight(enemy.position[0],enemy.position[2])+3) this.damage(enemy,enemy.health);
      if(enemy.health>0&&distance(p.position,enemy.position)<p.config.radius+enemy.config.radius-5) {
        this.damage(enemy,enemy.health);this.damage(p,p.health);break;
      }
    }
    s.enemies=s.enemies.filter(enemy=>enemy.health>0);
    if(s.phase!=='playing') return;
    this.updateBullets(dt);
    if(s.phase!=='playing') return;
    s.enemies=s.enemies.filter(enemy=>enemy.health>0);
    if(s.pending>0) {
      s.reinforcementTimer-=dt;
      if(s.reinforcementTimer<=0) {
        this.spawnEnemy(1);s.pending--;s.reinforcementTimer=5.5;
        this.announce('RADAR CONTACT\nREINFORCEMENT INBOUND',2.5);
      }
    }
    if(!s.enemies.length&&!s.pending) {
      if(!s.nextWave) {
        s.nextWave=3.5;p.health=Math.min(p.maxHealth,p.health+p.maxHealth*.25);p.heat=0;p.overheated=false;
        this.announce('AIRSPACE CLEAR\nHULL +25% · NEXT WAVE INBOUND',3.5);
      } else {
        s.nextWave-=dt;
        if(s.nextWave<=0) this.beginWave();
      }
    }
  }

  coolWeapon(a,dt) {
    a.cooldown=Math.max(0,a.cooldown-dt);a.heat=Math.max(0,a.heat-a.config.cooling*dt);
    if(a.overheated&&a.heat<=.28) a.overheated=false;
  }

  fire(a) {
    if(a.cooldown>0||a.overheated||a.health<=0||this.state.phase!=='playing') return;
    const s=this.state,player=a.team==='player';
    if(s.bullets.length>=240) return;
    const {forward,right}=axes(a.yaw,a.pitch,a.roll);
    const spread=player ? .0025 : .008;
    const direction=normalize(add(forward,[(this.random()-.5)*spread,(this.random()-.5)*spread,(this.random()-.5)*spread]));
    const speed=player?1250:1000;
    const muzzle=add(add(a.position,scale(forward,a.config.length*.55)),scale(right,(s.bullets.length%2?1:-1)*1.2));
    const velocity=add(scale(direction,speed),a.velocity);
    s.bullets.push({position:muzzle,velocity,speed:length(velocity),life:2.5,team:a.team,damage:player?a.config.damage:Math.min(20,7+s.wave*.7)});
    a.cooldown=player?a.config.fireInterval:Math.max(.16,.55-s.wave*.035);
    a.heat=clamp(a.heat+a.config.heatPerShot,0,1);
    if(a.heat>=1) a.overheated=true;
    this.particle(muzzle,[0,0,0],.055,.7,[1,.84,.38],'spark');
  }

  updateEnemy(enemy,dt,canFire) {
    const s=this.state,p=s.player;
    enemy.aiTimer-=dt;enemy.breakTimer=Math.max(0,enemy.breakTimer-dt);
    const offset=sub(p.position,enemy.position),range=length(offset);
    if(range<240&&!enemy.breakTimer) enemy.breakTimer=2.5+this.random()*2;
    if(enemy.aiTimer<=0) {
      enemy.aiTimer=Math.max(.1,.38-s.wave*.018);
      const lead=add(p.position,scale(p.velocity,Math.min(range/1250,1.4)));
      let direction=sub(lead,enemy.position);
      if(enemy.breakTimer>0) direction=add(scale(direction,-1),[Math.cos(enemy.yaw)*500,160,Math.sin(enemy.yaw)*500]);
      const horizontal=Math.hypot(direction[0],direction[2]);
      const yawError=wrapAngle(Math.atan2(direction[0],-direction[2])-enemy.yaw);
      const desiredPitch=clamp(Math.atan2(direction[1],horizontal),-.48,.48);
      const lookAhead=add(enemy.position,scale(enemy.velocity,3));
      const groundAhead=terrainHeight(lookAhead[0],lookAhead[2]);
      const avoid=enemy.position[1]<groundAhead+240;
      const desiredRoll=clamp(yawError*1.2,-1.0,1.0);
      enemy.aiControls={
        pitch:clamp(((avoid ? .55 : desiredPitch)-enemy.pitch)*2.4,-1,1),
        roll:clamp((desiredRoll-enemy.roll)*2,-1,1),yaw:clamp(yawError*.65,-.7,.7),throttle:0,
      };
    }
    fly(enemy,enemy.aiControls,dt);this.coolWeapon(enemy,dt);
    const aim=normalize(sub(add(p.position,scale(p.velocity,range/1150)),enemy.position));
    if(canFire&&range<1650&&range>65&&dot(aim,axes(enemy.yaw,enemy.pitch).forward)>.994) this.fire(enemy);
  }

  updateBullets(dt) {
    const s=this.state,survivors=[];
    for(const bullet of s.bullets) {
      const start=bullet.position,end=add(start,scale(bullet.velocity,dt));
      bullet.life-=dt;bullet.position=end;
      if(bullet.life<=0||end[1]<=terrainHeight(end[0],end[2])) continue;
      const targets=bullet.team==='player'?s.enemies:[s.player];
      const target=targets.find(a=>a.health>0&&segmentSphere(start,end,a.position,a.config.radius+3));
      if(target) {
        this.damage(target,bullet.damage);
        if(s.phase!=='playing') {s.bullets=[];return;}
      } else survivors.push(bullet);
    }
    s.bullets=survivors;
  }

  damage(aircraft,amount) {
    if(aircraft.health<=0||amount<=0) return;
    const s=this.state;
    if(aircraft.team==='player'&&s.phase!=='playing') return;
    aircraft.health=Math.max(0,aircraft.health-amount);
    this.burst(aircraft.position,aircraft.health<=0?22:6);
    s.events.push({type:'hit',team:aircraft.team,id:aircraft.id,lethal:aircraft.health<=0});
    if(aircraft.team==='player') {
      s.damageFlash=.8;
      if(!aircraft.health) this.beginCrash();
    } else if(!aircraft.health) {
      s.kills++;s.events.push({type:'kill',id:aircraft.id});
    }
  }

  beginCrash() {
    const s=this.state;
    if(s.phase!=='playing') return;
    s.phase='crashing';s.paused=false;s.bullets=[];
    s.player.health=0;s.player.crashVelocity=[...s.player.velocity];
    this.announce('AIRCRAFT LOST\nCONTROLS OFFLINE',60);
    s.events.push({type:'loss'});
  }

  updateCrash(dt) {
    const s=this.state,p=s.player,v=p.crashVelocity;
    v[1]-=36*dt;v[0]*=Math.exp(-dt*.18);v[2]*=Math.exp(-dt*.18);
    const fallSpeed=length(v);
    if(fallSpeed>p.config.maxSpeed) for(let i=0;i<3;i++) v[i]*=p.config.maxSpeed/fallSpeed;
    p.position=add(p.position,scale(v,dt));p.velocity=[...v];p.pitch=Math.max(-1.35,p.pitch-dt*.32);p.roll+=dt*.45;
    p.speed=length(v);this.trail(p,dt);
    for(const enemy of s.enemies) this.updateEnemy(enemy,dt,false);
    const ground=terrainHeight(p.position[0],p.position[2])+3;
    if(p.position[1]<=ground) {p.position[1]=ground;this.impact();}
  }

  impact() {
    const s=this.state;
    if(s.phase!=='crashing') return;
    s.phase='blackout';s.blackout=BLACKOUT_SECONDS;s.bullets=[];s.particles=[];
    s.events.push({type:'impact'});
  }

  particle(position,velocity,life,size,color,kind) {
    const particles=this.state.particles;
    if(particles.length>=220) particles.shift();
    particles.push({position:[...position],velocity:[...velocity],life,maxLife:life,size,color,kind});
  }

  burst(position,count) {
    for(let i=0;i<count;i++) {
      const a=this.random()*TAU,v=18+this.random()*65;
      this.particle(position,[Math.cos(a)*v,(this.random()-.25)*v,Math.sin(a)*v],.3+this.random()*.65,1+this.random()*3,[1,.36+this.random()*.45,.12],'spark');
    }
  }

  trail(a,dt) {
    a.trailTimer-=dt;if(a.trailTimer>0) return;a.trailTimer=.13;
    const {forward,right}=axes(a.yaw,a.pitch,a.roll);
    if(a.health<a.maxHealth*.45) this.particle(sub(a.position,scale(forward,7)),[0,9,0],2.1,3,[.17,.20,.21],'smoke');
    else if(a.speed>a.config.stallSpeed*1.5) {
      for(const side of [-1,1]) this.particle(add(sub(a.position,scale(forward,1)),scale(right,a.config.span*.48*side)),[0,0,0],1.1,.45,[.76,.87,.89],'trail');
    }
  }

  updateParticles(dt) {
    const s=this.state;
    for(const p of s.particles) {p.life-=dt;p.position=add(p.position,scale(p.velocity,dt));}
    s.particles=s.particles.filter(p=>p.life>0);
  }
}
