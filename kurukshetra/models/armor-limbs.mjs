import {ease} from './armor-casts.mjs';
import {plant,heroStride} from './armor-motion.mjs';
import {march} from './troop-motion.mjs';
import {group,pi,vec} from './armor-forge.mjs';
import {hipGuard} from './armor-drapery.mjs';
import {legPlates} from './armor-livery.mjs';
import {boot} from './armor-limb-boots.mjs';
import {armPlates,shinPlates,cuisse} from './armor-guards.mjs';
import {armSize,armlet} from './armor-frame.mjs';
import {upperArm,fingers} from './armor-anatomy.mjs';
const T=globalThis.THREE;

// Both knees and elbows use a two-link solve. The bend direction, projected
// onto the plane normal to the target, chooses the physical elbow or knee.
export function chain(parent,a,b,guardName){
  const upper=group(parent,undefined,undefined,true), lower=group(parent,undefined,undefined,true);
  // The cap bears on the hinge pin. Its parent stays on the proximal
  // bone so pronation after the solve can only turn the forearm.
  const guard=guardName?group(upper,[0,-a,0],undefined,true):null;
  if(guard)guard.name=guardName;
  const plane=new T.Vector3(), delta=new T.Vector3(), bend=new T.Vector3();
  const x=new T.Vector3(), y=new T.Vector3(), z=new T.Vector3(), basis=new T.Matrix4();
  function segment(node,root,end,span){
    node.position.copy(root);
    y.subVectors(root,end); node.scale.y=y.length()/span; y.normalize();
    x.crossVectors(y,plane).normalize();
    z.crossVectors(x,y);
    node.quaternion.setFromRotationMatrix(basis.makeBasis(x,y,z));
  }
  function pose(root,tip,side){
    delta.subVectors(tip,root);
    const d=delta.length(), along=(d*d+a*a-b*b)/(2*d);
    delta.normalize();
    plane.copy(side).addScaledVector(delta,-side.dot(delta)).normalize();
    bend.copy(root).addScaledVector(delta,along).addScaledVector(plane,Math.sqrt(Math.max(.003,a*a-along*along)));
    segment(upper,root,bend,a);
    segment(lower,bend,tip,b);
    if(guard)guard.rotation.x=.5*upper.quaternion.angleTo(lower.quaternion);
  }
  return {upper,lower,pose,guard};
}

export function leg(root,s,F){
  const {mid,high,shade,heavy,dark,shell}=F;
  const {upper,lower,pose,guard}=chain(root,1.84,1.826,mid&&'Knee guard');
  const foot=group(root,undefined,undefined,true);
  foot.userData.sole=true;
  let instep;
  const thigh=group(upper,[0,0,0],[0,s*.093,0]);
  const greave=group(lower,[0,0,0],[0,s*.043,0]);
  const fitted=high||F.type===13;
  const thick=fitted?.875*F.bulk:F.device?1+.91*(F.bulk-1):heavy?1.197:shade?.902:1.044;
  thigh.scale.x=thigh.scale.z=greave.scale.x=greave.scale.z=thick;
  if(F.bare){}
  else if(high)cuisse(thigh,s,F);
  else{
    shell(thigh,dark,[[-1.843,.248,.237],[-1.382,.315,.341],[-.942,.397,.42,-.043],
      [-.516,.447,.472,-.041],[-.211,.442,.411],[.059,.366,.34]],mid?10:6,([x,y,z],u,v)=>{
      const outer=u*s, quad=Math.exp(-(((y+.964-.276*outer)/.491)**2));
      const belly=.029*quad+.05*Math.max(0,-outer)*Math.exp(-(((y+1.431)/.219)**2));
      return [x+u*belly,y,z+v*belly];
    });
    shell(thigh,F.armor,[[-1.54,.321,.35,0,0,.113],[-1.131,.386,.418,-.041],[-.517,.466,.491,-.047]]);
    if(mid)shell(thigh,F.accent,[[-1.447,.354,.393,0,0,.121],[-1.334,.372,.402,0,0,.113]]);
  }
  if(!F.bare){
    if(!F.hero)legPlates(thigh,greave,foot,s,F);
    else hipGuard(thigh,F,s);
    if(guard)guard.scale.x=guard.scale.z=thick;
    shinPlates(greave,s,F,guard);
    if(fitted)foot.scale.x=.863*(F.type===13?1:1+.62*(F.bulk-1));
    instep=boot(foot,s,F);
  }
  const hip=vec([s*(heavy?.504:.453),0,0]), front=vec([s*(F.archer?.83:.594),0,1]);
  const solve=(height,phase,move,attack,offset=null,step=0,fall=0,cast=0,motion)=>{
    hip.y=height;
    hip.x=s*(heavy?.504:.453)+(offset?.x??0);
    hip.z=offset?.z??0;
    if(!F.hero){
      march(F,s,foot,front,phase,move,attack,motion?.prepare??0,motion?.rankStyle);
    }else{
      heroStride(F,s,foot,phase,move,attack);
      const fold=ease(.328,.838,fall);
      front.set(s*(F.archer?.83:.594)*(1-.64*move),fold*(s<0?1.481:.512),1);
      if(fold){
        foot.rotation.x-=fold*(s<0?.461:1.191);
        foot.rotation.y+=fold*s*.431;
        foot.position.y+=fold*.181;
        foot.position.x+=s*fold*(s<0?.587:.181);
      }
      plant(F,s,foot,front,hip,cast,step,fall,motion);
    }
    pose(hip,foot.position,front);
    instep?.(lower);
  };
  return Object.assign(solve,{thigh:upper,shin:lower,foot});
}

function glove(g,s,open,F){
  const {hero,K,n,mid,heavy,armor,skin,dark,iron,brass,gold,energy,
    orb,rod,panel,horn}=F;
  const h=group(g);
  h.scale.x=s;
  const bare=heavy&&!K, knuckle=bare?skin:armor, base=bare?skin:dark;
  if(!open){
    orb(h,base,[.075,-.018,-.063],.199,.266,.214);
    if(mid){
      for(let i=0;i<4;i++){
        const y=.172-i*.121;
        const line=[[.196,y,.026],[.142,y,.151],[-.03,y,.176],[-.153,y,.117],[-.142,y,-.013]];
        horn(h,base,line,[.081,.077,.066,.059,.051],5,5);
        if(!bare)rod(h,knuckle,[.161,y,.181],[-.031,y,.203],.072,.065,5);
      }
      horn(h,base,[[-.042,.164,-.174],[-.164,.18,-.079],[-.191,.091,.022],[-.112,.053,.117]],[.099,.087,.078,.06],8,7);
    }else orb(h,knuckle,[0,0,.118],.203,.221,.106);
    if(!bare){
      panel(group(h,[.21,.029,-.041],[0,pi/2,0]),armor,
        [[-.104,-.204],[.173,-.214],[.26,-.048],[.111,.194],[-.131,.183]],.054);
    }
  }else{
    orb(h,base,[0,-.019,.012],.231,.119,.252);
    for(let i=0;i<4;i++){
      const x=(i-1.5)*.11,d=.306+(.215-.063*Math.abs(i-1.37));
      const path=[[x,0,.088],[x*1.29,.041,.288],[x*1.54,.172,d],[x*1.39,.279,d-.031]];
      horn(h,dark,path,[.061,.059,.046,.042],n(9,5,3),n(7,5,4));
      if(mid){
        for(let j=1;j<path.length;j++){
          rod(h,j===3&&hero?skin:iron,path[j-1],path[j],.056,.05,7);
          orb(h,brass,path[j-1],.062,.059,.061,6);
        }
      }
    }
    horn(h,knuckle,[[-.117,0,-.132],[-.29,.049,.014],[-.327,.214,.106],[-.263,.299,.107]],[.096,.082,.061,.036],n(9,6,3),n(7,5,4));
    orb(h,energy,[0,.101,.041],.085,.019,.085);
  }
}

export function arm(body,s,open,F){
  const {id,type,high,heavy,shade}=F;
  const {upper,lower,pose,guard}=chain(body,1.312,1.346,F.mid&&'Elbow guard');
  const hand=group(body,undefined,undefined,true);
  // A casting in the ranks keeps its own hands. A champion's sculpted pair
  // stays at the ready for his close shots.
  const grip=F.bare?group(hand,undefined,undefined,true):hand;
  const flex=F.bare==='rank'&&!(F.hero&&high)?null:high?fingers(grip,s,open,F):glove(grip,s,open,F);
  if(F.bare==='rank')grip.visible=false;
  const simpleSleeve=!high&&!F.hero&&(id==='K02'||type===3||shade);
  const bare=heavy||type===13||['spokes','beads','tiger','fire','star','bull','arrow','wolf'].includes(F.device);
  const girth=armSize(F);
  // Rotate the bracer's ridge outwards, away from the inside of the elbow.
  const biceps=group(upper,[0,0,0],[0,-.473*s,0]);
  biceps.scale.x=biceps.scale.z=girth;
  // The close upper arms share the shoulder mesh. Rigid far rigs
  // join beneath the edge of the pauldron.
  if(F.bare)return {hand,grip,pose,vambrace:biceps,biceps,flex,upper,lower};
  if(high){
    if(bare)armlet(upper,s,F);
  }else if(type===13){
    F.shell(upper,F.skin,[[-1.343,.159,.163],[-1.168,.201,.217],
      [-.832,.243,.279],[-.541,.223,.237],[-.22,.303,.318],[.161,.24,.226]]);
    armlet(upper,s,F);
  }else if(bare||simpleSleeve)upperArm(biceps,s,F);
  const fitted=high||type===13;
  const vambrace=group(lower,[0,0,0],[0,-.609*s,0]);
  vambrace.scale.x=vambrace.scale.z=fitted?.827*girth:1+.534*(girth-1);
  if(guard)guard.scale.x=guard.scale.z=fitted?.841*girth:1+.733*(girth-1);
  armPlates(biceps,vambrace,lower,s,bare||simpleSleeve,F,guard);
  return {hand,pose,vambrace,biceps,flex,upper,lower};
}
