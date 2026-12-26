import { cross, normalize, sub, TAU } from './math.js';

export class MeshBuilder {
  constructor() { this.vertices = []; this.indices = []; }
  triangle(a, b, c, color) {
    const normal = normalize(cross(sub(b, a), sub(c, a)));
    const offset = this.vertices.length / 9;
    for (const p of [a, b, c]) this.vertices.push(...p, ...normal, ...color);
    this.indices.push(offset, offset + 1, offset + 2);
  }
  quad(a, b, c, d, color) {
    this.triangle(a, b, c, color); this.triangle(a, c, d, color);
  }
  box(center, size, color) {
    const [x, y, z] = center, [w, h, d] = size.map(v => v / 2);
    const p = [[x-w,y-h,z-d],[x+w,y-h,z-d],[x+w,y+h,z-d],[x-w,y+h,z-d],[x-w,y-h,z+d],[x+w,y-h,z+d],[x+w,y+h,z+d],[x-w,y+h,z+d]];
    for (const [a,b,c,d] of [[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[3,7,6,2],[0,1,5,4]]) this.quad(p[a],p[b],p[c],p[d],color);
  }
  ellipsoid(center, radii, color, rings = 7, sides = 12) {
    const point = (i, j) => {
      const v = Math.PI * i / rings, u = TAU * j / sides;
      return [center[0] + Math.sin(v)*Math.cos(u)*radii[0], center[1] + Math.cos(v)*radii[1], center[2] + Math.sin(v)*Math.sin(u)*radii[2]];
    };
    for (let i = 0; i < rings; i++) for (let j = 0; j < sides; j++) {
      this.quad(point(i,j),point(i,j+1),point(i+1,j+1),point(i+1,j),color);
    }
  }
  // Symmetric wing polygon, extruded vertically. Points are [x,z].
  wing(points, y, thickness, color) {
    const top = points.map(([x,z]) => [x,y+thickness/2,z]);
    const bottom = points.map(([x,z]) => [x,y-thickness/2,z]);
    for (let i = 1; i < points.length-1; i++) {
      this.triangle(top[0],top[i],top[i+1],color);
      this.triangle(bottom[0],bottom[i+1],bottom[i],color.map(v=>v*.72));
    }
    for (let i = 0; i < points.length; i++) {
      const j = (i+1)%points.length;
      this.quad(top[i],bottom[i],bottom[j],top[j],color);
    }
  }
  fin(x, points, thickness, color) {
    const a=points.map(([y,z])=>[x-thickness/2,y,z]), b=points.map(([y,z])=>[x+thickness/2,y,z]);
    for(let i=1;i<points.length-1;i++) { this.triangle(a[0],a[i],a[i+1],color); this.triangle(b[0],b[i+1],b[i],color); }
    for(let i=0;i<points.length;i++) {const j=(i+1)%points.length; this.quad(a[i],b[i],b[j],a[j],color);}
  }
  fuselage(sections, color, sides = 10, offset = [0,0,0]) {
    const p=(s,j)=>[offset[0]+Math.cos(j*TAU/sides)*s[1],offset[1]+Math.sin(j*TAU/sides)*s[2],offset[2]+s[0]];
    for(let i=0;i<sections.length-1;i++) for(let j=0;j<sides;j++) {
      const shade = .88 + .12 * Math.sin((j+.5)*TAU/sides);
      this.quad(p(sections[i],j),p(sections[i],j+1),p(sections[i+1],j+1),p(sections[i+1],j),color.map(v=>v*shade));
    }
  }
  build() { return { vertices: new Float32Array(this.vertices), indices: new Uint32Array(this.indices) }; }
}

export function createAircraft(config) {
  const m = new MeshBuilder(), c = config.color, a = config.accent;
  const dark = [.09,.15,.18], glass = [.15,.32,.39], bright = [.82,.87,.83];
  if (config.id === 'kestrel') {
    m.fuselage([[-10.6,.04,.04],[-7,.72,.62],[-3,1.3,1.1],[2,1.5,.92],[7,.85,.75],[9.7,.65,.6],[10,.05,.05]],c);
    m.wing([[-1,-4],[-8.9,3.8],[-8.9,5.7],[-2,4.1],[2,4.1],[8.9,5.7],[8.9,3.8],[1,-4]],-.12,.28,c);
    m.wing([[-.6,4.7],[-4.9,8.2],[-4.6,9.5],[4.6,9.5],[4.9,8.2],[.6,4.7]],.48,.23,c);
    for(const s of [-1,1]) {
      m.fin(s*.95,[[.4,4.6],[3.9,7],[3.5,9.3],[.4,9.6]],.22,c);
      m.fin(s*.965,[[2.2,7.6],[3.2,7.9],[2.9,8.8],[2,8.7]],.24,a);
      m.box([s*1.2,-.65,-.8],[.7,.9,3.4],dark);
      m.box([s*5.2,.07,3.6],[.9,.08,1.35],a);
      m.fuselage([[5,.58,.55],[9.7,.61,.56],[10,.52,.49]],dark,10,[s*.65,0,0]);
    }
    m.ellipsoid([0,1.05,-3.2],[.72,.67,2.4],glass);
    m.box([0,1.67,-3.3],[.08,.07,3.3],bright);
  } else if(config.id === 'peregrine') {
    m.fuselage([[-6.8,.07,.07],[-5.6,.95,1.05],[-2,1.05,1.12],[2,.65,.8],[5.6,.25,.45],[6.8,.03,.1]],c);
    m.wing([[-.8,-2.8],[-8.7,-1.2],[-8.3,1.4],[-1,1.8],[1,1.8],[8.3,1.4],[8.7,-1.2],[.8,-2.8]],-.4,.25,c);
    m.wing([[-.3,3.6],[-3.5,4.5],[-3.3,6.1],[3.3,6.1],[3.5,4.5],[.3,3.6]],.25,.18,c);
    m.fin(0,[[.25,3.4],[2.9,5.4],[2.65,6.7],[.25,6.6]],.2,c);
    m.fin(0,[[1.2,5.6],[2.5,5.8],[2.35,6.4],[1.1,6.2]],.23,a);
    m.ellipsoid([0,1,-.8],[.7,.7,1.7],glass);
    for(const s of [-1,1]) {
      m.box([s*5.3,-.23,.1],[1.1,.08,2.1],a);
      m.box([s*3.3,-.3,-2.2],[.17,.18,2.1],dark);
      m.box([s*1,.15,-3.9],[.2,.18,1.3],dark);
    }
    m.fuselage([[-6.9,.12,.12],[-6.2,.94,1.04],[-5.2,.95,1.05]],a);
  } else {
    m.fuselage([[-9.7,.1,.1],[-7,1.1,.95],[-3,1.2,1.1],[3,.9,.9],[8,.55,.6],[9.7,.1,.1]],c);
    m.wing([[-1,-2],[-12.5,-.7],[-12.3,2.7],[-1,3.5],[1,3.5],[12.3,2.7],[12.5,-.7],[1,-2]],-.45,.34,c);
    m.wing([[-.6,5.8],[-5.9,6.1],[-5.8,8.8],[5.8,8.8],[5.9,6.1],[.6,5.8]],1.1,.24,c);
    for(const s of [-1,1]) {
      m.fuselage([[-.2,.1,.1],[.2,.95,.9],[5.7,.9,.85],[6.8,.7,.7]],c,12,[s*1.9,1.25,0]);
      m.ellipsoid([s*1.9,1.25,.16],[.72,.69,.05],dark);
      m.ellipsoid([s*1.9,1.25,6.85],[.62,.62,.05],dark);
      m.fin(s*4.7,[[.9,5.5],[3.9,6.7],[3.7,8.8],[.9,9]],.22,c);
      m.fin(s*4.7,[[2.5,6.9],[3.4,7.2],[3.3,8.3],[2.4,8.2]],.25,a);
      m.box([s*8.8,-.25,.7],[1.2,.08,2.4],a);
      for(const x of [4.4,7.4]) m.fuselage([[-3,.03,.03],[-2.6,.22,.22],[1.6,.22,.22],[2,.03,.03]],bright,6,[s*x,-1,0]);
    }
    m.ellipsoid([0,1.1,-5],[.72,.68,1.8],glass);
    m.box([.4,-.35,-9],[.25,.25,2],dark);
  }
  m.box([-.32,.02,-config.length*.35],[.12,.12,.6],bright);
  return m.build();
}

export function createPropeller() {
  const m=new MeshBuilder();
  m.box([0,0,0],[.25,6,.1],[.16,.2,.2]); m.box([0,0,0],[6,.25,.1],[.16,.2,.2]);
  m.ellipsoid([0,0,-.18],[.35,.35,.5],[.85,.67,.29]);
  return m.build();
}

const GRID = 200, EXTENT = 14000;
const ISLANDS = [[-3700,200,1350,2000,3100],[3800,-2100,1700,2300,2500],[-5200,-6500,1800,2400,2200],[5400,6200,1150,2400,1900],[0,-10400,1500,2800,1800],[-9200,6100,950,1700,2300],[10300,-7600,1400,2300,2500]];

function rawHeight(x,z) {
  let h=-75;
  for(const [cx,cz,peak,wx,wz] of ISLANDS) h+=peak*Math.exp(-(((x-cx)/wx)**2+((z-cz)/wz)**2));
  const ridge=1+.17*Math.sin(x*.0018+z*.0011)+.09*Math.cos(z*.004-x*.0021);
  return Math.max(-45,h*ridge);
}

// The same triangulated grid supplies visible terrain and collision altitude.
export function terrainHeight(x,z) {
  if(Math.abs(x)>EXTENT||Math.abs(z)>EXTENT) return 0;
  const x0=Math.floor(x/GRID)*GRID,z0=Math.floor(z/GRID)*GRID;
  const u=(x-x0)/GRID,v=(z-z0)/GRID;
  const a=rawHeight(x0,z0),b=rawHeight(x0+GRID,z0),c=rawHeight(x0,z0+GRID),d=rawHeight(x0+GRID,z0+GRID);
  return Math.max(0,u+v<=1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v));
}

export function createTerrain() {
  const m=new MeshBuilder();
  const tint=(a,b,c)=>{
    const h=(a[1]+b[1]+c[1])/3;
    const normal=normalize(cross(sub(b,a),sub(c,a)));
    const snow=h>650+Math.sin(a[0]*.002)*100 && normal[1]>.47;
    const base=snow?[.76,.85,.87]:h<35?[.35,.42,.40]:[.26,.35,.38];
    const v=.94+.06*Math.sin(a[0]*.13+a[2]*.17);
    return base.map(n=>n*v);
  };
  for(let x=-EXTENT;x<EXTENT;x+=GRID) for(let z=-EXTENT;z<EXTENT;z+=GRID) {
    const a=[x,rawHeight(x,z),z],b=[x+GRID,rawHeight(x+GRID,z),z],c=[x,rawHeight(x,z+GRID),z+GRID],d=[x+GRID,rawHeight(x+GRID,z+GRID),z+GRID];
    m.triangle(a,c,b,tint(a,c,b)); m.triangle(b,c,d,tint(b,c,d));
  }
  return m.build();
}

export function createWater() {
  const m=new MeshBuilder();
  m.quad([-70000,-.5,-70000],[-70000,-.5,70000],[70000,-.5,70000],[70000,-.5,-70000],[.09,.29,.35]);
  return m.build();
}

export function createClouds() {
  const m=new MeshBuilder();
  for(let i=0;i<24;i++) {
    const a=i*2.39996, r=4500+(i%5)*1700;
    const x=Math.cos(a)*r,z=Math.sin(a)*r,y=2300+(i%4)*190;
    for(let j=0;j<4;j++) m.ellipsoid([x+j*210,y+Math.sin(j)*85,z+j*70],[330,85+(j%2)*35,180],[.78,.85,.86],5,8);
  }
  return m.build();
}

export function createPrimitives() {
  const cube=new MeshBuilder(),sphere=new MeshBuilder(),shadow=new MeshBuilder();
  cube.box([0,0,0],[1,1,1],[1,1,1]); sphere.ellipsoid([0,0,0],[1,1,1],[1,1,1],5,8);
  for(let i=0;i<32;i++) shadow.triangle([0,0,0],[Math.cos(i*TAU/32),0,Math.sin(i*TAU/32)],[Math.cos((i+1)*TAU/32),0,Math.sin((i+1)*TAU/32)],[.03,.09,.1]);
  return {cube:cube.build(),sphere:sphere.build(),shadow:shadow.build()};
}
