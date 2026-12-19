// The exported path runs from the rim of an instrument to its focal point.
// Leave enough space after the wave for its tail to fade before the loop.
export function bindPulse(batch, clock, color) {
  const { material } = batch;
  const compile = material.onBeforeCompile.bind(material);
  const key = material.customProgramCacheKey() + '-pulse';
  material.customProgramCacheKey = () => key;
  material.onBeforeCompile = (shader, renderer) => {
    compile(shader, renderer);
    shader.uniforms.wave = { value: color };
    shader.uniforms.pulseTime = clock;
    shader.vertexShader =
      'attribute float _pulsepath; varying float path;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\npath=_pulsepath;');
    shader.fragmentShader =
      'uniform float pulseTime; uniform vec3 wave; varying float path;\n' +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `
        #include <emissivemap_fragment>
        float age=pulseTime-path;
        float peak=smoothstep(-.11,.014,age)*(1.-smoothstep(.014,.33,age));
        // Hold the white crest while the blades are fully spread.
        float focus=smoothstep(.77,.99,path)*smoothstep(.827,1.,pulseTime)*
          (1.-smoothstep(1.145,1.328,pulseTime));
        diffuseColor.rgb*=.44+.56*peak;
        totalEmissiveRadiance*=.106;
        totalEmissiveRadiance+=wave*(peak*3.75+focus*4.8)+vec3(.75,.89,1.)*focus;
      `,
      );
  };
}

// Rigid segments share the leg palette's body translation. Add the local
// displacement after that step so tipping the mirror never changes its gait.
const irisPose = `
  uniform float irisTime;
  uniform float irisSpan;
  uniform vec3 opticalAxis;
  attribute vec3 _iris;
  vec3 irisDelta(vec3 value, bool surface) {
    float blade=_iris.x;
    if (blade==0.) return vec3(0.);
    vec3 u=vec3(1.,0.,0.), v=vec3(0.,opticalAxis.z,-opticalAxis.y);
    float turn;
    if(blade>0.) {
      float a=(blade-1.)*1.0471975512;
      u=cos(a)*u+sin(a)*v;
      v=opticalAxis;
      float open=smoothstep(.005,.70,irisTime)*(1.-smoothstep(1.095,1.405,irisTime));
      turn=(1.-open)*.588;
    } else {
      // Matching angular symmetry closes the cycle at the replay wrap.
      turn=(irisTime+.15)/1.56*(blade< -1.5 ? -2.0943951024 : 1.5707963268);
    }
    vec2 q=surface?vec2(dot(value,u),dot(value,v)):_iris.yz*irisSpan;
    vec2 d=(cos(turn)-1.)*q+sin(turn)*vec2(-q.y,q.x);
    return d.x*u+d.y*v;
  }
`;
export function bindIris(batch, clock, span) {
  const axis = new globalThis.THREE.Vector3().fromArray(batch.material.userData.irisAxis);
  for (const mat of [batch.material, batch.customDepthMaterial]) {
    const compile = mat.onBeforeCompile.bind(mat);
    const key = mat.customProgramCacheKey() + '-iris';
    mat.customProgramCacheKey = () => key;
    mat.onBeforeCompile = (shader, renderer) => {
      compile(shader, renderer);
      shader.uniforms.irisTime = clock;
      shader.uniforms.irisSpan = { value: span };
      shader.uniforms.opticalAxis = { value: axis };
      shader.vertexShader =
        irisPose +
        shader.vertexShader
          .replace(
            '#include <morphnormal_vertex>',
            `#include <morphnormal_vertex>
          objectNormal+=irisDelta(objectNormal,true);`,
          )
          .replace(
            '#include <morphtarget_vertex>',
            `#include <morphtarget_vertex>
          transformed+=irisDelta(position,false);`,
          );
    };
  }
}
