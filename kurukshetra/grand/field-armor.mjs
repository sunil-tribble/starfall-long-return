import { detailLevels, orbitalSurface } from '../src/field/lod.mjs';

import { skinShader } from './field-palette.mjs';
import { finish } from '../models/index.mjs';

const T = globalThis.THREE;

// Use the same articulated posture and YXZ basis for the armor and shadow.
const pose =
  skinShader +
  `
  attribute vec4 home,motion;
  uniform float span;
  void posture(out vec3 world,out vec3 posedNormal) {
    vec3 p=position;
    posedNormal=normal;
    skin(motion.z,p,posedNormal);
    vec3 s = sin(vec3(motion.x,home.w,motion.y));
    vec3 c = cos(vec3(motion.x,home.w,motion.y));
    mat3 basis = mat3(
      c.y*c.z+s.y*s.z*s.x,c.x*s.z,c.y*s.z*s.x-s.y*c.z,
      s.y*c.z*s.x-c.y*s.z,c.x*c.z,s.y*s.z+c.y*c.z*s.x,
      c.x*s.y,-s.x,c.x*c.y);
    world = home.xyz + basis * p * span;
    posedNormal=basis*posedNormal;
  }
`;

export function material(rig, air, haze, palette) {
  const uniforms = {
    ...air,
    palette: { value: palette },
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
      uniform float side;
      varying vec3 paint;
      void main(){
        vec3 world,n;
        posture(world,n);
        vec3 eye = normalize(cameraPosition-world);
        vec3 sun = normalize(vec3(11.,22.,-34.));
        float diffuse = max(0.,dot(n,sun));
        float sky = clamp(.5+.5*n.y,0.,1.);
        float shine = max(0.,dot(n,normalize(sun+eye)));
        float specular = pow(shine, mix(88.,15.,surface.y));
        float rim = pow(1. - clamp(dot(n,eye),0.,1.),3.);
        vec3 lamp = side>.5 ? vec3(1.,.125,.012) : vec3(.012,.65,1.);
        vec3 warm = vec3(1.,.84,.58);
        vec3 glint = mix(vec3(.24),color,surface.x);
        vec3 lit = color*(mix(vec3(.18,.12,.11),vec3(.58,.68,.88),sky) + warm*diffuse*1.71);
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
  const metal = finish();
  const prepare = metal.onBeforeCompile;
  metal.onBeforeCompile = (shader) => {
    prepare(shader);
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader =
      pose +
      shader.vertexShader
        .replace(
          '#include <beginnormal_vertex>',
          `
        #include <beginnormal_vertex>
        vec3 world;
        posture(world,objectNormal);
      `
        )
        .replace('#include <begin_vertex>', 'vec3 transformed=world;');
  };
  return { plate, cast, metal };
}

export function surfaces(geo) {
  const select = detailLevels([{ geo, mat: {} }], 1, [
    [1, 6],
    [2, 13],
    [3, 29],
  ]);
  const orbital = orbitalSurface(geo, 1),
    tiny = select(1)[0];
  // A thin flying wing can collapse to zero faces on the orbital grid,
  // in which case orbitalSurface returns the full-resolution geometry.
  return [orbital.index.count < tiny.index.count ? orbital : tiny, tiny, select(2)[0], select(3)[0], geo];
}

export function batch(scene, source, capacity, { plate, cast, metal }, close = false) {
  const geo = new T.InstancedBufferGeometry();
  geo.index = source.index;
  geo.attributes = { ...source.attributes };
  const rows = new T.InstancedInterleavedBuffer(new Float32Array(8 * capacity), 8).setUsage(
    T.DynamicDrawUsage
  );
  geo.setAttribute('home', new T.InterleavedBufferAttribute(rows, 4, 0));
  geo.setAttribute('motion', new T.InterleavedBufferAttribute(rows, 4, 4));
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
        shadow.z *= exp(-distanceFade*distanceFade);
        shadow=vec3(uv*2.-1.,floorSize.w<0.?.26:.64);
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
