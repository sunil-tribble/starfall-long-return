import {irisTexture} from './faces-iris.mjs';
import {complexionMaterial} from './faces-skin.mjs';
import {CorneaMaterial,LidMaterial} from './faces-eye-optics.mjs';
import {gaze,sitter,expression} from './faces-likeness.mjs';
// Local coordinates are in chin-to-cranium heights. The aperture and the
// lids share one curved section so that a blink cannot uncover a socket.
import {sides} from './faces-atelier.mjs';

const T=globalThis.THREE;
const {sin,cos,PI,abs,max,min,exp}=Math;
const mix=(a,b,t)=>a+(b-a)*t;
const clamp=t=>min(1,max(0,t));
const smooth=t=>clamp(t)**2*(3-2*clamp(t));
const bell=(x,width)=>exp(-((x/width)**2));

export function eyes(h) {
  const {id,grid,finish}=h;
  const [width,above,below,tilt,pigment]=gaze[sitter(id)];
  const texture=irisTexture();
  const [,smile,asymmetry,,,,age]=expression(id);
  // Narrow smiling eyes must still expose the pupil from below. The
  // cheek raises the lower margin first and the upper lid follows.
  const narrow=1-smooth((above+below-.018)/.011);
  const laughing=id==='P14';
  const arjuna=id==='P13',karna=id==='K13',archer=arjuna||karna;
  // Allow for the resting overlap of the lids and the extra lower-lid
  // travel at full draw. Keep the nasal corner clear of the pupil.
  const upperSpan=above+.0032*narrow+(archer?.0023:.0014);
  const lowerSpan=below+.0047*narrow+(archer?.0006:.0007);
  // Wider apertures expose more sclera around a slightly larger iris.
  const breadth=clamp((width-.062)/.016);
  const diameter=karna?.0499:arjuna?.0468:.0493+.0038*breadth;
  const curve=archer?.659:.563+.222*breadth+.091*age;
  const nasal=arjuna?.332:karna?.217:.142+min(.148,tilt*13);
  const water=h.water=[],rimCoords=h.rimCoords=[],orbital=h.orbital=[],tarsus=h.tarsus=[];
  const rimFit=h.rimFit=[];
  const white=finish('eyes',0,.591,texture,CorneaMaterial);
  white.morph=[];
  // Centre the atlas on the globe. Resting gaze and aim are alternative
  // rotations of that same eye, so neither belongs in the baked UVs.
  const center=.4627;
  const melanin=arjuna?.79:karna?.848:1;
  white.material.pigment.set(
    melanin*((pigment>>16)/128)**1.48,melanin*((pigment>>8&255)/75)**1.48,melanin*((pigment&255)/37)**1.17,
    age
  );
  // The two archers have different brow overhangs. Arjuna's narrow,
  // downturned sightline already screens most of the visible sclera.
  white.material.socketShade=arjuna?.24:karna?.56:.43;
  white.material.specularIntensity=.063;
  white.material.envMapIntensity=.564;
  const lids=finish('eyelids',0,.86,h.portrait,h.portrait?LidMaterial:undefined);
  lids.material.lids=white.material.lids;
  // During closure an upper lash turns its underside to the viewer.
  // Render both sides without cancelling the vertex normals of each strand.
  lids.material.side=T.DoubleSide;
  // The margins and roots cover the globe. Feather only the attachment
  // to the surrounding skin, using the same opaque pass as the hair.
  if(h.portrait){
    lids.material.blending=T.CustomBlending;
    lids.material.blendSrcAlpha=T.ZeroFactor;
    lids.material.blendDstAlpha=T.OneFactor;
    h.lidStress=complexionMaterial(lids.material,id);
  }
  lids.morph=[];
  lids.wince=[];
  lids.relight=true;
  const n=h.soldier?40:60;
  const stretch=karna?.139:.137;
  h.eyeSpacing=0;
  for(const sign of sides){
    // The fitted head has a variable radius. Measure across the actual
    // face so the iris stays round even where the cheek changes pitch.
    const pole=h.surface(sign*Math.asin(stretch/.312),center)[0];
    h.eyeSpacing+=sign*pole;
    // Set each archer's upper lid over the iris, preserving asymmetry.
    // Move both margins so the pupil stays visible on a downward glance.
    const bias=sign*(archer?.00083:asymmetry*.263)-(arjuna?.00159:karna?.00102:0);
    // Older faces have a deeper fold at the outer corner.
    const hood=.09*age+.139*age*age+.039*sin(307*width+13*sign);
    function orbit(u){
      // Pack samples into the two rounded corners. A small notch in the
      // inner third of each margin opens onto the lacrimal lake.
      const r=sign*sin((u-.5)*PI);
      const x=stretch+(archer?.958:.91)*width*r;
      const temporal=h.soldier?0:smooth((r-.527)/.426);
      const arch=max(0,1-r*r)**mix(curve,.557-temporal*(.042+.04*hood),smooth((r-.463)/.52));
      const corner=bell(r+.808,.154);
      const peak=bell(r+.097-.048*sign,karna?.49:.438);
      const base=center+tilt*r*(.86+.14*r*r)-.0034*corner-.00113*bell(r-.9,.171)+
        (laughing?.0066*arch-.0029:0)+bias*arch;
      // Offset the two peaks either side of the pupil. The lower
      // margin rounds the temporal corner first as the cheek rises.
      const taper=bell(r-.729,.254)*arch;
      // Roll the margin into the canthus without pinching the last
      // few sections shut on smiling or heavily hooded eyes.
      const sweep=taper*(1-temporal);
      // The lower plate runs up under the upper one before the corner.
      // A deeper hood and a lifted cheek change where the two meet.
      const join=temporal*arch*bell(r-.938-.022*sign,.203);
      const top=base+upperSpan*arch*((karna?.948:.97)+.091*peak-.079*r+.018*sign
        -hood*bell(r-.54,.39)-nasal*bell(r+.568,.39))
        -.00106*corner*arch+.00087*arch*bell(r-.263,.303)-.00051*taper-.00078*sweep
        -(.0031+.004*hood)*join;
      // The lower lid cups the globe just outside the pupil. Its
      // inner end stays high as the cheek presses against the rim.
      const cup=h.soldier?0:arch*mix((.00254+.0011*age)*bell(r-.129-.039*sign,.454),
        (.0019+.0011*age)*bell(r-.184,.546),temporal);
      const bottom=base-lowerSpan*arch*((archer?1.137:1.062)+.195*r-.21*r*r)-cup
        -.00089*sin(PI*r)+.00104*arch*bell(r+.599,.191)-.00032*corner*arch
        +(.00066+(archer?0:.15*smile))*taper+.00057*sweep+(.0048+.085*smile)*join;
      const a=sign*Math.asin(x/.312);
      const [latitude,,seat]=h.surface(a,base);
      const dome=bell(latitude-pole,.027);
      // The cheek rises toward the lower lid. Adding a bulge to its
      // profile can push the rim ahead of the pupil. Seat the globe
      // once and curve both lids over the same corneal meridian.
      const axis=mix(base,center,dome);
      const radius=.0562-.0204*dome;
      // In three-quarter view a pointed corner results if depth falls
      // away as fast as height. Stop rolling the globe before the temple.
      const apex=seat+.0147*mix(arch,.269+.731*arch*arch,temporal)+.0067*dome;
      // Bury the last column of the lids and the globe together. A
      // recessed lid alone exposes a black triangle in profile.
      const tuck=.009*temporal*smooth((r-.989)/.011);
      function point(y,lift=0,blend=1){
        const cap=apex-.5*(y-axis)**2/radius+lift;
        if(blend===1)return [latitude,y,cap-tuck];
        const [xx,,z]=h.surface(a,y);
        // Let the edge ride onto the cheek before it merges with the
        // skin. A direct intersection cuts a straight line below the lid.
        const gap=cap-z-.0014;
        const depth=z+.0014+.5*(gap+Math.sqrt(gap*gap+.000004));
        return [mix(xx,latitude,blend),y,mix(z-.00132,depth,blend)-tuck];
      }
      // An archer braces from below while tracking. Keep the upper lid
      // above the pupil until the independent reflex blink takes over.
      const overhang=h.soldier?0:arch*(.00058+.00215*bell(r-.542,.361)+.00038*age);
      const rimTop=top-.00137-overhang;
      const rimBase=bottom+.00072+(h.soldier?0:arch*(.00019+.00038*bell(r-.34,.38)
        +.00023*sin(10*r+sign)+.00014*sin(21*r-sign)));
      // The temple turns away from the observer before the canthus.
      // Carry the rim and the lash bed around that corner together.
      const thickness=.00108+.00337*arch+.00077*bell(r-.659,.218)+.0016*temporal;
      const squeeze=smooth((r+.534)/1.164);
      // Closure progresses furthest over the pupil. The two ends of
      // the seal stay higher and the lower tarsus rolls in to meet it.
      const seal=mix(top,bottom,.79+.077*bell(r-.146,.61));
      // At anchor the cheek presses on either side of the globe. Let the
      // plate cup the lower iris so the upward sightline stays legible.
      const cradle=arjuna?.00441*arch*bell(r-.043*sign,.523):0;
      return {r,base,arch,top,bottom,point,a,rimTop,rimBase,thickness,seal,temporal,
        squintTop:mix(rimTop,base-.001,(arjuna?.349:karna?.278:.548)-.17*squeeze)-.16*cradle,
        squintBase:mix(rimBase,base+.001-.87*cup,(archer?.292:.515)+.216*squeeze)-cradle};
    }
    const columns=Array.from({length:n+1},(_,j)=>orbit(j/n));
    grid(white,0xffffff,n,h.soldier?14:18,(u,v,j)=>{
      const {r,arch,top,bottom,point,rimTop,rimBase,seal,squintTop,squintBase}=columns[j];
      // A squint lifts the temporal margin farther than the nasal one.
      // Transfer its actual endpoint to the tear film and lash shadow.
      const span=max(.002,top-bottom);
      rimCoords.push(r,v,clamp((top-squintTop)/span),clamp((squintBase-bottom)/span));
      rimFit.push(top-bottom,top-rimTop,rimBase-bottom,top-seal);
      const y=mix(bottom,top,v);
      const shade=.354+.623*arch;
      // Recess the cornea slightly beneath the folded lid and in
      // both canthi, including on a full blink in a large aperture.
      const recess=.00089*smooth((v-.745)/.235)*arch+.00061*abs(r)**15;
      const tear=bell(r+.838,.097)*bell(v-.369,.224);
      const fold=bell(r+.73-.082*(v-.5),.048)*bell(v-.49,.369);
      const p=point(y,.00133*arch+.00027+.00113*tear+.00086*fold-recess);
      // Orbicularis pressure retracts the globe a fraction of a
      // millimetre. Keep it seated behind the closed temporal corner.
      white.morph.push(p[0],y,p[2]-.00366);
      return [...p,shade,.5+(p[0]-pole)/(4*diameter),.5+(y-center)/(2*diameter)];
    },false);
    // Roll the upper lid over the cornea. The lower waterline rises a
    // little to meet it. Narrow dark rows form the roots of the lashes.
    const lashRows=[[],[]];
    for(const upper of [false,true]){
      // Distance from rim, colour and optional follicle row. Lashes
      // attach to the same skin edge in every end pose.
      const band=upper?
        [[0,.127],[.023,.153],[.052,.094,0],[.078,.062,1],[.12,.146],[.18,.427],[.258,.594],[.34,.699],
         [.446,.742],[.544,.614],[.619,.397],[.669,.289],[.746,.389],[.842,.511],[.925,.726],[1,.841]]:
        [[0,.347],[.015,.418],[.03,.529],[.043,.574],[.061,.633,0],[.087,.63,1],[.113,.609],[.139,.536],
         [.188,.523],[.235,.669],[.294,.775],[.391,.862],[.501,.927],[.627,.954],[.826,.983],[1,1]];
      grid(lids,0xffffff,n,band.length-1,(u,v,j,i)=>{
        const section=columns[j];
        const {r,arch,top,bottom,base,point,a,temporal}=section;
        const [f,tone,row]=band[upper?i:band.length-1-i];
        if(j===0&&row!==undefined)lashRows[Number(upper)][row]=lids.position.length;
        const rim=upper?section.rimTop:section.rimBase;
        const outer=base+(upper?1:-1)*(.0077+(upper?(arjuna?.037:.041-.006*age):.038)*arch);
        // Tear fluid gathers at the inner duct and in shallow pockets
        // near the globe. A continuous bright line reads as eyeliner.
        const channel=bell(r+.62,.119)+.63*bell(r-.17,.294);
        const bead=clamp(.27+.19*sin(12*r+sign)+.17*sin(32*r+2.4*sign)+.49*channel);
        const film=upper?.069*bell(f,.04):bell(f-.04,.067)*min(1,bead)*arch**.71;
        water.push(film);
        tarsus.push(r,upper?-f:f,upper?top:bottom);
        // A sliver of inner wall faces the eyeball. The skin thickens
        // toward the lash roots and rolls back into the lid crease.
        const lip=bell(f,.049);
        const roll=.00143*bell(f-.084,.064)+.00227*bell(f-.262,.177)-.00168*bell(f-.501,.147)-.00068*lip;
        const meniscus=.00114*bell(f-.078,.082)-.00078*lip-.00036*bell(f-.219,.087)+.00136*bell(f-.412,.253);
        const lift=upper?roll:meniscus*(.893+.117*sin(12*r+sign)+.085*sin(33*r+2.4*sign));
        const height=section.thickness+((upper?.00138+.0023*temporal:0)+lift)*arch;
        // The rolling plate must still cover the cornea at its top
        // edge in a blink. Delay the crease as the margin descends,
        // then bury the stationary seam beyond the brow's full travel.
        const at=(y,bulge=0)=>{
          const v=mix(y,outer,f);
          const fold=upper?mix(f,(v-rim)/(outer-rim),.325):f;
          const blend=1-smooth((fold-(upper?.113:.107))/(upper?.697:.878));
          const p=point(v,height+bulge*(1-f)*(.17+.83*arch)-.00012*abs(r)**6,blend);
          // Tuck the seam behind the temple only after the fold has
          // cleared the full width of the globe in a deep squint.
          p[2]-=.0038*smooth((abs(r)-.736)/.264)*smooth((f-.125)/.532);
          p[2]-=(upper?.008:.004)*smooth((fold-(upper?.596:.778))/(upper?.25:.222));
          return p;
        };
        const seam=section.seal+(upper?-.0012:.001);
        lids.morph.push(...at(seam,upper?.00156+.0067*bell(f-.487,.239):.00116));
        // The lower tarsus moves farther during a squint than a blink.
        lids.wince.push(...at(upper?section.squintTop:section.squintBase,.0011));
        // The cheek supplies unpainted skin for the rolling lid. Keep
        // the whole upper fold clear of the fixed iris in the portrait.
        const layer=upper?.406+tilt*r+.021*f:mix(rim-.0096*arch,outer,f);
        // The lateral crease continues onto the temple. Fade the lash
        // bed into the local skin normal where the two margins fuse.
        const tail=temporal*smooth((r-.893)/.105);
        orbital.push([water.length-1,a,max(tail,upper?smooth((f-.234)/.306):smooth((f-.062)/.297))]);
        // Light passes through the thin strip beneath the lashes. Let
        // the outer fold pick up the pigmentation of the adjacent socket.
        const crease=tone*(.758+.242*arch);
        const edge=smooth((f-.354)/.418);
        const temple=smooth((r-.228)/.766);
        const follicles=.73+.19*sin(22*r+sign)+.08*sin(78*r);
        const root=1-.51*bell(f-.074,.069)*smooth((r+.811)/.243)*follicles;
        // Blood in the translucent rim catches the key between individual
        // lashes. Preserve the shallow fold rather than outlining the eye.
        const rimLight=(.067+.112*bead)*bell(f-.066,.122);
        const fade=bell(f-.046,.16)*(1-bead)*(.26+.21*temple);
        const tint=upper?mix(crease*(laughing?.584:arjuna?.241:.296)*root+rimLight*.824,
          .257+.174*temple+.18*(1-arch),edge)
          :mix((.51*crease+.137+.125*bead+rimLight)*(1-fade),.935,smooth((f-.061)/.38));
        const rootShade=upper?1-.47*bell(f-.052,.094)*follicles:1;
        const inset=upper?.202:.339;
        return [...at(rim),mix(tint*rootShade,inset,tail),.5+h.eyeAngle(a,layer)/PI,layer];
      },false);
    }
    // Shorter, sparser lower lashes reveal the wet margin. Every root
    // rides the same section as its lid at rest and in both end poses.
    // A sparser soldier mesh uses slightly longer lashes to preserve
    // the silhouette at the same projected size.
    const baseLength=h.soldier?.011:.0118;
    const curl=h.soldier?.633:.593,restAngle=h.soldier?-.346:-.221;
    for(const upper of [true,false]){
      const count=upper?(h.soldier?52:69):(h.soldier?21:32);
      for(let j=0;j<count;j++){
        // Neighbouring lashes clump at the tips and diverge at the roots.
        const tuft=sin(1.677*j+2.67*sign);
        const w=(j+.43+.341*sin(36.7*j+sign)+.239*cos(17*j))/count;
        const u=h.soldier?.243+.619*w:.257+.579*w;
        const col=(sign>0?u:1-u)*n,k=Math.floor(col);
        const sample=key=>mix(columns[k][key],columns[k+1][key],col-k);
        const arch=sample('arch'),r=sample('r'),a=sample('a');
        const start=lashRows[Number(upper)][Number(tuft>0)]+3*k;
        const anchor=pose=>[0,1,2].map(i=>mix(pose[start+i],pose[start+3+i],col-k));
        const rest=anchor(lids.position),closed=anchor(lids.morph),narrowed=anchor(lids.wince);
        const root=smooth(w/.243);
        // Adjacent follicles often share a sweep. Change the groups and
        // the tip lengths between eyes while keeping roots on the lid.
        const fan=w*(upper?81:68)+3.8*sign+width*281+1.9*sin(w*23+age);
        const cluster=sin(fan);
        const fray=sin(37.21*j+fan)*cos(14.82*j+sign);
        const length=(baseLength+.014*arch+.0017*sin(21*w))*(1+.161*cos(40.7*j+sign)+.109*cluster)
          *(.53+.47*root)*(upper?.969+.144*fray:.428+.098*tuft+.127*fray);
        const density=h.soldier?1:.906+.087*tuft+.151*fray;
        const sweep=sign*(-.21+1.109*w+.087*fray+.094*sin(32*w)-.124*cluster);
        grid(lids,upper?0x48362d:0x674537,1,upper?4:3,(u,v)=>{
          water.push(0);
          // Negative values distinguish the fine translucent fibres from
          // the positive height of the globe carried by the lid grid.
          tarsus.push(r,1,-density*(upper?.992:.774+.145*cluster)*(.74+.26*root)*(1-.52*v*v));
          // Reverse the lower ribbon so its lit face follows the cheek.
          const taper=(u-.5)*(.00093-.00088*v)*(.981+.19*tuft);
          const dx=taper*(upper?1:-.659)+length*v*(sweep*(1.26-.26*v)+.11*sin(79*j)*v);
          const place=(origin,angle)=>{
            const pos=origin.slice();
            pos[0]+=dx;
            pos[1]+=length*v*(upper?angle+(curl+.063*cos(j*3.79)+.076*cluster+.095*fray)*v:-1.07+(.416+.15*fray)*v);
            // Cant the fine ribbons across the lid instead of showing
            // a zero-width edge to the camera in a profile view.
            pos[1]+=taper*(.37+.32*tuft);
            pos[2]+=length*v*(upper?1.11-.457*v:.84-.199*v)-taper*sign*(.51+.21*tuft);
            return pos;
          };
          lids.morph.push(...place(closed,-1.242));
          lids.wince.push(...place(narrowed,-.466));
          return [...place(rest,restAngle),upper?.361:.734+.17*tuft,.5+h.eyeAngle(a,.429)/PI,.429];
        },false);
      }
    }
  }
  h.eye=white;
  h.lids=lids;
  h.iris=texture;
}

// The tarsal plate rolls around the eye and meets a much wider cheek.
// Sample the attachment normal at the height of each pose. During a
// blink the upper fold can travel from the brow into the orbital hollow.
function blendOrbit(h){
  const {attributes,morphAttributes}=h.lids.mesh.geometry;
  const across=new T.Vector3(),vertical=new T.Vector3(),unit=new T.Vector3();
  for(let pose=-1;pose<morphAttributes.position.length;pose++){
    const points=pose<0?attributes.position:morphAttributes.position[pose];
    const normals=pose<0?attributes.normal:morphAttributes.normal[pose];
    for(const [i,a,weight] of h.orbital){
      if(!weight)continue;
      const y=points.getY(i);
      const p=h.surface(a-.011,y),q=h.surface(a+.011,y);
      const lo=h.surface(a,y-.004),hi=h.surface(a,y+.004);
      across.set(q[0]-p[0],0,q[2]-p[2]);
      vertical.set(hi[0]-lo[0],.008,hi[2]-lo[2]);
      across.cross(vertical).normalize();
      unit.fromBufferAttribute(normals,i).lerp(across,weight).normalize();
      normals.setXYZ(i,unit.x,unit.y,unit.z);
    }
  }
}

// Each side is one contiguous half of the shared lid mesh, including
// the lash roots. Split both endpoint poses after smoothing so the left
// and right eyes keep identical seams and require only one draw call.
function independentLids(mesh){
  const {attributes,morphAttributes}=mesh.geometry;
  for(const kind of ['position','normal']){
    const rest=attributes[kind].array,half=rest.length/2;
    const poses=morphAttributes[kind];
    for(let i=0;i<2;i++){
      const right=poses[i],left=right.clone();
      const action=i?'squint':'blink';
      right.name=action+'Right';
      left.name=action+'Left';
      right.array.set(rest.subarray(half),half);
      left.array.set(rest.subarray(0,half));
      poses.push(left);
    }
  }
  mesh.updateMorphTargets();
  return mesh.morphTargetInfluences;
}

// Resting eyelines from the portraits, in the sitter's own head frame.
// Yaw and elevation in radians, then lid pressure. Krishna looks back
// across his shoulder, Karna past the bow, and the elders to the horizon.
const portraitFocus={
  P13:[.026,.141,.19], P14:[.018,.087,.137], P15:[-.157,.126,.046],
  P16:[-.242,.052,.061], P18:[-.013,.066,.018], P19:[-.156,.081,.033],
  P20:[.057,.072,.021], P21:[-.139,.078,.013], P22:[.127,.043,.068],
  P23:[.034,.068,.017], P24:[-.027,.083,.021], P25:[.083,.113,.093],
  K13:[-.123,.149,.233], K14:[-.119,.013,.034], K15:[.123,.142,.092],
  K16:[-.207,.132,.159], K18:[-.072,.077,.018], K19:[-.085,.058,.011],
  K20:[-.089,.083,.019], K21:[-.137,.076,.061], K22:[.097,.036,.061],
  K23:[.078,.083,.011], K24:[-.074,.076,.048], K25:[-.136,.077,.027],
};

// Capture only the live uniforms and weights after baking. Keeping the
// construction context here would retain every uncompressed mesh array.
export function eyeAnimation(h){
  const texture=h.iris,gate=h.eye.material.lids,iris=h.eye.material.focus;
  blendOrbit(h);
  const lid=independentLids(h.lids.mesh),globe=h.eye.mesh.morphTargetInfluences;
  h.lids.mesh.geometry.setAttribute('water',new T.Float32BufferAttribute(h.water,1));
  h.lids.mesh.geometry.setAttribute('tarsus',new T.Float32BufferAttribute(h.tarsus,3));
  // Composite after the socket and cap, before the groom.
  h.lids.mesh.renderOrder=1;
  if(h.portrait)h.lids.mesh.customDepthMaterial=LidMaterial.depth;
  h.eye.mesh.geometry.setAttribute('rim',new T.Float32BufferAttribute(h.rimCoords,4));
  h.eye.mesh.geometry.setAttribute('rimFit',new T.Float32BufferAttribute(h.rimFit,4));
  // Karna rests with a hooded upper lid and lifts his chin. Arjuna
  // keeps his brow low and tracks just beneath it through the draw.
  const karna=h.id==='K13',arjuna=h.id==='P13';
  const [restYaw,restPitch,hood]=portraitFocus[h.id]??[0,12*gaze[sitter(h.id)][5]+.014,.108];
  const guard=karna?.21:arjuna?.107:.05;
  // The shader measures globe radius in iris radii. Its atlas spans
  // eight radii across and four up. Aim about the midpoint of the eyes
  // and use each sitter's measured baseline on the 232 mm reference head.
  const horizontal=2.06/8,vertical=2.06/4;
  const baseline=.232*h.eyeSpacing/2;
  const dominant=sin(3.91*Number(h.id.slice(1))+(h.id[0]==='K'?1.603:0))<0?-1:1;
  const glance=k=>sin(k*2.19)*(.56+.44*cos(k*1.12));
  return (t,focus,blink,squint,wince,age,motion,alert,release,recovery,fatigue,pride=0)=>{
    const target=motion?.duel||motion?.gazeX!==undefined||motion?.gazeY!==undefined;
    const range=motion?.separation>0?motion.separation:0;
    const pitch=motion?.gazeY??(target?0:restPitch-.144*pride);
    const side=motion?.hitSide??dominant;
    const reaction=recovery*side;
    // Lead with the struck side, and allow a little asymmetry on the
    // return. The lag vanishes at contact and when both eyes are open.
    const impact=smooth(max(motion?.hit??0,motion?.shock??0)/.23);
    const lead=mix(.136*dominant,.217*side,impact);
    const lag=blink*(1-blink)*(lead+.106*side*wince+.093*reaction);
    // Interleave quick corrective glances with longer fixations. Step
    // duration is independent of the frame rate, even on a reverse scrub.
    const c=t*1.149+.106*sin(t*2.113)+.048*sin(t*3.176);
    const k=Math.floor(c),u=c-k;
    const f=smooth(u/.074)*(1+.087*bell(u-.074,.024));
    // A small corrective movement ends each fixation. Decouple its
    // direction and timing from the slower refocus between opponents.
    const settle=smooth((u-.139)/.035)*smooth((.973-u)/.057);
    // Alternate a sustained central fixation with glances to either
    // side. A distant opponent occupies a smaller angle than a close one.
    const idle=(1-smooth(focus))*(1-.85*alert)*(1-impact);
    const sweep=target?min(.061,.18/max(1,range)):.108;
    const x=(mix(glance(k),glance(k+1),f)+.084*settle*cos(7.31*k))*sweep*idle;
    const y=(mix(cos(k*1.63),cos((k+1)*1.63),f)+.112*settle*sin(5.63*k))*min(.029,.49*sweep)*idle;
    const drift=(.0021+.0015*fatigue)*(1-.77*focus);
    const bearing=(motion?.gazeX??(target?0:restYaw*idle))+x+drift*sin(13.27*t);
    // The raised cheek limits downward travel. Karna's higher chin
    // requires more depression to sight along the line of the arrow.
    const elevation=max(karna?-.218:-.131,min(target?.131:.188,pitch+y+drift*cos(8.43*t)));
    const down=smooth(-elevation/.206),up=smooth(elevation/.161);
    const deep=smooth((-elevation-.131)/.077);
    // A brief levator dip spans the rapid part of the saccade. Let
    // the margin recover before the smaller correction finishes.
    const dip=.119*idle*bell(u-.061,.043)*smooth(u/.039);
    const rest=(target?guard:hood)*(1-focus)*(1-alert)+dip;
    // Arjuna braces his cheek against the string. Keep it engaged
    // while the eyes track above the shaft and through the follow-through.
    const cheek=arjuna&&motion?.duel?(1-pride)*(1-impact):0;
    const brace=cheek*(.067+(1-focus)*(.063+.134*up)+.064*recovery+.041*alert);
    const lower=clamp(1.03*squint+.176*wince+.048*age+.041-.199*up-.057*down-.484*deep+rest-.049*alert+brace);
    const bias=dominant*(.019+.046*focus+.025*release)+.09*reaction+.009*sin(t*1.8)+.128*bearing;
    // The upper plate descends in pursuit without retracting the globe.
    // The proud chin lift raises the brow and holds that plate open.
    // Follow the first few degrees of a downward glance as well.
    // Delaying until deep depression exposes the top of the iris.
    const follow=smooth(-elevation/.116);
    const drop=(.077*follow+.078*down+.116*deep)*(1-blink)*(1-pride);
    // Sight down the shaft with a relaxed dominant eye. The opposite
    // upper lid presses farther in the glare, then eases on release.
    const shade=motion?.duel&&(arjuna||karna)?(1-blink)*(1-pride)*(1-impact)
      *(.033+.046*focus+.047*alert+.045*recovery+cheek*(.009+.081*(1-focus)))*(1-.32*up)*(1-.49*down):0;
    lid[0]=blink+drop-lag+shade*(karna?.57:1);
    lid[2]=blink+drop+lag+shade*(karna?1:.57);
    lid[1]=(1-lid[0])*clamp(lower-bias);
    lid[3]=(1-lid[2])*clamp(lower+bias);
    globe[0]=blink*blink;
    gate.fromArray(lid);

    // Convergence varies with range. Both eyes share a moving target but
    // the nasal offset has opposite signs on the two corneal caps.
    const near=horizontal*baseline/max(.67,range||(target?6:1.35));
    // Accommodating for a close target contracts the pupil. The iris
    // responds to the same impulse on either side of a replay cut.
    iris.set(near,.079*focus+3.72*near+.066*age-.139*alert-.104*release-.097*recovery+
      .019*sin(1.75*t)+.011*cos(3.86*t));
    // A flinch is already present in the head tracking solution. Let
    // the eyes regain fixation before that yaw fully unwinds.
    const correction=reaction*(.008+.003*fatigue)*(1-.72*focus);
    texture.offset.set(-horizontal*Math.tan(bearing)+correction,
      -vertical*Math.tan(elevation)+(.006*wince+.005*fatigue)*(1-focus)+(.015-.032*impact)*blink);
  };
}
