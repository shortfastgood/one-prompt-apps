import { AIRCRAFT } from './aircraft.js';
import { add, sub, scale, normalize, axes, transform, multiply, perspective, lookAt, identity, lerp, project, RAD } from './math.js';
import { createAircraft, createPropeller, createTerrain, createWater, createClouds, createPrimitives, terrainHeight } from './geometry.js';

const VERTEX = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPosition;
layout(location=1) in vec3 aNormal;
layout(location=2) in vec3 aColor;
uniform mat4 uModel;
uniform mat4 uVP;
out vec3 vPosition;
out vec3 vNormal;
out vec3 vColor;
void main(){
  vec4 world=uModel*vec4(aPosition,1.0);
  vPosition=world.xyz;
  vNormal=normalize(transpose(inverse(mat3(uModel)))*aNormal);
  vColor=aColor;
  gl_Position=uVP*world;
}`;
const FRAGMENT = `#version 300 es
precision highp float;
in vec3 vPosition;
in vec3 vNormal;
in vec3 vColor;
uniform vec3 uEye;
uniform vec3 uTint;
uniform float uAlpha;
uniform float uTime;
uniform int uMaterial;
out vec4 outColor;
void main(){
  vec3 n=normalize(vNormal);
  vec3 sun=normalize(vec3(-0.7,0.65,-0.45));
  float diffuse=max(dot(n,sun),0.0);
  vec3 col=vColor*uTint*(vec3(0.36,0.45,0.51)+diffuse*vec3(0.88,0.81,0.64));
  if(uMaterial==1){
    vec2 p=vPosition.xz;
    float wave=sin(p.x*0.025+uTime*0.8)*cos(p.y*0.032-uTime*0.4);
    n=normalize(vec3(sin(p.y*0.021+uTime)*0.08,1.0,cos(p.x*0.025-uTime)*0.08));
    vec3 view=normalize(uEye-vPosition);
    float spec=pow(max(dot(n,normalize(sun+view)),0.0),130.0);
    float fresnel=pow(1.0-max(dot(n,view),0.0),3.0);
    col=mix(vec3(0.055,0.20,0.25),vec3(0.26,0.44,0.48),fresnel)+wave*0.015+spec*vec3(1.0,0.80,0.49)*0.65;
  }
  if(uMaterial==2) col=vColor*uTint;
  float fog=1.0-exp(-length(uEye-vPosition)*0.000075);
  vec3 haze=vec3(0.53,0.66,0.69);
  col=mix(col,haze,clamp(fog,0.0,0.95));
  col=pow(max(col,vec3(0.0)),vec3(0.94));
  outColor=vec4(col,uAlpha);
}`;
const SKY_VERTEX = `#version 300 es
out vec2 uv;
void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));uv=p;gl_Position=vec4(p*2.0-1.0,1.0,1.0);}`;
const SKY_FRAGMENT = `#version 300 es
precision highp float;
in vec2 uv;
uniform vec3 uForward;
uniform vec3 uRight;
uniform vec3 uUp;
uniform float uAspect;
uniform float uFov;
uniform vec2 uOffset;
out vec4 outColor;
void main(){
  vec2 p=uv*2.0-1.0+uOffset;
  vec3 ray=normalize(uForward+uRight*p.x*uAspect*uFov+uUp*p.y*uFov);
  float h=clamp(ray.y,0.0,1.0);
  vec3 color=mix(vec3(0.63,0.74,0.75),vec3(0.14,0.34,0.44),pow(h,0.55));
  color=mix(vec3(0.32,0.47,0.51),color,smoothstep(-0.5,0.02,ray.y));
  vec3 sun=normalize(vec3(-0.7,0.28,-0.45));
  float d=max(dot(ray,sun),0.0);
  color+=vec3(0.34,0.24,0.11)*pow(d,12.0)+vec3(0.8,0.59,0.3)*pow(d,700.0);
  outColor=vec4(color,1.0);
}`;

function program(gl, vertex, fragment) {
  const compile=(type,source)=>{
    const shader=gl.createShader(type); gl.shaderSource(shader,source); gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) { const info=gl.getShaderInfoLog(shader); gl.deleteShader(shader); throw new Error(`Graphics shader: ${info}`); }
    return shader;
  };
  const vs=compile(gl.VERTEX_SHADER,vertex),fs=compile(gl.FRAGMENT_SHADER,fragment),p=gl.createProgram();
  gl.attachShader(p,vs);gl.attachShader(p,fs);gl.linkProgram(p);gl.deleteShader(vs);gl.deleteShader(fs);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS)) throw new Error(`Graphics program: ${gl.getProgramInfoLog(p)}`);
  return p;
}

export class Renderer {
  constructor(canvas) {
    this.canvas=canvas;
    const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'high-performance'});
    if(!gl) throw new Error('This browser could not create a WebGL 2 graphics context.');
    this.gl=gl;this.program=program(gl,VERTEX,FRAGMENT);this.skyProgram=program(gl,SKY_VERTEX,SKY_FRAGMENT);
    this.uniforms=Object.fromEntries(['uModel','uVP','uEye','uTint','uAlpha','uTime','uMaterial'].map(key=>[key,gl.getUniformLocation(this.program,key)]));
    this.skyUniforms=Object.fromEntries(['uForward','uRight','uUp','uAspect','uFov','uOffset'].map(key=>[key,gl.getUniformLocation(this.skyProgram,key)]));
    this.meshes={};
    for(const aircraft of AIRCRAFT) this.meshes[aircraft.id]=this.upload(createAircraft(aircraft));
    this.meshes.propeller=this.upload(createPropeller());
    this.meshes.terrain=this.upload(createTerrain());this.meshes.water=this.upload(createWater());this.meshes.clouds=this.upload(createClouds());
    for(const [name,data] of Object.entries(createPrimitives())) this.meshes[name]=this.upload(data);
    this.eye=[0,0,0];this.target=[0,0,-1];this.cameraReady=false;this.vp=identity();
    this.reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
    gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  }

  upload(data) {
    const gl=this.gl,vao=gl.createVertexArray(),vbo=gl.createBuffer(),ibo=gl.createBuffer();
    gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bufferData(gl.ARRAY_BUFFER,data.vertices,gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ibo);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,data.indices,gl.STATIC_DRAW);
    for(let i=0;i<3;i++) {gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,36,i*12);}
    gl.bindVertexArray(null);
    return {vao,vbo,ibo,count:data.indices.length};
  }

  draw(name,model=identity(),tint=[1,1,1],alpha=1,material=0) {
    const gl=this.gl,u=this.uniforms,mesh=this.meshes[name];
    gl.uniformMatrix4fv(u.uModel,false,model);gl.uniform3fv(u.uTint,tint);gl.uniform1f(u.uAlpha,alpha);gl.uniform1i(u.uMaterial,material);
    gl.bindVertexArray(mesh.vao);gl.drawElements(gl.TRIANGLES,mesh.count,gl.UNSIGNED_INT,0);
  }

  resize() {
    const dpr=Math.min(devicePixelRatio||1,1.75),w=Math.round(this.canvas.clientWidth*dpr),h=Math.round(this.canvas.clientHeight*dpr);
    if(this.canvas.width!==w||this.canvas.height!==h) {this.canvas.width=w;this.canvas.height=h;}
    this.gl.viewport(0,0,w,h);
    return w/Math.max(1,h);
  }

  aircraft(aircraft,time,preview=false) {
    const {position,yaw,pitch,roll,config}=aircraft;
    const model=transform(position,yaw,pitch,roll);
    this.draw(config.id,model,aircraft.team==='enemy'?[1.08,.8,.74]:[1,1,1]);
    if(config.id==='peregrine') this.draw('propeller',multiply(model,transform([0,0,-6.9],0,0,preview&&this.reducedMotion?0:-time*55)));
    else if(!preview || !this.reducedMotion) {
      const z=config.id==='kestrel'?9.9:6.8,off=config.id==='kestrel' ? .65 : 1.9,up=config.id==='kestrel'?0:1.25;
      for(const sign of [-1,1]) {
        const glow=transform([off*sign,up,z+1.5],0,0,0,[.4,.4,1.6+Math.sin(time*35)*.2]);
        this.draw('sphere',multiply(model,glow),[.38,.7,1],.85,2);
      }
    }
  }

  render(state,selected,time,dt) {
    const aspect=this.resize(),gl=this.gl,preview=state.phase==='hangar';
    const narrow=this.canvas.clientWidth<720;
    let subject;
    if(preview) {
      const rotation=this.reducedMotion ? .55 : .55+time*.095;
      subject={config:selected,position:[0,950,700],yaw:rotation,pitch:.045,roll:-.06,team:'player'};
      this.eye=[40,967,744];this.target=[0,950,700];this.cameraReady=false;
    } else {
      subject=state.player;
      const {forward}=axes(subject.yaw,subject.pitch);
      const wanted=add(sub(subject.position,scale(forward,61)),[0,19,0]);
      wanted[1]=Math.max(terrainHeight(wanted[0],wanted[2])+10,wanted[1]);
      const target=add(subject.position,scale(forward,85));
      const smoothing=this.cameraReady?1-Math.exp(-dt*6):1;
      this.eye=this.eye.map((v,i)=>lerp(v,wanted[i],smoothing));this.target=this.target.map((v,i)=>lerp(v,target[i],smoothing));this.cameraReady=true;
    }
    const fov=(preview?39:66)*RAD;
    const projection=perspective(fov,aspect,1,95000);
    projection[8]=preview&&!narrow ? .43 : 0;
    projection[9]=preview ? (narrow ? .12 : .25) : 0;
    const view=lookAt(this.eye,this.target);this.vp=multiply(projection,view);
    gl.clearColor(.4,.6,.66,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.DEPTH_TEST);gl.depthMask(false);gl.useProgram(this.skyProgram);gl.bindVertexArray(null);
    const su=this.skyUniforms;
    gl.uniform3fv(su.uForward,normalize(sub(this.target,this.eye)));
    gl.uniform3fv(su.uRight,[view[0],view[4],view[8]]);gl.uniform3fv(su.uUp,[view[1],view[5],view[9]]);
    gl.uniform1f(su.uAspect,aspect);gl.uniform1f(su.uFov,Math.tan(fov/2));gl.uniform2f(su.uOffset,projection[8],projection[9]);
    gl.drawArrays(gl.TRIANGLES,0,3);gl.depthMask(true);gl.enable(gl.DEPTH_TEST);
    gl.useProgram(this.program);const u=this.uniforms;
    gl.uniformMatrix4fv(u.uVP,false,this.vp);gl.uniform3fv(u.uEye,this.eye);gl.uniform1f(u.uTime,time);
    this.draw('water',transform([this.eye[0],0,this.eye[2]]),[1,1,1],1,1);
    this.draw('terrain');this.draw('clouds');
    const aircraft=preview?[subject]:[...state.enemies,subject];
    gl.depthMask(false);
    for(const a of aircraft) {
      const h=terrainHeight(a.position[0],a.position[2]);
      const height=a.position[1]-h;
      if(height<1800) this.draw('shadow',transform([a.position[0]+height*.25,h+1.3,a.position[2]+height*.15],a.yaw,0,0,[a.config.span*.7,1,a.config.length*.6]),[1,1,1],Math.max(0,.2-height/10000),2);
    }
    gl.depthMask(true);
    for(const a of aircraft) this.aircraft(a,time,preview);
    if(!preview) {
      gl.depthMask(false);
      for(const p of state.particles) {
        const progress=p.life/p.maxLife, s=p.size*(p.kind==='smoke'?1+(1-progress)*2:progress);
        this.draw('sphere',transform(p.position,0,0,0,s),p.color,progress*(p.kind==='smoke' ? .34 : .85),p.kind==='smoke'?0:2);
      }
      for(const b of state.bullets) {
        const direction=normalize(b.velocity),yaw=Math.atan2(direction[0],-direction[2]),pitch=Math.asin(direction[1]);
        this.draw('cube',transform(b.position,yaw,pitch,0,[.42,.42,Math.min(32,b.speed*.028)]),b.team==='player'?[.82,1,.46]:[1,.31,.12],1,2);
      }
      gl.depthMask(true);
    }
    gl.bindVertexArray(null);
  }

  project(position) {return project(position,this.vp,this.canvas.clientWidth,this.canvas.clientHeight);}

  dispose() {
    const gl=this.gl;
    for(const m of Object.values(this.meshes)) {gl.deleteVertexArray(m.vao);gl.deleteBuffer(m.vbo);gl.deleteBuffer(m.ibo);}
    gl.deleteProgram(this.program);gl.deleteProgram(this.skyProgram);
  }
}
