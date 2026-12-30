// A dhoti is drawn from the waist, gathered at the knee and tucked up
// between the thighs. The pleats are cut in bias, before the two bones
// tension the cloth. All coordinates are in head lengths.
import {group,pi,tau,sin,cos} from './armor-forge.mjs';
import {silk,regiment} from './armor-cloth-weave.mjs';

const T=globalThis.THREE;
const {abs,max,min,sqrt}=Math;
const clamp=x=>max(0,min(1,x));
function ease(x){const u=clamp(x);return u*u*(3-2*u)}
const primary=new Set(['P15','P16','P18','P20','P23','P24','P25','K13','K15','K18','K20','K21','K23']);
function dye(F,ground){
  return F.hero?silk(F,!ground):
    regiment(F,(F.K||ground?F.cloak:F.blue).color.getHex(T.SRGBColorSpace),true);
}

// Keep the textureless army palette independent of the light and shadow
// painted into the silk. Only the close model needs brocade and relief.
function loom(owner,F,name,cloth,rows,cols,at){
  const count=(rows+1)*(cols+1),uv=new Float32Array(count*2);
  const color=new Float32Array(count*3),batch=new Float32Array(count*3);
  const tone=new T.Color(cloth.tone),gilt=new T.Color(0xc19251);
  const clothRows=F.range(rows+1,(i,u)=>F.range(cols+1,(j,v)=>{
    const k=i*(cols+1)+j;
    const [x,y,z,s,t,w]=at(u,v,k);
    uv[k*2]=s;uv[k*2+1]=1-t;
    color.fill(w,3*k,3*k+3);
    (s<.034||s>.961||t>.948?gilt:tone).toArray(batch,k*3);
    return [x,y,z];
  }));
  const m=cloth.material,band=F.strip(owner,m,clothRows),g=band.geometry;
  band.name=F.id+' '+name;
  g.setAttribute('uv',new T.BufferAttribute(uv,2));
  g.setAttribute('batchColor',new T.BufferAttribute(batch,3));
  m.vertexColors=true;
  if(!m.map)m.color.set(0xffffff);
  g.setAttribute('color',m.map?new T.BufferAttribute(color,3):g.attributes.batchColor);
  return band;
}

// Interlocking folds gathered under the buckle. At each hip the upper
// edge doubles back into the belt while the bias border hangs lower.
export function girdle(hip,F){
  // Return the fabric under the seat between the two trouser legs.
  // Its rounded underside stays visible in the shade's low crouch.
  const seat=loom(hip,F,'seat',dye(F,primary.has(F.id)),15,35,(u,v)=>{
    const a=(v-.5)*tau,r=cos(1.569*u);
    const fold=.038*sin(7*a+3*u)+.024*sin(19*u+3*cos(a));
    return [(r*.721+fold*r)*sin(a),-.09-.518*sin(1.568*u)+.036*r*sin(3*a+9*u),
      (.536+fold)*r*cos(a)-.058*u,.174+.62*v,.27+.245*u,.769+fold*3.1-.16*u];
  });
  seat.material.color.multiplyScalar(.89);
  const side=F.K?-1:1;
  const fabric=dye(F,!primary.has(F.id));
  const roll=loom(hip,F,'waist sash',fabric,92,21,(u,v)=>{
    const a=tau*(u-.5),x=sin(a),z=cos(a),drop=x*x;
    const strain=sin(v*14.1+2.36*side*x+cos(a*3+v*3))+.41*sin(v*27-3*x+5*z);
    const fold=sin(pi*v)*(.043*strain+.069+.041*drop);
    const y=.091-.041*drop+.036*side*x-v*(.331+.14*drop+.047*x*z)-.024*strain;
    const deep=.621+.036*drop+.068*v+fold;
    return [(deep+.321)*x,y,deep*z,.01+.972*v,.096+.44*(1-abs(2*u-1)),.94+.115*strain-.159*v];
  });
  roll.material.color.multiplyScalar(.82);
  const mount=group(hip,[0,-.041,.659]);
  F.orb(mount,F.leather,[0,0,.002],.266,.238,.105,19);
  F.ring(mount,F.brass,[0,0,.048],.212,.027);
  F.seal(mount,[0,.007,.067],.213,F.K?'sun':'gem');
  // A single rest-to-belt transform is shared by both halves. Silks run
  // after the leg solve, so a scrubbing viewer never uses last frame's pose.
  const halves=[],rootToHip=new T.Matrix4(),legToHip=new T.Matrix4();
  F.waist={hip,halves};
  return (t,move,attack)=>{
    hip.parent.updateMatrix();hip.updateMatrix();
    rootToHip.multiplyMatrices(hip.parent.matrix,hip.matrix).invert();
    for(const half of halves){
      const {thigh}=half;
      thigh.parent.updateMatrix();
      legToHip.multiplyMatrices(rootToHip,thigh.parent.matrix).multiply(thigh.matrix);
      half.fit(legToHip.elements,t,move,attack);
    }
  };
}

// Softly fluted outer scales, anchored high and behind the side fold.
// A narrow end hangs separately from the one above as the knee rises.
function faulds(thigh,F,s){
  const {gold,brass,armor,accent,leather,thread,stud,range,strip}=F;
  const h=group(thigh,[0,-.067,0],[0,s*(F.heavy?.682:.771),0]);
  const size=F.shade?.75:F.heavy?1.09:F.type===5?.83:.94;
  // Leather padding carries the hinges down to the outside of the thigh.
  // It closes the hollow behind a raised plate on a crouching fighter.
  strip(h,leather,range(16,(_,u)=>{
    const a=sin(pi*u),w=size*(.147+.124*a);
    const depth=.428+.17*a;
    return [[-w,-1.27*u,.253],[w,-1.27*u,.253],[w,-1.27*u,depth-.064],
      [.88*w,-1.27*u,depth],[-.88*w,-1.27*u,depth],[-w,-1.27*u,depth-.064]];
  }),true,true);
  const count=F.heavy?3:2;
  for(let i=count-1;i>=0;i--){
    const crest=i===0,level=i/(count-1),length=(count===3?.566:.722)+.044*level;
    const width=(.426-.081*level)*size;
    const point=(u,v,d=0)=>{
      const q=2*v-1,arc=width*q*(.56+.423*sin(pi*(.13+u*.76))-.118*u);
      const tip=.179*abs(q)+.074*s*q+.038*sin(v*pi);
      const y=-.164-.461*i-u*length+.089*q*q+u**4*tip;
      const z=.592+.071*sin(pi*u)+.067*u-.096*level*(.244+.756*u)-.965*arc*arc
        -(crest?.119:.031)*(1-u)**4-(F.shade?.048:0)
        +.032*(1-abs(q))**5+.013*sin(u*pi);
      return [arc-.103*s*u,y,z+d];
    };
    strip(h,crest?armor:accent,range(10,(_,u)=>range(13,(_,v)=>point(u,v))));
    strip(h,leather,range(10,(_,u)=>[
      point(u,0),...range(13,(_,v)=>point(u,v,-.053)),point(u,1),
    ]));
    thread(h,gold,range(19,(_,v)=>point(1,v,.002)),.022,18);
    thread(h,brass,range(19,(_,v)=>point(.902,v,.014)),.008,18);
    for(const v of [0,1]){
      thread(h,brass,range(13,(_,u)=>point(u,v,-.013)),.025,12);
      thread(h,gold,range(13,(_,u)=>point(u,.061+.878*v,.008)),.011,12);
      stud(h,gold,point(.749,.176+.648*v,.013),.034);
    }
    thread(h,crest?gold:brass,range(9,(_,u)=>point(.142+.722*u,.5,.008)),.012,10);
  }
}

export function dhoti(thigh,F,s){
  const {hip,halves}=F.waist;
  const rows=34,cols=56,stride=cols+1,n=(rows+1)*stride;
  const cloth=dye(F,primary.has(F.id)),phase=.91*s+.47*F.type;
  const knee=F.shade?1.534:F.type===5||F.id==='P16'?1.746:1.656;
  const fullness=F.heavy?.83:F.shade?.73:F.type===5?1.13:1;
  const pin=new Float32Array(n*4);
  const suit=loom(hip,F,s<0?'right dhoti':'left dhoti',cloth,rows,cols,(u,v,k)=>{
    const a=tau*v-2.174,outer=sin(a),front=cos(a);
    const bend=sin(pi*u),lower=u**3;
    const bias=.87*sin(2*a+phase)+.56*outer+.31*cos(3*a+.31*phase);
    const path=a*9+phase-2.8*u+1.528*bend*bias+sin(4*a+1.27*u);
    // Broad hanging flutes split at the hip. Close ridges run diagonally
    // across them only where the free length bunches above the knee.
    const flutes=.047*sin(path)+.019*sin(path*2+1.032*u)+.009*sin(15*a-4.8*u);
    const cross=26*u+4.68*outer-2.4*front+1.7*sin(8*u+2*a+phase)+.3*phase;
    const gathers=.053*sin(cross)+.027*sin(2*cross-.81)+.011*cos(41*u+6*outer);
    const roll=.029*cos(42*u+.87*bias)*ease(5*u-3);
    const relief=fullness*(flutes*(1-.66*lower)+gathers*(.15+.93*u)+roll);
    const radius=.489-.131*lower-.016*u+fullness*.044*bend+(.49+.41*bend)*relief;
    const inner=max(0,-outer);
    const seat=ease(4.2*(outer*.68+front*.732-.685));
    const r=min(radius,.669-.12*seat-.11*lower)*(1-.117*inner*(1-u));
    const x=s*r*outer,y=-.094-(knee-.094)*u+.084*bend*bias
      +.052*lower*(outer-front)+.22*inner*inner*bend+.028*sin(cross)*bend;
    const z=(r+.039-.021*lower)*front-.023*bend;
    const anchor=4*k;
    pin[anchor]=s*(.472+.476*outer);
    pin[anchor+1]=-.098-.091*inner;
    pin[anchor+2]=.64*front*(1-.183*outer);
    pin[anchor+3]=ease(u*(3.52-.861*inner));
    const shade=.89+.14*bend+min(.106,3.42*relief)-.16*inner-.24*(1-u)**4;
    return [x,y,z,.125+.75*v,.061+.478*u+.461*ease((u-.78)/.22),max(.32,shade)];
  });
  suit.userData.joint=true;
  const {geometry:g}=suit;
  const local=g.attributes.position.array.slice();
  for(const a of ['position','normal'])g.attributes[a].setUsage(T.DynamicDrawUsage);
  g.boundingSphere=new T.Sphere(new T.Vector3(s*.49,-.71,0),2.44);
  thigh.updateMatrix();
  const half={thigh,fit,radius:.639*thigh.scale.x};
  halves.push(half);
  faulds(thigh,F,s);
  function fit(e,time,move,attack){
    const {position,normal}=suit.geometry.attributes,p=position.array,dir=normal.array;
    half.x=e[12];half.y=e[13];half.z=e[14];
    half.dx=-1.76*e[4];half.dy=-1.76*e[5];half.dz=-1.76*e[6];
    half.inv=1/max(.012,half.dx*half.dx+half.dy*half.dy);
    for(let i=0;i<=rows;i++){
      const u=i/rows,flex=sin(pi*u);
      const sway=flex*(.023+.033*move+.016*attack)*sin(3.24*time-6.59*u+phase);
      const swing=flex*.017*move*cos(9.58*time-4.9*u+phase);
      for(let j=0;j<=cols;j++){
        const k=i*stride+j,q=3*k,b=4*k,w=pin[b+3];
        const x=local[q]*(1+sway),y=local[q+1]+swing,z=local[q+2]*(1-.65*sway);
        const gx=e[0]*x+e[4]*y+e[8]*z+e[12];
        const gy=e[1]*x+e[5]*y+e[9]*z+e[13];
        const gz=e[2]*x+e[6]*y+e[10]*z+e[14];
        p[q]=pin[b]+(gx-pin[b])*w;
        // A high marching knee compresses the folds under the belt.
        const y0=pin[b+1]+(gy-pin[b+1])*w-(1-w)*u*1.33;
        const excess=max(0,y0+(F.shade?-.073:.153)+.243*u);
        p[q+1]=y0-excess*excess/(excess+.111);
        p[q+2]=pin[b+2]+(gz-pin[b+2])*w;
      }
    }
    // The closing vertices have different UVs but share a tangent at the
    // inseam. Recompute both sides together to avoid a vertical light leak.
    for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
      const q=3*(i*stride+j),l=j?q-3:q+3*(cols-1),r=j<cols?q+3:q-3*(cols-1);
      const a=i?q-3*stride:q,b=i<rows?q+3*stride:q;
      const x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2];
      const h=p[r]-p[l],v=p[r+1]-p[l+1],d=p[r+2]-p[l+2];
      const nx=v*z-d*y,ny=d*x-h*z,nz=h*y-v*x,scale=1/sqrt(max(1e-18,nx*nx+ny*ny+nz*nz));
      dir[q]=nx*scale;dir[q+1]=ny*scale;dir[q+2]=nz*scale;
    }
    position.needsUpdate=normal.needsUpdate=true;
  }
}

// Look along the line between hip and knee in the plane of the hanging
// apron. Only take up slack over a rising thigh, leaving the middle free.
export function apronSupport(F,x,y,z,u){
  const {halves}=F.waist;
  for(let i=0;i<halves.length;i++){
    const h=halves[i];
    const t=clamp(((x-h.x)*h.dx+(y-h.y)*h.dy)*h.inv);
    const rx=x-h.x-t*h.dx,ry=y-h.y-t*h.dy;
    const r=h.radius*(1.044-.108*t);
    const d=r*r-rx*rx-ry*ry;
    if(d<=0)continue;
    const reach=h.z+t*h.dz+sqrt(d)+.065;
    z+=max(0,reach-z)*ease(6.6*u)*ease(5.1*d);
  }
  return z;
}
