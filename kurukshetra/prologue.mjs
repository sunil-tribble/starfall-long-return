import {create, spawn, step, DT} from './sim.mjs';
import {light} from './light.mjs';
import {ground} from './ground.mjs';
import {model} from './models/index.mjs';
import {preload} from './models/cast.mjs';
import {Ranks} from './grand/field-ranks.mjs';
import {effects} from './fx.mjs';
import {particles} from './src/field/particles.mjs';
import {say, silence, mute} from './voice.mjs';
import {battleAudio} from './sound.mjs';

const T=globalThis.THREE;
const {sin,cos,PI,SQRT1_2:q}=Math;
const clamp=x=>Math.min(1,Math.max(x,0));
const lerp=(a,b,t)=>a+(b-a)*t;
const center=new T.Vector3(32,0,32);
const point=(p,f,y,l)=>new T.Vector3(p.x+q*(f+l),y,p.z+q*(l-f));
const sunDirection=new T.Vector3(-.467,.279,.84).normalize();

// Both commanders issue real orders. Camera time stretches the opening stare,
// first volley, transformation and impact across the same fixed-step battle.
const cuts=[0,2.9,5.5,8,10.7,13.3,15.2,17.3,19.8,21.3,23.7,26];
const battleTimes=[0,.44,.95,2.1,4.28,5.77,6.56,8.12,9.58,10.41,11.62,12.49];
const duration=cuts.at(-1);

function muster(){
  const s=create(0,{ai:'both',difficulty:'hard',tier:3,ore:1600});
  const actors=new Map(), leads={};
  for(const side of [0,1]){
    const sign=side?-1:1;
    s.armies[side].nextMarch=0;
    function place(n,depth,lane){
      const code='PK'[side]+String(n).padStart(2,'0');
      const p=point(center,-sign*(16+depth),0,lane);
      const u=spawn(s,code,side,p.x,p.z);
      const a={u,p,lastX:p.x,lastZ:p.z,yaw:side?-PI/4:PI*.75,move:0,shot:-10};
      actors.set(u.id,a);
      leads[code]??=a;
    }
    place(13,-1,0);
    place(16,5,0);
    for(const wing of [-1,1]){
      for(let i=1;i<=7;i++){
        place(2,0,wing*i*1.27);
        place(2,1.45,wing*(i+.5)*1.27);
        place(3,3.82,wing*i*1.27);
      }
      place(9,2.1,wing*11);
      place(9,6.2,wing*10.4);
      place(4,0,wing*13);
      place(4,2,wing*14);
      place(4,4,wing*13);
    }
  }
  s.events=[];
  return {s,actors,leads};
}

function advance({s,actors},t,fx,camera){
  while(s.time+DT<=t){
    for(const a of actors.values()){
      a.lastX=a.u.x;
      a.lastZ=a.u.z;
      a.previousYaw=a.yaw;
      a.previousMove=a.move;
    }
    step(s);
    fx.tick(s);
    audio.tick(s,camera);
    for(const a of actors.values()){
      if(a.u.form)a.ascended??=s.time;
      const dx=a.u.x-a.lastX,dz=a.u.z-a.lastZ,d=Math.hypot(dx,dz);
      a.move=lerp(a.move,clamp(d/(2*DT)),.43);
      if(d>.005)a.aim=Math.atan2(dx,dz);
    }
    for(const [id,target] of s.shots){
      const a=actors.get(id),b=actors.get(target);
      if(!a||!b)continue;
      a.shot=s.time;
      a.aim=Math.atan2(b.u.x-a.u.x,b.u.z-a.u.z);
    }
    for(const a of actors.values()){
      if(a.aim==null)continue;
      const turn=a.aim-a.yaw;
      a.yaw+=Math.atan2(sin(turn),cos(turn))*.36;
    }
  }
  const k=(t-s.time)/DT;
  for(const a of actors.values()){
    a.p.set(lerp(a.lastX,a.u.x,k),0,lerp(a.lastZ,a.u.z,k));
    a.poseYaw=lerp(a.previousYaw??a.yaw,a.yaw,k);
    a.poseMove=lerp(a.previousMove??a.move,a.move,k);
  }
}

async function army(scene,actors){
  const ranks=new Ranks(scene,actors.size), groups=new Map(), heroes={};
  const leads=[...actors.values()].filter(({u})=>u.hero).map(({u})=>u.code);
  await preload([...leads,'P17'],'near');
  function cast(code,height){
    const m=model(code,2);
    m.scale.setScalar(height/m.userData.size.y);
    scene.add(m);
    heroes[code]=m;
  }
  for(const {u} of actors.values()){
    if(u.hero){
      cast(u.code,1.97);
      continue;
    }
    const id=u.code;
    const span=({2:1.4,3:1.68,4:2.38,9:3.86})[+id.slice(1)];
    if(!groups.has(id))groups.set(id,{unit:{id,span},count:0,side:u.side,lift:0});
    groups.get(id).count++;
  }
  cast('P17',5.93);
  await ranks.prepare([...groups.values()]);
  function principals({actors,leads},t){
    for(const m of Object.values(heroes))m.visible=false;
    for(const {u,p,poseMove:move,shot,poseYaw:yaw,ascended} of actors.values()){
      if(!u.hero||u.hp<=0)continue;
      const m=heroes[u.form||u.code];
      m.visible=true;
      m.position.copy(p);
      if(u.form){
        const growth=1-.66*(1-clamp((t-ascended)/.44))**3;
        m.scale.setScalar(5.93*growth/m.userData.size.y);
      }
      const rival=leads.K16.p;
      m.rotation.y=u.form?Math.atan2(rival.x-p.x,rival.z-p.z):yaw;
      m.userData.animate(t,move,sin(PI*clamp((t-shot)/.44)),u.id*.623);
      m.updateMatrixWorld(true);
    }
  }
  function host({actors},camera,t,focus,sun){
    const focal=345/Math.tan(camera.fov*PI/360);
    ranks.begin(focal,focus,sun);
    for(const {u,p,poseMove:move,shot,poseYaw:yaw} of actors.values()){
      if(u.hero||u.hp<=0)continue;
      const rig=groups.get(u.code);
      const d=camera.position.distanceTo(p);
      const px=rig.unit.span*focal/d;
      ranks.add(rig,u.id,{x:p.x,z:p.z,base:0,yaw,pitch:0,roll:0,speed:move,
        phase:t*1.51+u.id*.271,fireAge:20*(t-shot)},0,px,t*20,false,d);
    }
    ranks.finish(true);
  }
  return {principals,host,heroes};
}

function atmosphere(scene){
  const {smoke,hot}=particles(scene);
  hot.ground=smoke.ground=()=>0;
  smoke.sun.copy(sunDirection);
  // Layered foothills hide the far edge of the tactical terrain at eye level.
  for(let layer=0;layer<3;layer++){
    const ridge=new T.PlaneGeometry(1,1,512,1),pos=ridge.attributes.position;
    const radius=49+layer*13;
    for(let i=0;i<=512;i++){
      const a=2*PI*i/512;
      const r=radius+2*cos(a*11);
      const h=2.87+layer*2.63+1.45*sin(a*19+layer)+.82*cos(a*9-layer)+.52*sin(a*81)+.28*sin(a*164);
      pos.setXYZ(i,32+r*sin(a),h,32+r*cos(a));
      pos.setXYZ(i+513,32+r*sin(a),-6,32+r*cos(a));
    }
    const hills=new T.Mesh(ridge,new T.MeshBasicMaterial({color:0x442730,side:T.DoubleSide}));
    scene.add(hills);
  }
  const clock={value:0};
  const sky=new T.Mesh(new T.SphereGeometry(175,32,24),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    uniforms:{sun:{value:sunDirection},cloud:smoke.mesh.material.uniforms.turbulence,time:clock},
    vertexShader:`
      varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 ray;
      uniform vec3 sun;
      uniform sampler2D cloud;
      uniform float time;
      void main(){
        vec3 d=normalize(ray);
        float h=max(0.,d.y);
        vec2 uv=.34*d.xz/(h+.21)+vec2(time*.005,0.);
        vec2 n=texture2D(cloud,uv).rg;
        float haze=smoothstep(.24,.68,n.x*.68+texture2D(cloud,uv*2.9+n.y*.07).r*.32);
        float g=length(d-sun);
        vec3 sky=mix(vec3(1.23,.575,.27),vec3(.033,.125,.211),smoothstep(.011,.37,h));
        sky=mix(sky,vec3(.74,.415,.28),haze*smoothstep(.015,.35,h));
        sky+=vec3(1.,.59,.2)*(.19/(g+.04)+(.45+haze)*exp(-4.*g));
        sky+=vec3(9.,7.,4.)*(1.-smoothstep(.048,.052,g));
        gl_FragColor=vec4(sky,1.);
      }`,
  }));
  sky.renderOrder=-100;
  scene.add(sky);
  return (camera,{actors},t,wall)=>{
    sky.position.copy(camera.position);
    clock.value=wall;
    smoke.count=hot.count=0;
    for(const {p,u,move,yaw,ascended} of actors.values()){
      if(u.hp<=0)continue;
      if(ascended&&t-ascended<1.42){
        // Rising flecks trace the expansion of the ten-armed form.
        const age=t-ascended;
        hot.write(p.x,1.9,p.z,7.7,9.3,0xff9c31,4.4*Math.exp(-7*age));
        for(let j=0;j<145;j++){
          const h=age-.55*(j*.733%1);
          if(h<0||h>.87)continue;
          const a=j*17.81+h*2.42,r=.65+h*2+.53*cos(j);
          const x=p.x+r*sin(a),z=p.z+r*cos(a),y=.09+7*h;
          hot.line(x,y,z,x+.041*cos(a),y+.116,z-.041*sin(a),
            .039,0xffba44,2.26*sin(h*PI/.87),9);
        }
      }
      const h=(t*.69+u.id*.629)%1,d=1.45*h+.18;
      const strength=(u.code.endsWith('09')?1:.58)*(.2+move);
      smoke.write(p.x-d*sin(yaw),.13+h*.46,p.z-d*cos(yaw),1.7+2*h,.78+1.8*h,
        0xd38345,.39*sin(PI*h)*strength,1,u.id,h,u.id+.28*h);
    }
    for(let i=0;i<46;i++){
      const a=i*24.19,r=19+9*sin(i*3.71);
      smoke.write(32+r*sin(a)+sin(wall*.23+i),1.3,32+r*cos(a),9.5,4.5,
        0xce8046,.123,1,i,(.5+.3*sin(i+wall*.24)),i);
    }
    for(let i=0;i<625;i++){
      const a=i*7.124,r=18.1*cos(i*70.2);
      const h=(i*.611+wall*.051)%1;
      const size=.018+.03*(1+sin(i*7.47));
      hot.write(32+r*sin(a)+.5*sin(wall*.73+i),h*5.4,32+r*cos(a)+sin(wall*.54+i*.13),
        size,size,0xffb754,1.23*sin(h*PI)*(.62+.37*cos(i+wall*2.4)));
    }
    hot.flush();
    smoke.flush();
  };
}

// Render linear radiance and depth together. The depth along each sun ray
// blocks the shafts behind soldiers, while the focus plane follows the actors.
function lens({renderer,scene,camera}){
  const target=new T.WebGLRenderTarget(1,1,{
    type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType,
    depthTexture:new T.DepthTexture(1,1),
  });
  const stage=new T.Scene(),screen=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const uniform={
    frame:{value:target.texture},depth:{value:target.depthTexture},sun:{value:new T.Vector3()},
    focus:{value:1},aspect:{value:1},time:{value:0},flare:{value:0},clip:{value:camera.near},
  };
  const film=new T.ShaderMaterial({
    uniforms:uniform,
    vertexShader:`
      varying vec2 p;
      void main(){p=uv;gl_Position=vec4(position.xy,0.,1.);}
    `,
    fragmentShader:`
      varying vec2 p;
      uniform sampler2D frame,depth;
      uniform float focus,time,aspect,flare,clip;
      uniform vec3 sun;
      float grain(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.005837))));}
      void main(){
        vec2 shape=vec2(1./aspect,1.);
        float noise=grain(gl_FragCoord.xy+fract(time)*13.);
        float d=clip/(1.00028-texture2D(depth,p).x);
        float blur=min(1.,max(0.,abs(1.-focus/d)-.066)*1.62);
        vec3 base=texture2D(frame,p).rgb,col=base,shine=vec3(0.);
        vec2 spiral=vec2(cos(noise*6.28),sin(noise*6.28));
        for(int i=0;i<12;i++){
          spiral=mat2(-.737,-.675,.675,-.737)*spiral;
          vec2 v=shape*spiral*sqrt((float(i)+.5)/12.);
          col+=texture2D(frame,p+v*blur*.0115*min(1.,2.3/focus)).rgb;
          shine+=max(vec3(0.),texture2D(frame,p+v*vec2(.042,.021)).rgb-.93);
        }
        col=col/13.+shine*.019;
        if(sun.z>0.){
          vec2 delta=sun.xy-p;
          float lengthToSun=length(delta/shape);
          float shafts=0.;
          for(int i=0;i<23;i++){
            float weight=(float(i)+noise)*.034;
            vec2 v=p+delta*weight;
            float open=smoothstep(.994,.9999,texture2D(depth,v).x);
            shafts+=open*(1.-weight);
          }
          float streak=exp(-min(80.,abs(delta.y)*85.+abs(delta.x)*3.7));
          col+=vec3(1.,.53,.18)*sun.z*shafts*(.038*exp(-2.9*lengthToSun)+streak*.026);
        }
        float edge=dot(p-.5,p-.5);
        col*=.94-1.*edge;
        col=mix(vec3(dot(col,vec3(.26,.65,.09))),col,1.115);
        col+=vec3(.002,.008,.014)*exp(-4.*col.g)+vec3(2.,1.3,.71)*flare;
        gl_FragColor=vec4(max(col,vec3(0.)),1.);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
        gl_FragColor.rgb+=(noise-.5)*.027;
      }
    `,
  });
  stage.add(new T.Mesh(new T.PlaneGeometry(2,2),film));
  const viewport=new T.Vector2();
  return (time,focus,flare)=>{
    renderer.getDrawingBufferSize(viewport);
    const scale=Math.min(1,Math.sqrt(1850000/(viewport.x*viewport.y)));
    target.setSize(Math.round(viewport.x*scale),Math.round(viewport.y*scale));
    renderer.setRenderTarget(target);
    renderer.render(scene,camera);
    renderer.setRenderTarget(null);
    const sun=uniform.sun.value;
    sun.copy(sunDirection).transformDirection(camera.matrixWorldInverse);
    const facing=-sun.z;
    sun.applyMatrix4(camera.projectionMatrix).multiplyScalar(.5).addScalar(.5);
    sun.z=clamp((facing-.67)*4);
    uniform.aspect.value=camera.aspect;
    uniform.time.value=time;
    uniform.focus.value=focus;
    uniform.flare.value=flare;
    renderer.render(stage,screen);
  };
}

function photograph(scene,camera,sun){
  camera.near=.066;
  scene.fog.color.setHex(0xd39366);
  scene.fog.density=.022;
  sun.intensity=3.97;
  sun.color.setHex(0xffcf91);
  const fill=new T.DirectionalLight(0xb0d8ff,1.28);
  fill.position.set(.94,.77,-.4);
  const fire=new T.PointLight(0xff5b12,0,12);
  scene.add(fill,fire);
  return ({leads,s},heroes,shot,u,t)=>{
    let eye,look,fov,roll=0,focus;
    const aim=(p,from,to,degrees)=>{
      eye=point(p,...from);
      look=point(p,...to);
      fov=degrees;
    };
    const p=leads.P16.p,k=leads.K16.p;
    if(shot===0||shot===1){
      const code=shot?'K13':'P13',sign=shot?-1:1;
      const head=heroes[code].getObjectByName(code+' head');
      const face=head.getWorldPosition(new T.Vector3());
      face.y+=.089;
      const d=shot?1.75-.52*u:1.28+.75*u;
      const side=shot?.59-.64*u:-.17-.28*u;
      aim(face,[sign*d,face.y-.14-.15*u,side*d],[0,face.y-(shot?.041:.115)-u*.075,0],shot?29:28);
      focus=eye.distanceTo(face)-.062;
    }else if(shot===2){
      aim(center,[-13+19*u,17-7*u,-26+6*u],[0,.14,0],45);
      roll=.038-.072*u;
    }else if(shot===3){
      aim(leads.P04.p,[3.6-3.4*u,.35+.31*u,-2.33],[.15,.95,0],36);
      roll=-.042;
    }else if(shot===4){
      aim(center,[-3+5.5*u,3.3+1.8*u,-14+4*u],[0,.86,.9],37);
    }else if(shot===5){
      aim(k,[-2.3+.6*u,1.14,.7-1.1*u],[0,1.446+.086*u,0],34);
      roll=.072-.15*u;
    }else if(shot===6){
      aim(center,[2-3*u,3.14-1.3*u,-7.2],[-1.4,1.16,-.3],43);
    }else if(shot===7){
      aim(p,[8.1-1.8*u,2.18,-.46-1.67*u],[0,2.66+.38*u,.2],50);
      roll=.09*(1-u);
    }else if(shot===8){
      aim(center,[3+5*u,7.3+4*u,8+3*u],[-2.6,1.2,.6],45);
    }else if(shot===9){
      const face=heroes.P17.getObjectByName('P16 head').getWorldPosition(new T.Vector3());
      aim(face,[5.6-2.3*u,face.y-.85,1.5+u],[0,face.y-.39,.21],38);
      focus=eye.distanceTo(face)-.19;
    }else{
      aim(p,[8.2+1.3*u,3.15-.71*u,1.32+1.97*u],[0,2.06,.6],37);
    }
    const shock=s.time>=9.75?Math.exp(-5*(s.time-9.75)):0;
    const shake=shock*.32+(shot===3?.034:shot===6?.024:.0018);
    eye.y+=shake*sin(t*51);
    eye.x+=shake*sin(t*38);
    camera.position.copy(eye);
    camera.lookAt(look);
    camera.rotateZ(roll+shake*.34*cos(t*47));
    const width=(shot===2||shot===4)?1.77:1.09;
    camera.fov=2*Math.atan(Math.tan(fov*PI/360)*Math.max(1,width/camera.aspect))*180/PI;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    const span=shot<=1||shot===5?4.7:17;
    Object.assign(sun.shadow.camera,{left:-span,right:span,top:span,bottom:-span});
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.normalBias=span*.00075;
    sun.target.position.copy(look);
    sun.position.copy(look).addScaledVector(sunDirection,48);
    fire.position.copy(point(center,-2.6,2,.6));
    fire.intensity=shock*85+(s.time>5.75&&s.time<9.75?1+.5*sin(t*11):0);
    return [focus??eye.distanceTo(look),shock*.69];
  };
}

const audio=battleAudio();
const $=s=>document.querySelector(s);
const canvas=$('canvas'),play=$('#play'),pause=$('#pause'),sound=$('#sound');
let audible=localStorage.getItem('astra.sound')!=='off';
function volume(){
  sound.classList.toggle('off',!audible);
  sound.setAttribute('aria-pressed',audible);
  mute(!audible);
  audio.set(audible&&document.body.dataset.state==='playing');
}
volume();
sound.onclick=()=>{
  audible=!audible;
  localStorage.setItem('astra.sound',audible?'on':'off');
  volume();
};

async function prologue(){
  const rig=light(canvas);
  const {scene,camera,sun}=rig;
  const wind=ground(scene);
  let battle=muster();
  const fx=effects(scene),dust=atmosphere(scene);
  const photographShot=photograph(scene,camera,sun);
  const render=lens(rig);
  const cast=await army(scene,battle.actors);
  const cues=[[2.9,'attack'],[5.5,'hero'],[6.58,'charge'],[8.12,'impact'],[8.89,'move'],
    [9.4,'impact'],[10.1,'move'],[10.75,'assault'],[13.3,'skill'],[15.21,'impact'],
    [17.48,'ultimate'],[20.11,'blast'],[21.45,'hero'],[23.75,'victory']];
  let state='opening',movie=0,last=0,wall=0;
  function draw(t){
    const shot=cuts.findLastIndex(c=>t>=c&&c<duration);
    const u=(t-cuts[shot])/(cuts[shot+1]-cuts[shot]);
    const clock=lerp(battleTimes[shot],battleTimes[shot+1],u);
    const speed=(battleTimes[shot+1]-battleTimes[shot])/(cuts[shot+1]-cuts[shot]);
    advance(battle,clock,fx,camera);
    const rest=state==='opening'||state==='end'?sin(wall*.65)*.19:0;
    cast.principals(battle,clock+rest);
    const [focus,flare]=photographShot(battle,cast.heroes,shot,u,t);
    cast.host(battle,camera,clock,focus,sun);
    wind(wall);
    dust(camera,battle,clock,wall);
    fx.frame(battle.s,clock,camera);
    render(wall,focus,flare);
    if(state==='playing')audio.frame(battle.s,camera,true,Math.max(.5,speed));
  }
  function change(next){
    state=document.body.dataset.state=next;
    volume();
    pause.textContent=state==='playing'?'Ⅱ':'▶';
    const action=state==='playing'?'Pause':'Resume';
    pause.title=action+' (Space)';
    pause.setAttribute('aria-label',action);
  }
  function start(){
    if(state==='end'){
      battle=muster();
      fx.tick(battle.s);
    }
    movie=last=wall=0;
    change('playing');
    say('start',0);
    audio.cue('start');
  }
  function toggle(){
    const video=$('#saarthi.on video');
    if(state==='playing'){
      change('paused');
      video?.pause();
    }else if(state==='paused'){
      change('playing');
      last=0;
      if(video&&!video.ended)video.play().catch(silence);
    }
  }
  function frame(now){
    const dt=last?Math.min(.28,(now-last)*.001):0;
    last=now;
    if(state==='playing'){
      const previous=movie;
      movie=wall=Math.min(duration,movie+dt);
      for(const [at,key] of cues){
        if(previous>=at||movie<at)continue;
        if(key==='charge')say(key,0);
        audio.cue(key);
      }
      draw(movie);
      $('#time').textContent='0:'+String(Math.floor(movie)).padStart(2,'0');
      $('#track div').style.transform='scaleX('+movie/duration+')';
      if(movie===duration){
        silence();
        change('end');
        $('.eyebrow span').textContent='Day one';
        $('h1').textContent='Kurukshetra';
      }
    }else if(state==='opening'||state==='end'){
      wall+=dt;
      draw(movie);
    }
    requestAnimationFrame(frame);
  }
  play.onclick=$('.replay').onclick=start;
  pause.onclick=canvas.onclick=toggle;
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape')$('#skip').click();
    if(event.code!=='Space'||event.target.matches('button:focus-visible,a:focus-visible'))return;
    event.preventDefault();
    if(state==='opening')start(); else toggle();
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='playing')toggle();});
  window.addEventListener('pagehide',()=>{silence();audio.set(false);});
  window.addEventListener('resize',()=>{if(state==='paused')draw(movie);});
  draw(0);
  play.textContent='▶  Play prologue';
  play.disabled=false;
  requestAnimationFrame(frame);
}
prologue().catch(error=>{
  console.error(error);
  play.textContent='3D playback unavailable';
});
