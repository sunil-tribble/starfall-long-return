// All dimensions are in caster head lengths. Shared profiles keep the
// silhouette of the cut metal even in the two untextured field batches.
import { group, tau, sin, cos, sides } from './armor-forge.mjs';

export const zero = [0, 0, 0];
export const flat = [Math.PI / 2, 0, 0];
export function joint(parent, name, at, angles) {
  const node = group(parent, at, angles, true);
  node.name = name;
  return node;
}

export function stock(sample, color, brightness = 0) {
  const metal = sample.clone();
  metal.color.set(color);
  metal.emissive.set(brightness ? color : 0);
  metal.emissiveIntensity = brightness;
  if (brightness) metal.metalness = .15;
  return metal;
}

// Each rib is a succession of [height, depth, half-width, crown, drift]
// sections. The polished arris, inset face and raised centre share a
// curved outline. A closed back keeps the profile legible in silhouette.
export function rib(parent, f, metal, sections, thick = .048) {
  const section = f.high
    ? [[-.92,-1],[-1,-.32],[-1,0],[-.917,.16],[-.776,.21],[-.664,.104],
        [-.45,.48],[-.129,.927],[0,1],[.129,.927],[.45,.48],[.664,.104],
        [.776,.21],[.917,.16],[1,0],[1,-.32],[.92,-1]]
    : f.mid ? [[-1,-.84],[-1,0],[-.69,.21],[0,1],[.69,.21],[1,0],[1,-.84]]
      : [[-1,0],[0,1],[1,0],[0,-1]];
  const rows = sections.map(([y,z,w,d,dx=0]) => section.map(([a,b]) =>
    [dx+a*w,y,z+b*(b<0?Math.min(thick,1.37*w):d)]));
  const piece = f.strip(parent, metal, rows, true, true);
  if (f.high) {
    piece.userData.course = section.length;
    piece.userData.rims = [34,92,212,229,133,11,126,177,239,177,126,11,133,229,212,92,34];
  }
  return piece;
}

export function fillet(parent, f, metal, sections, width, offset = 1) {
  for (const s of sides) f.thread(parent, metal, sections.map(([y,z,w,d,dx=0]) =>
    [dx + s*w*offset, y, z+d*(offset>.95?.06:.195)]), width, f.n(18,7,3));
}

// Cast the race as a single piece with two rolled shoulders. The piercing
// pattern is laid onto both faces so it reads from beneath a falling dart.
export function race(parent, f, radius, width, count, body, stone, gleam, motifs = true) {
  const { n, high, mid, gold, brass, light, ring, rod, strip, range, stud } = f;
  const d = .5*width, k = n(152,68,36);
  const rim = high ? [[-.85,.31],[-.94,.41],[-1,.22],[-1,-.22],[-.94,-.41],[-.85,-.31],
    [.85,-.31],[.94,-.41],[1,-.22],[1,.22],[.94,.41],[.85,.31],[-.85,.31]] :
    [[-1,.31],[-1,-.31],[1,-.31],[1,.31],[-1,.31]];
  strip(parent,body,rim.map(([r,z])=>range(k,i=>
    [(radius+d*r)*sin(i*tau/k),(radius+d*r)*cos(i*tau/k),z*d])),true);
  for(const s of sides) {
    ring(parent,gold,zero,radius+.944*d*s,d*.15,zero,k);
    if(mid) ring(parent,gleam,zero,radius+(s<0?-1:1)*d,d*.109,zero,k);
    if(high)for(const face of sides)ring(parent,light,[0,0,face*d*.338],radius+s*.779*d,d*.044,zero,k);
  }
  if(!mid||!motifs)return;
  for(let i=0;i<count;i++) {
    const radial=group(parent,zero,[0,0,i*tau/count]);
    const w = Math.PI*radius/count;
    for(const s of high?sides:[1]) {
      const z=d*.337*s;
      if(high) {
        for(const t of sides) {
          const line=range(10,(_,u)=>[(u*2-1)*w,radius+t*d*.596*sin(Math.PI*u)**2,z+.017*s*sin(tau*u)]);
          f.thread(radial,t>0?gold:brass,line,Math.max(.007,.076*d),9);
        }
      }else{
        rod(radial,gold,[-w,radius,z],[0,radius+d*.622,z],.021,.016,4);
        rod(radial,gold,[0,radius+d*.622,z],[w,radius,z],.016,.021,4);
      }
      if(i%3===0) {
        rod(radial,gold,[0,radius,0],[0,radius,z*1.33],d*.69,d*.588,8);
        stud(radial,stone,[0,radius,z*1.54],d*.401);
      }else if(high) {
        f.panel(radial,i%2?light:brass,[[-.62*w,radius,z],[0,radius-d*.287,z],
          [.62*w,radius,z],[0,radius+d*.287,z]],d*.099,d*.099);
      }
    }
    if(i%3===0) {
      rod(radial,brass,[0,radius+.71*d,0],[0,radius+1.22*d,0],d*.683,d*.53,7);
      rod(radial,gleam,[0,radius+1.22*d,0],[0,radius+1.32*d,0],d*.39,d*.31,7);
    }
  }
}

// A setting with a pierced sunburst. Smaller signets omit the outer rays.
export function setting(g, f, at, r, rays = true) {
  const p=group(g,at);
  const miniature=r<.138;
  p.scale.setScalar(r);
  const {n,ring,orb,gold,light,brass,lens,energy,iron,mid,high} = f;
  orb(p,brass,zero,1.1,1.1,.416,n(miniature?13:28,10,6));
  ring(p,gold,[0,0,.24],.952,.104,zero,n(miniature?22:48,14,9));
  orb(p,iron,[0,0,.296],.88,.88,.162,n(miniature?11:24,9,6));
  if(high) {
    ring(p,light,[0,0,.394],.876,.031,zero,miniature?19:42);
    ring(p,brass,[0,0,.436],.659,.075,zero,miniature?21:42);
    f.rosette(p,[0,0,.43],.607);
    for(let j=0;j<16;j++){
      const a=j*tau/16;
      f.stud(p,j%2?light:gold,[.775*sin(a),.775*cos(a),.463],.073);
    }
  }else orb(p,lens,[0,0,.38],.717,.717,.359,n(11,10,5));
  if(rays&&mid)for(let j=0;j<12;j++){
    const h=group(p,zero,[0,0,j*tau/12]);
    const tall=j%3===0;
    rib(h,f,tall?gold:brass,[[.805,.125,.023,.06],[1.12,.04,.233,.171],
      [1.46,-.029,.167,.12],[tall?1.98:1.678,-.122,.012,.012]]);
    if(high)f.stud(h,tall?energy:light,[0,1.25,.144],.088);
  }
  return p;
}
