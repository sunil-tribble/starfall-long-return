// One palette row per posed actor, independent of instance order. Shadow
// culling and LOD splits copy the signed row address with surfaceState.
// Existing orbit/film rows use a nonnegative seed instead of a live pose.
export function palette(size, rigidRoot = false) {
  const T = globalThis.THREE;
  const width = 3 * size;
  let capacity = 0,
    count = 0,
    reserved = 0,
    data;
  const poses = { value: null };
  const texel = { value: new T.Vector2() };
  function grow() {
    capacity = Math.max(4, 2 * capacity);
    const floats = new Float32Array(capacity * width * 4);
    if (data) floats.set(data);
    data = floats;
    poses.value?.dispose();
    poses.value = new T.DataTexture(data, width, capacity, T.RGBAFormat, T.FloatType);
    texel.value.set(1 / width, 1 / capacity);
  }
  grow();
  return {
    // Long shots share the first rows across frames and cameras. A close
    // actor must append behind those poses even after the texture grows.
    reserve() {
      reserved = count;
    },
    reset() {
      count = reserved;
    },
    write(bones) {
      const growing = count === capacity;
      if (growing) grow();
      let i = count * width * 4;
      for (const m of bones) {
        const e = m.elements;
        for (let axis = 0; axis < 3; axis++) {
          data[i++] = e[axis];
          data[i++] = e[axis + 4];
          data[i++] = e[axis + 8];
          data[i++] = e[axis + 12];
        }
      }
      if (count === reserved || growing) poses.value.needsUpdate = true;
      return -(count++ + 0.5);
    },
    bind(shader, color) {
      shader.uniforms.rigidRoot = { value: rigidRoot };
      shader.uniforms.bones = poses;
      shader.uniforms.boneTexel = texel;
      shader.vertexShader = (color ? '#define ARMADA_COLOR\n' : '') + fetchRows + shader.vertexShader;
    },
  };
}

const fetchRows = `
#define ARMADA_POSE
uniform highp sampler2D bones;
uniform bool rigidRoot;
uniform vec2 boneTexel;
vec4 poseRow(vec4 pair, float actor, float line) {
  vec2 uv=vec2(pair.x*3.+.5+line,-actor)*boneTexel;
  vec4 row=texture2D(bones,uv);
  if(pair.z>0.){
    uv.x=(pair.y*3.+.5+line)*boneTexel.x;
    row=mix(row,texture2D(bones,uv),pair.z);
  }
  return row;
}
`;

// Rigid plates use three texture reads. Organics and joint cuffs blend
// two adjacent transforms. Lighting follows the same joints as the depth pass.
export const moveVertex = `
#ifdef ARMADA_POSE
if(surfaceState.x<0.) {
  // Airframe posture keeps bone zero at identity. Rotor and wing blends
  // still use the palette, even when their first joint is the root.
  if(rigidRoot && joint.x==0. && joint.z==0.) {
    #ifdef ARMADA_COLOR
    objectNormal=normalize(normal);
    #endif
  } else {
    vec4 rx=poseRow(joint,surfaceState.x,0.);
    vec4 ry=poseRow(joint,surfaceState.x,1.);
    vec4 rz=poseRow(joint,surfaceState.x,2.);
    vec4 bindPoint=vec4(position,1.);
    transformed=vec3(dot(rx,bindPoint),dot(ry,bindPoint),dot(rz,bindPoint));
    #ifdef ARMADA_COLOR
    objectNormal=normalize(vec3(dot(rx.xyz,normal),dot(ry.xyz,normal),dot(rz.xyz,normal)));
    #endif
  }
} else if(joint.w==1. || joint.w==2.) {
  // The detached interceptor formation in the orbital close-up.
  transformed.y+=.26*abs(position.x)*sin(clockTick*.63+surfaceState.x*6.28);
}
#endif
`;

export function bindPoseDepth(batch, atlas) {
  const depth = batch.customDepthMaterial;
  const original = depth.onBeforeCompile;
  depth.onBeforeCompile = (shader) => {
    original(shader);
    atlas.bind(shader, false);
  };
}
