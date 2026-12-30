// The support half-cycle moves backward at ground speed. A quintic swing
// returns the free leg with matching velocity and acceleration at contact.
export function strideOffset(phase, swing = Math.max(0, 2 * phase - 1)) {
  return 0.25 - phase + swing ** 3 * (10 + swing * (6 * swing - 15));
}

// Formation pace already scales the odometer. Blending the support
// stroke by that speed a second time would slide the planted foot.
export function strideBlend(a, b, t) {
  return (a.speed > 0 ? 1 - t : 0) + (b.speed > 0 ? t : 0);
}

// Palette rows store three RGBA texels per joint. Both the lighting and
// depth shaders sample the same frame, including during stance transitions.
function skin(material, rig) {
  const compile = material.onBeforeCompile.bind(material);
  const key = material.customProgramCacheKey() + '-gait-' + rig.width;
  material.customProgramCacheKey = () => key;
  material.onBeforeCompile = (shader, renderer) => {
    compile(shader, renderer);
    shader.uniforms.poses = { value: rig.map };
    shader.vertexShader =
      `
      uniform sampler2D poses;
      attribute float gaitBone;
      attribute vec4 gait;
      vec4 rowAt(float n) {
        float x=(gaitBone*3.+n+.5)/${rig.width}.;
        return mix(texture2D(poses,vec2(x,gait.y)),texture2D(poses,vec2(x,gait.x)),gait.z);
      }
      ` +
      shader.vertexShader
        .replace(
          'void main() {',
          `void main() {
          vec4 jointX=rowAt(0.),jointY=rowAt(1.),jointZ=rowAt(2.);
        `,
        )
        .replace(
          '#include <beginnormal_vertex>',
          `#include <beginnormal_vertex>
          objectNormal=mix(objectNormal,vec3(dot(jointX.xyz,normal),dot(jointY.xyz,normal),dot(jointZ.xyz,normal)),gait.w);
        `,
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          vec4 bindPoint=vec4(position,1.);
          transformed=mix(transformed,vec3(dot(jointX,bindPoint),dot(jointY,bindPoint),dot(jointZ,bindPoint)),gait.w);
        `,
        );
  };
}

export function bindGait(batch, rig) {
  const T = globalThis.THREE;
  if (batch.geometry.attributes.position.count !== rig.weights.length)
    throw Error('Every vertex needs one rigid joint.');
  const data = new T.InstancedBufferAttribute(new Float32Array(batch.instanceMatrix.count * 4), 4);
  data.setUsage(T.DynamicDrawUsage);
  batch.geometry.setAttribute('gaitBone', new T.BufferAttribute(rig.weights, 1));
  batch.geometry.setAttribute('gait', data);
  batch.customDepthMaterial = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
  skin(batch.material, rig);
  skin(batch.customDepthMaterial, rig);
  const { steps, height, cadence = 0.097, idle = 0.018 } = rig;
  batch.step = (id, tick, speed, amount, preview, samples) => {
    // Campaign walkers have a fixed-step odometer. Film and inspection
    // have independent clocks, including seeks into an uncached shot.
    const current = samples?.rows[9].steering?.get(id);
    let phase = tick * cadence;
    if (preview !== undefined) phase = preview * rig.previewCadence;
    else if (current && rig.stride) {
      const next = samples.rows[10]?.steering.get(id) ?? current;
      phase = (current.travel + samples.alpha * (next.travel - current.travel)) / rig.stride;
      speed = strideBlend(current, next, samples.alpha);
    }
    const stride = (phase + id * 0.61803398875) % 1;
    const rest = (tick * idle + id * 0.384) % 1;
    data.setXYZW(
      batch.count,
      (stride * steps + 0.5) / height,
      0.5 + (rest * steps + 0.5) / height,
      speed,
      amount,
    );
  };
}
