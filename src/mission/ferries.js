import { DT } from './state.js';
import { harborModel } from '../armada/models.js';
// The extraction schedule and every pose are on the mission clock, including
// on a fresh load mid-flight. Escaping ships never enter the controllable unit batches.
export const departures = [300, 480, 600, 850, 1060, 1200];

const T = globalThis.THREE;
const { sin, cos } = Math;

const hinge = `
  uniform float vector;
  mat2 swivel(float a) { return mat2(cos(a),-sin(a),sin(a),cos(a)); }
  mat2 tilt() { return swivel(1.18*(1.-vector)); }
`;

function exhaust(wakes, faction) {
  // View-facing wakes in a single strip batch. As thrust builds, the
  // nozzles vector from lift to forward flight.
  const geo = new T.PlaneGeometry(1, 1);
  const mat = new T.ShaderMaterial({
    uniforms: { power: { value: 0 }, vector: { value: 1 }, clock: { value: 0 } },
    vertexShader:
      hinge +
      `
      uniform float power,clock;
      varying vec2 v;
      void main(){
        float side = instanceMatrix[3].x;
        vec4 origin = modelViewMatrix*vec4(instanceMatrix[3].xyz,1.);
        vec3 axis = mat3(modelViewMatrix)*vec3(0.,tilt()*vec2(0.,-1.));
        vec2 across = vec2(axis.y,-axis.x)/max(length(axis.xy),.0001);
        float size = (.56+1.34*power)*(1.+.056*sin(clock*18.+side));
        v=vec2(position.x*2.,position.y+.5);
        origin.xyz+=axis*v.y*size;
        origin.xy+=across*position.x*.64;
        gl_Position=projectionMatrix*origin;
      }`,
    fragmentShader: `
      uniform float power,clock;
      varying vec2 v;
      void main(){
        float t=v.y;
        float r=abs(v.x)*(1.+1.9*t);
        float pulse=.92+.08*sin(29.*t-12.*clock);
        float core=1.-smoothstep(.0,.4*pulse,r);
        float glow=exp(-3.9*r);
        ${
          [
            'vec3 color=mix(vec3(.02,.34,1.),vec3(.8,1.,1.),core*(1.-t));',
            `core*=.45+.45*sin(18.*t-6.*clock+4.*v.x);
           vec3 color=mix(vec3(.94,.045,.01),vec3(1.,.64,.26),core);`,
            `float thread=abs(v.x-.22*sin(11.*t-3.*clock));
           core=.73*exp(-22.*thread);
           vec3 color=mix(vec3(.36,.22,1.),vec3(1.,.81,.35),core*1.34);`,
          ][faction]
        }
        float falloff=(1.-t)*(1.-t)*smoothstep(0.,.048,t)*(1.-smoothstep(.61,1.,r));
        gl_FragColor=vec4(color,(glow+core)*falloff*(.96+.74*power));
      }`,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
  });
  mat.forceSinglePass = true;
  const jets = new T.InstancedMesh(geo, mat, wakes.length);
  wakes.forEach((point, i) => jets.setMatrixAt(i, new T.Matrix4().setPosition(point)));
  // The bound includes both nozzle offsets, the full-power pulse and the
  // half-width of each view-facing strip at every thrust angle.
  geo.boundingSphere = new T.Sphere(new T.Vector3(0, -0.7, -1.65), 2.3);
  jets.frustumCulled = true;
  return jets;
}

function ease(t) {
  const p = Math.max(0, Math.min(1, t));
  return p * p * (3 - 2 * p);
}

export function createFerry(field, livery) {
  // The wake uses seconds. The hull shares the Citadel's tick-based drives.
  const clock = {
    get value() {
      return plume.clock.value / DT;
    },
  };
  const { parts, unit, wakes, detail } = harborModel(field, 'ferry', clock);
  const jets = exhaust(wakes, unit.faction);
  const plume = jets.material.uniforms;
  const body = new T.Group();
  body.name = unit.name;
  body.add(...parts, jets);
  const paint = livery ? new T.Color(livery).convertSRGBToLinear() : null;
  function identify(flight) {
    if (body.userData.flight === flight) return;
    body.userData.flight = flight;
    const tint = parts[0].material.color;
    tint
      .setRGB(1, 1, 1)
      .lerp(paint ?? new T.Color([0xf98443, 0x65caff, 0xbca7ff][flight % 3]), paint ? 0.28 : 0.14);
  }
  return { body, plume, identify, wakes, detail, span: unit.span };
}

export function createFerries(field) {
  const { body, plume, identify, detail } = createFerry(field);
  field.scene.add(body);
  return (time) => {
    // Change vessels off map, then decelerate the next one into the berth.
    let flight = 0;
    while (flight < departures.length && time >= departures[flight] + 16) flight++;
    body.visible = flight < departures.length;
    if (!body.visible) return;
    identify(flight);
    const t = time - departures[flight],
      approach = flight ? Math.min(0, time - departures[flight - 1] - 30) : 0;
    const rise = ease((t + 8) / 7),
      speed = ease((t + 5) / 7),
      climb = Math.max(0, t + 4);
    const heading = 1.79 + 0.07 * sin(3.7 * flight),
      arc = 0.24 * sin(2.3 * flight + 0.44);
    const run = 0.31 * climb * climb - 0.28 * approach * approach;
    const progress = Math.min(1, climb / 13);
    const turn = arc * ease(progress);
    // Face along the tangent, including the angular velocity of the turn.
    const yaw = heading + turn + Math.atan(3 * arc * progress * progress * (1 - progress));
    const y =
      0.79 + 0.04 * sin(time * 1.53) + 1.42 * rise + 0.023 * climb * climb + 0.028 * approach * approach;
    body.position.set(6.58 + run * sin(heading + turn), y, 48.62 + run * cos(heading + turn));
    detail(field.distance < 13 && field.camera.position.distanceToSquared(body.position) < 225);
    body.rotation.set(
      0.015 * sin(time * 1.18) - 0.127 * speed,
      yaw,
      0.025 * sin(time * 1.57) - arc * sin(Math.PI * ease(climb / 14)),
      'YXZ',
    );
    plume.clock.value = time;
    plume.power.value = 0.5 * rise + 0.5 * speed + 0.34 * ease(-approach / 5);
    plume.vector.value = speed + ease(-approach / 4);
  };
}
