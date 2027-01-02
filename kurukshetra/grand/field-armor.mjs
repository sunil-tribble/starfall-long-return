import { detailLevels, orbitalSurface } from '../src/field/lod.mjs';

import { skinShader, stride } from './field-palette.mjs';
import { finish } from '../models/index.mjs';
import { bounce, finishFor } from '../models/cast.mjs';
import { skinGrain, skinRelief } from '../models/faces-skin-texture.mjs';

const T = globalThis.THREE;

// Use the same articulated posture and YXZ basis for the armor and shadow.
const pose =
  skinShader +
  `
  attribute vec4 home,motion;
  attribute vec4 variant;
  uniform float span,side,fixedJoint;
  #ifdef FOOT_SOLDIER
    attribute vec4 flex;
  #endif
  #ifdef RANK_PORTRAIT
    varying vec3 vPortrait;
  #endif
  vec3 weathered(vec3 pigment,float height){
    #ifdef FOOT_SOLDIER
      float enamel=fract(variant.x*(31.821+variant.x*127.23));
      if(flex.z==1.) {
        // Each shield keeps its raised border and lotus relief, with
        // interchangeable blue, ivory and old gold inlays.
        if(flex.w==1.) {
          if(enamel<.22) pigment=vec3(.62,.49,.31);
          else if(enamel<.47) pigment=vec3(.017,.033,.067);
        } else if(flex.w==2.) {
          if(enamel<.22) pigment=vec3(.012,.033,.133);
          else if(enamel<.47) pigment=vec3(.65,.275,.044);
        }
      } else if(flex.x==3.&&flex.w==1.){
        if(enamel<.24) pigment=side>.5?vec3(.08,.01,.006):vec3(.60,.47,.30);
        else if(enamel<.51) pigment*=.37;
      } else if(flex.w==6.) pigment*=.76+.39*fract(variant.x*19.);
      else if(flex.w==2.&&side>.5) pigment*=mix(vec3(.54,.58,.61),vec3(1.19,.94,.89),enamel);
      else if(flex.w==5.) pigment*=mix(vec3(.75,.51,.34),vec3(1.06,1.09,1.23),fract(variant.x*8.));
      else if(flex.w==4.||flex.w==1.) pigment*=.63+.65*fract(variant.x*16.);
    #endif
    float grit=(1.-smoothstep(.025,.54,height))*(.07+.20*fract(variant.x*27.));
    float exposure=.82+.26*fract(variant.x*11.);
    vec3 base=pigment*mix(vec3(.91,.94,1.01),vec3(1.07,.99,.85),variant.x)*exposure;
    return mix(base,vec3(.205,.111,.061),grit);
  }

  #ifdef FOOT_SOLDIER
    uniform vec3 neck,leftGrip,rightGrip;
    void gesture(inout vec3 p,inout vec3 n) {
      float part=flex.x;
      // Cloth billows away from its fixed brooch. An embroidered rim and
      // the cloth beneath it bend together, including in the depth pass.
      if(part>5.) {
        // Only the guards carry independent weapons. Transform the whole
        // gauntlet and blade around the wrist, leaving bows untouched.
        vec3 grip=part==6.?leftGrip:rightGrip;
        if(flex.z==1.||flex.z==2.) p=grip+(p-grip)*(.936+.128*fract(variant.x*23.));
        float angle=(.22*(fract(variant.x*part)-.5)+variant.z*.19)*(1.-motion.w);
        mat2 tilt=mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
        p.yz=grip.yz+tilt*(p.yz-grip.yz);
        n.yz=tilt*n.yz;
      }else if(part>=3.){
        float reach=flex.y/255.;
        if(part==3.) p.y+=reach*(fract(variant.x*17.)-.52)*.27;
        float wave=variant.w-reach*11.+p.x*3.2;
        float bend=part==4.?.112:.078;
        p.x+=sin(wave)*reach*bend;
        p.y+=sin(wave*1.39)*reach*.045;
        n.x+=cos(wave)*reach*.42;
      }
      if(part==2.||part==3.){
        // A turn about the rest neck is inherited by the plume and visor.
        if(flex.z==3.) {
          // Lengthen horns and wings only beyond the edge of the brow.
          float edge=smoothstep(.062,.178,abs(p.x-neck.x));
          p.x+=(p.x-neck.x)*edge*(fract(variant.x*7.)-.5)*.53;
          p.y+=edge*(fract(variant.x*5.)-.5)*.046;
        }
        float a=variant.z;
        mat2 turn=mat2(cos(a),-sin(a),sin(a),cos(a));
        p.xz=neck.xz+turn*(p.xz-neck.xz);
        n.xz=turn*n.xz;
      }
    }
  #endif
  void posture(out vec3 world,out vec3 posedNormal) {
    vec3 p=position;
    posedNormal=normal;
    float row=motion.z,second=row+${stride}.,blend=variant.y;
    #ifdef FOOT_SOLDIER
      gesture(p,posedNormal);
      // A negative blend carries the underlying stride row during an
      // attack. Preserve the running legs while both hands and their
      // weapon share the entire upper-body release and recovery.
      if(blend<0.){
        second=-blend-1.;
        if(flex.x==0.) {row=second; blend=0.;}
        else blend=1.-smoothstep(0.,.45,motion.w);
      }
    #endif
    #ifdef CAST_BLEND
      bool fixedPart=false;
    #else
      bool fixedPart=joint==fixedJoint;
    #endif
    if(fixedPart && blend==0.){
      posedNormal=normalize(posedNormal);
    }else{
      vec3 next=p, otherNormal=posedNormal;
      skin(row,p,posedNormal);
      if(blend>0.){
        skin(second,next,otherNormal);
        p=mix(p,next,blend);
        posedNormal=normalize(mix(posedNormal,otherNormal,blend));
      }
    }
    #ifdef FOOT_SOLDIER
      float build=1.+(.16*fract(variant.x*9.)-.08)*(1.-motion.w);
      p.x*=build;
      posedNormal.x/=build;
    #endif
    mat3 basis;
    if(motion.x==0.&&motion.y==0.){
      float s=sin(home.w),c=cos(home.w);
      basis=mat3(c,0.,-s,0.,1.,0.,s,0.,c);
    }else{
      vec3 s = sin(vec3(motion.x,home.w,motion.y));
      vec3 c = cos(vec3(motion.x,home.w,motion.y));
      basis = mat3(
        c.y*c.z+s.y*s.z*s.x,c.x*s.z,c.y*s.z*s.x-s.y*c.z,
        s.y*c.z*s.x-c.y*s.z,c.x*c.z,s.y*s.z+c.y*c.z*s.x,
        c.x*s.y,-s.x,c.x*c.y);
    }
    world = home.xyz + basis * p * (span * (.956+.088*variant.x));
    posedNormal=basis*posedNormal;
  }
`;

// Close infantry and riders use the same tissue maps and alloy tile as
// their articulated counterparts. Their single draw also contains metal,
// cloth and jewels, so keep the extra tissue samples inside the skin mask.
const tissue = `
  if(rankFlesh()){
    bool painted=vPortrait.z>.5;
    vec2 uv=painted?vPortrait.xy*2.1:9.*(vGrain.xy+vGrain.z*vec2(.83,-.56));
    vec4 cells=texture2D(rankSkin,uv);
    vec4 mask=painted?texture2D(rankRelief,vPortrait.xy):vec4(0.,.19,.45,1.);
    float value=dot(diffuseColor.rgb,vec3(.26,.63,.11));
    float exposed=mask.a*smoothstep(.012,.079,value);
    float oil=mask.g*exposed;
    float flush=mask.b-.45+.8*(cells.a-.5);
    // Match the Armory's pigment response under warm sunlight. The
    // underside of the visor sits inside the shadow map's normal bias.
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(value),.075*exposed);
    diffuseColor.rgb*=mix(vec3(1.),vec3(.814,.88,.919),exposed);
    if(painted) diffuseColor.rgb*=1.-.38*smoothstep(.48,.64,vPortrait.y);
    diffuseColor.rgb*=1.+exposed*(vec3(.14,-.105,-.13)*flush-vec3(.37,.47,.53)*(cells.b-.49));
    // A thinner, smoother film over the brow, cheek and bridge.
    roughnessFactor=clamp(.601-.184*oil-.21*(cells.g-.33)+.091*(1.-exposed),.33,.75);
    astraHeight=exposed*(.00041*(cells.r-.51)-.000061*mask.r);
  }
`;

// Wrap the terminator in warm light without blurring eyes or moving
// highlights. Three has already applied the actor's directional shadow.
const scatter = `
  bool rankFlesh(){ return vInlay.x>6.5/255.; }
  void illuminateRank(const in IncidentLight light,const in GeometricContext g,
                      const in PhysicalMaterial m,inout ReflectedLight lit){
    RE_Direct_Physical(light,g,m,lit);
    if(rankFlesh()){
      float edge=max(0.,1.-2.4*abs(dot(g.normal,light.direction)));
      lit.directDiffuse+=light.color*BRDF_Lambert(m.diffuseColor)*vec3(.127,.053,.019)*edge*edge;
    }
  }
  #undef RE_Direct
  #define RE_Direct illuminateRank
`;

export function material(rig, air, haze, palette, faces, textures, arms) {
  const uniforms = {
    ...air,
    palette: { value: palette },
    fixedJoint: { value: palette.userData.fixedJoint },
    span: { value: rig.unit.span },
    side: { value: rig.side },
  };
  const plate = new T.ShaderMaterial({
    uniforms,
    vertexColors: true,
    vertexShader:
      pose +
      haze +
      `
      attribute vec3 surface;
      uniform vec3 sun;
      varying vec3 paint;
      void main(){
        vec3 world,n;
        posture(world,n);
        vec3 eye = normalize(cameraPosition-world);
        float diffuse = max(0.,dot(n,sun));
        float sky = clamp(.5+.5*n.y,0.,1.);
        float shine = max(0.,dot(n,normalize(sun+eye)));
        float specular = pow(shine, mix(88.,15.,surface.y));
        float rim = pow(1. - clamp(dot(n,eye),0.,1.),3.);
        vec3 lamp = side>.5 ? vec3(1.,.125,.012) : vec3(.012,.65,1.);
        vec3 warm = vec3(1.,.84,.58);
        vec3 pigment = weathered(color,position.y);
        vec3 glint = mix(vec3(.24),pigment,surface.x);
        vec3 lit = pigment*(mix(vec3(.18,.12,.11),vec3(.58,.68,.88),sky) + warm*diffuse*1.71
          + vec3(.42,.27,.17)*max(0.,-n.y));
        lit += glint*(specular*warm*3.8 + rim*vec3(.22,.38,.64));
        lit += lamp*surface.z*(1.+motion.w);
        vec4 clip = projectionMatrix*viewMatrix*vec4(world,1.);
        paint = veil(lit,clip.w);
        gl_Position = clip;
      }`,
    fragmentShader: `
      varying vec3 paint;
      void main() {
        gl_FragColor = vec4(max(paint,vec3(0.)),1.);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }`,
  });
  const cast = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
  cast.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader =
      pose +
      shader.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed,n; posture(transformed,n);');
  };
  // In close views sample the same environment probe and per-panel PBR
  // finish as the articulated models. This keeps joints, unselected peers
  // and the focal subject under one light rig.
  const metal = textures ? finishFor(textures, arms, '', palette.userData.veil) : finish();
  if (textures) metal.defines = { ...metal.defines, CAST_FIELD: 1 };
  metal.userData.palette = uniforms.palette;
  metal.customProgramCacheKey = () => (textures ? 'cast rank' : 'rank') + !!palette.userData.portraits;
  const prepare = metal.onBeforeCompile;
  metal.onBeforeCompile = (shader) => {
    prepare(shader);
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader =
      pose +
      shader.vertexShader
        .replace('#include <color_vertex>', textures
          ? `#include <color_vertex>
            // Two samples recover the actor's own tint and the dust.
            vDust=weathered(vec3(0.),position.y);
            vTint=weathered(vec3(1.),position.y)-vDust;`
          : '#include <color_vertex>\nvColor.rgb=weathered(vColor.rgb,position.y);')
        .replace(
          '#include <beginnormal_vertex>',
          `
        #include <beginnormal_vertex>
        vec3 world;
        posture(world,objectNormal);
      `
        )
        .replace('#include <begin_vertex>', 'vec3 transformed=world;');
    if (!textures) {
      shader.uniforms.castBounce = bounce;
      shader.fragmentShader = 'uniform vec3 castBounce;\n' + shader.fragmentShader.replace('#include <aomap_fragment>', `
        #include <aomap_fragment>
        reflectedLight.indirectDiffuse+=material.diffuseColor*castBounce
          *max(0.,-inverseTransformDirection(normal,viewMatrix).y);`);
    }
    if (textures) {
      shader.vertexShader = 'varying vec3 vTint,vDust;\n' + shader.vertexShader;
      shader.fragmentShader = 'varying vec3 vTint,vDust;\n' + shader.fragmentShader.replace(
        '#include <color_fragment>',
        'diffuseColor.rgb=diffuseColor.rgb*vTint+vDust;'
      );
    }
    if (palette.userData.portraits) {
      shader.vertexShader = shader.vertexShader.replace(
        '#include <morphtarget_vertex>',
        `#include <morphtarget_vertex>
        // Inlay uses three normalized words, with implicit unit exposure.
        // Decode the UV slot after patinate sets the default finish.
        vPortrait=vec3(0.);
        if(inlay.z>.18) {
          vPortrait=vec3(inlay.xy,4.*inlay.z);
          #ifdef FOOT_SOLDIER
            vPortrait.z=1.+floor(4.*fract(variant.x*(12.69+variant.x*47.4)));
          #endif
          vInlay=vec4(7./255.,.45,0.,1.);
        }
        vGrain+=vec3(.419,.673,1.119)*(7.*inlay.z+variant.x);
        `
      );
      shader.fragmentShader =
        `uniform sampler2D rankFaces[4], rankSkin, rankRelief;
        varying vec3 vPortrait;
        ` +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `
          #include <color_fragment>
          if(vPortrait.z>.5){
            vec3 skinTone;
            if(vPortrait.z<1.5) skinTone=texture2D(rankFaces[0],vPortrait.xy).rgb;
            else if(vPortrait.z<2.5) skinTone=texture2D(rankFaces[1],vPortrait.xy).rgb;
            else if(vPortrait.z<3.5) skinTone=texture2D(rankFaces[2],vPortrait.xy).rgb;
            else skinTone=texture2D(rankFaces[3],vPortrait.xy).rgb;
            diffuseColor.rgb*=skinTone;
          }
        `
        )
        .replace('#include <normal_fragment_begin>', tissue + '\n#include <normal_fragment_begin>')
        .replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>\n' + scatter)
        .replace('#include <lights_physical_fragment>', `
          #include <lights_physical_fragment>
          if(rankFlesh()){
            material.specularColor=vec3(.023);
            material.specularF90=.61;
          }
        `)
        .replace('#include <transmission_fragment>', `
          if(rankFlesh()){
            float level=dot(totalDiffuse,vec3(.26,.63,.11));
            totalDiffuse+=reflectedLight.indirectDiffuse*(.31*(1.-smoothstep(.026,.15,level)));
            totalDiffuse/=1.+.36*smoothstep(.112,.62,level);
            totalSpecular/=1.+1.1*max3(totalSpecular);
          }
          #include <transmission_fragment>
        `);
    }
  };
  if (palette.userData.portraits) {
    metal.defines = { ...metal.defines, RANK_PORTRAIT: 1, ASTRA_CHASED: 1 };
    uniforms.rankFaces = { value: faces };
    uniforms.rankSkin = { value: skinGrain() };
    uniforms.rankRelief = { value: skinRelief() };
  }
  const { landmarks, blended } = palette.userData;
  if (blended) for (const m of [plate, cast, metal]) m.defines = { ...m.defines, CAST_BLEND: 1 };
  if (landmarks) {
    for (const [name, value] of Object.entries(landmarks)) uniforms[name] = { value };
    for (const m of [plate, cast, metal]) m.defines = { ...m.defines, FOOT_SOLDIER: 1 };
  }
  return { plate, cast, metal };
}

export function surfaces(geo, full, closeCutoff) {
  const select = detailLevels([{ geo, mat: {} }], 1, [
    [1, 5],
    [2, 6],
    [3, 6.55],
    [4, 13],
    [5, 28],
  ]);
  let tiny = select(1)[0];
  // Narrow archers need enough corners to keep the bow and torso
  // distinct. Wide decks can retain hundreds of subpixel panels.
  if (tiny.index.count < 12 * 3) tiny = select(2)[0];
  if (tiny.index.count > 60 * 3) {
    const hull = orbitalSurface(geo, 1);
    if (hull.index.count >= 12 * 3 && hull.index.count < tiny.index.count) tiny = hull;
  }
  const levels = [tiny, select(3)[0], select(4)[0], select(5)[0], geo];
  if (full) {
    // Preserve the same close sculpt, cloth pins, joints and PBR finish.
    // Remove bevels only where centering a cluster moves a corner < .65px.
    const close = detailLevels([{ geo: full, mat: {} }], 1, [[closeCutoff, closeCutoff * 0.81]]);
    levels.push(close(closeCutoff)[0], full);
  }
  return levels;
}

export function rankRows(geo, capacity) {
  const rankStride = geo.attributes.flex ? 12 : 10;
  const rows = new T.InstancedInterleavedBuffer(new Float32Array(rankStride * capacity), rankStride).setUsage(
    T.DynamicDrawUsage
  );
  geo.setAttribute('home', new T.InterleavedBufferAttribute(rows, 4, 0));
  geo.setAttribute('motion', new T.InterleavedBufferAttribute(rows, 4, 4));
  geo.setAttribute('variant', new T.InterleavedBufferAttribute(rows, rankStride - 8, 8));
  return rows;
}

export function batch(scene, source, capacity, { plate, cast, metal }, close = false) {
  const geo = new T.InstancedBufferGeometry();
  geo.index = source.index;
  geo.attributes = { ...source.attributes };
  const rows = rankRows(geo, capacity);
  const body = new T.Mesh(geo, close ? metal : plate);
  body.receiveShadow = close;
  body.customDepthMaterial = cast;
  body.frustumCulled = false;
  body.visible = false;
  scene.add(body);
  return { body, rows, count: 0 };
}

// The soft core stays under each actor even when flat sunlight throws the
// full body shadow several strides away. Sky lanes cast a broader penumbra.
export function contacts(scene, capacity, uniforms) {
  const geo = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2));
  const rows = new T.InstancedBufferAttribute(new Float32Array(capacity * 4), 4).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('floorSize', rows);
  const body = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      vertexShader: `
      attribute vec4 floorSize;
      uniform float density;
      varying vec3 shadow;
      void main(){
        vec3 world=floorSize.xyz+position*abs(floorSize.w);
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
        float distanceFade = gl_Position.w*density;
        shadow=vec3(uv*2.-1.,(floorSize.w<0.?.26:.64)*exp(-distanceFade*distanceFade));
      }`,
      fragmentShader: `
      varying vec3 shadow;
      void main(){
        gl_FragColor=vec4(.025,.012,.023,shadow.z*(1.-smoothstep(.01,1.,dot(shadow.xy,shadow.xy))));
      }`,
    })
  );
  body.frustumCulled = false;
  body.renderOrder = -1;
  scene.add(body);
  return { body, rows, count: 0 };
}
