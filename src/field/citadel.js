// One cycle per 96 replay ticks. The crystal, turbine and fans complete whole
// revolutions in twenty cycles, so the bounded clock also wraps on a seek.
export function citadelPhase(tick) {
  return (tick % 1920) * (Math.PI / 48);
}

// The generator stores the horizontal displacement from each spindle axis
// in _drive.xy. Preserve the rest pose in the plating shader's hull space.
// Both the color and depth passes evaluate the same rigid transform.
const drive = `
  float circuit = _drive.z;
  float rise = .5 - .5*cos(powerPhase);
  float angle = circuit == 1. ? .25*powerPhase :
                circuit == 2. ? -1.5*powerPhase :
                circuit == 3. ? .10*powerPhase : 0.;
  float cs = cos(angle), sn = sin(angle);
  mat2 spin = mat2(cs,sn,-sn,cs);
  vCircuit = vec2(circuit,position.y/footprint);
`;

const emission = `
  float id = vCircuit.x;
  float z = vCircuit.y;
  if (id > .5 && id < 1.5) {
    float spark = pow(.5-.5*cos(powerPhase),4.);
    totalEmissiveRadiance += vec3(.062,.48,.77)*spark;
  } else if (id > 3.5 && id < 4.5) {
    // A bright leading edge runs down each fin as the crystal crests.
    float wave = pow(.5+.5*cos(powerPhase+z*8.-1.8),9.);
    totalEmissiveRadiance = totalEmissiveRadiance*(.25+1.7*wave)+vec3(.07,.58,.97)*wave;
  } else if (id > 4.5) {
    // Hot gas moves up each stack. The reaction chamber breathes in phase.
    float heat = .5+.5*cos(powerPhase*2.-(id < 5.5 ? z*24. : 0.));
    totalEmissiveRadiance *= .33+1.03*heat;
    totalEmissiveRadiance += vec3(.31,.069,.006)*heat;
  }
`;

function install(mat, clock, depth) {
  const compile = mat.onBeforeCompile.bind(mat);
  const key = mat.customProgramCacheKey() + '-citadel';
  mat.customProgramCacheKey = () => key;
  mat.onBeforeCompile = (shader, renderer) => {
    compile(shader, renderer);
    shader.uniforms.powerPhase = clock;
    shader.uniforms.footprint = { value: globalThis.StarfallRoster.lengths[6] };
    const shared = 'uniform float powerPhase; varying vec2 vCircuit;\n';
    shader.vertexShader =
      shared +
      'uniform float footprint; attribute vec3 _drive;\n' +
      shader.vertexShader
        .replace('void main() {', 'void main() {' + drive)
        .replace(
          '#include <beginnormal_vertex>',
          `#include <beginnormal_vertex>
        objectNormal.xz = spin*objectNormal.xz;`,
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
        transformed.xz += footprint*(spin*_drive.xy-_drive.xy);
        if (circuit == 1.) transformed.y += footprint*.039*rise;`,
        );
    if (!depth)
      shader.fragmentShader =
        shared +
        shader.fragmentShader.replace(
          '#include <emissivemap_fragment>',
          '#include <emissivemap_fragment>' + emission,
        );
  };
}

export function bindCitadel(batch, clock) {
  if (!batch.geometry.hasAttribute('_drive')) return;
  const T = globalThis.THREE;
  batch.customDepthMaterial = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
  install(batch.material, clock, false);
  install(batch.customDepthMaterial, clock, true);
}

// Socket coordinates live in the GLB. The tilt, centering and scale of power
// effects use the same transforms as the opaque castings and their shadows.
export function citadelSources(side, anchor) {
  const core = anchor('Core'),
    point = core.clone();
  if (side) return { core, point, vents: Array.from({ length: 4 }, (_, i) => anchor('Exhaust' + i)) };
  const fins = Array.from({ length: 3 }, (_, i) =>
    Array.from({ length: 5 }, (_, j) => anchor('Fin' + i + '_' + j)),
  );
  return { core, point, fins };
}

const TAU = 2 * Math.PI;
export function emitCitadel({ hot, smoke }, hull, span, { core, point, fins, vents }, phase) {
  point.copy(core);
  if (fins) {
    const rise = 0.5 - 0.5 * Math.cos(phase);
    point.y += span * 0.039 * rise;
    point.applyMatrix4(hull);
    hot.write(point.x, point.y, point.z, span * 0.48, span * 0.55, 0x259fff, 0.27 + 0.74 * rise ** 4);
    // Solve the same traveling wave as the fin material for the spill center.
    const y = (((((1.8 - phase) % TAU) + TAU) % TAU) * span) / 8;
    for (const track of fins) {
      const edge = Math.min(y - track[0].y, track.at(-1).y - y) / span;
      if (edge <= 0) continue;
      for (let i = 1; i < track.length; i++) {
        const a = track[i - 1],
          b = track[i];
        if (y > b.y) continue;
        point.lerpVectors(a, b, (y - a.y) / (b.y - a.y)).applyMatrix4(hull);
        hot.write(
          point.x,
          point.y,
          point.z,
          span * 0.22,
          span * 0.22,
          0x30caff,
          0.78 * Math.min(1, edge * 22),
        );
        break;
      }
    }
    return;
  }
  point.applyMatrix4(hull);
  const heat = 0.5 + 0.5 * Math.cos(phase * 2);
  hot.write(point.x, point.y, point.z, span * 0.38, span * 0.28, 0xff7621, 0.46 + 0.42 * heat);
  for (let i = 0; i < vents.length; i++) {
    point.copy(vents[i]).applyMatrix4(hull);
    const cycle = phase / TAU + i * 0.25;
    hot.write(point.x, point.y, point.z, span * 0.2, span * 0.16, 0xff7623, 0.18 + 0.25 * heat);
    // Four overlapping wisps per vent. Position is analytic at any replay
    // tick, so a seek never has to simulate or replay a particle history.
    for (let j = 0; j < 4; j++) {
      const t = (cycle + j * 0.25) % 1;
      const width = span * (0.091 + 0.154 * t);
      const alpha = Math.sin(t * Math.PI) * (0.087 + 0.19 * (1 - t));
      const drift = t * t * span * 0.083;
      smoke.write(
        point.x + drift,
        point.y + t * span * 0.242,
        point.z - 0.69 * drift,
        width,
        width * 1.24,
        0xabb7c4,
        alpha,
        1,
        i * 4 + j,
        t,
        i + j + t * 1.2,
      );
    }
  }
}
