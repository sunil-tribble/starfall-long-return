import { prepareVisibility } from './visibility.js';
import { express } from './express.js';
import { street } from './street.js';
import { falls } from './falls.js';
import { articulate } from './articulation.js';
import { district } from './district.js';
import { soundField } from './acoustics.js';
import { lens } from './lens.js';
import { layout } from './layout.js';
import { sky } from './sky.js';
import { life } from './life.js';
import { city } from './city.js';
import { canopy } from './canopy.js';
import { wind } from './wind.js';
import { rain } from '../armor.js';
import { groundRain } from './ground.js';

const T = globalThis.THREE;
const palette = (day, night) => [new T.Color(day), new T.Color(night)];
const light = palette(0xffc084, 0x99adff),
  mist = palette(0x7591a3, 0x1b3054),
  crown = palette(0x8bbfe7, 0x647fc1),
  earth = palette(0x897668, 0x664269),
  edge = palette(0x80d6ff, 0x53edff);
function tint(target, colors, ratio) {
  target.copy(colors[0]).lerp(colors[1], ratio);
}

export async function createWorld({ field, size, env, mission, nodes, height }) {
  const { scene, renderer, key, camera } = field;
  const steppe = scene.userData.region?.steppe;
  const plan = steppe ? { night: false, orbital: false } : layout(size, mission, nodes);
  const low = !field.enhanced;
  const wet = [4, 8, 11, 21].includes(mission);
  const weather = { rain: wet ? 1 : 0, darkness: plan.night ? 1 : wet ? 0.71 : 0 };
  const baseline = { ...weather };
  const hemi = scene.children.find((o) => o.isHemisphereLight);
  const rim = scene.children.find((o) => o.isDirectionalLight && o !== key);
  let acoustic;
  const ctx = {
    field,
    size,
    env,
    mission,
    nodes,
    height,
    renderer,
    low,
    weather,
    layout: plan,
    impact(...args) {
      acoustic?.impact(...args);
    },
  };
  const layers = {};
  async function build(name, init) {
    if (steppe && init !== sky && init !== wind) return;
    const group = new T.Group();
    group.name = 'Verdant / ' + name;
    scene.add(group);
    layers[name] = await init({ ...ctx, scene: group });
  }
  await Promise.all([
    build('sky', sky),
    build('street', street),
    build('falls', falls),
    build('district', district),
    build('express', express),
    build('city', city),
    build('canopy', canopy),
    build('life', life),
    build('wind', wind),
  ]);
  if (layers.city) {
    layers.district.downtown(layers.city);
    articulate(layers.city.hero);
  }
  const visibility = prepareVisibility(field, layers);
  const enhanced = low ? null : lens(field);
  const head = new T.Color();
  const visibleLayers = Object.values(layers);
  let mode = 'battle',
    seconds,
    season;
  const climate = [key, hemi, rim];
  return {
    layers,
    visibility,
    weather,
    baseline,
    plan,
    low,
    sound(enabled) {
      if (enabled && layers.express && !acoustic && globalThis.AudioContext) {
        try {
          acoustic = soundField(height, plan);
        } catch (err) {
          console.warn('Spatial audio unavailable', err);
        }
      }
      acoustic?.set(enabled);
    },
    frame(type, time) {
      mode = type;
      seconds = time;
    },
    restore() {
      Object.assign(weather, baseline);
      if (season) {
        climate.forEach((light, i) => {
          light.color.copy(season[i].color);
          light.intensity = season[i].intensity;
        });
        hemi.groundColor.copy(season[1].groundColor);
        scene.fog.color.copy(head);
        season = null;
      }
      mode = 'battle';
      seconds = undefined;
    },
    stats() {
      return {
        mode,
        rain: weather.rain,
        daylight: 1 - weather.darkness,
        wind: layers.wind.backend,
        audio: acoustic?.stats(),
        triangles: renderer.info.render.triangles,
        draws: renderer.info.render.calls,
        low,
      };
    },
    render(tick) {
      const t = seconds ?? tick / (mission === 0 ? 60 : 20);
      const cinematic = mode !== 'battle';
      if (cinematic && !season) {
        season = climate.map((l) => l.clone());
        head.copy(scene.fog.color);
      }
      if (mission <= 1 || cinematic) {
        const night = weather.darkness;
        tint(key.color, light, night);
        tint(rim.color, edge, night);
        tint(hemi.color, crown, night);
        tint(hemi.groundColor, earth, night);
        tint(scene.fog.color, mist, night);
        key.intensity = 3.53 - 2.47 * night;
        hemi.intensity = 0.56 - 0.201 * night;
        rim.intensity = 0.79 - 0.38 * night;
        scene.fog.color.multiplyScalar(1 - 0.59 * night);
        if (field.filming) {
          key.color.setHex(0xffaa66);
          key.intensity = 2.27;
          hemi.color.setHex(0x7ca5df);
          hemi.groundColor.setHex(0x755448);
          rim.intensity = .85;
        }
      }
      rain.value = groundRain.value = weather.rain;
      // The steppe overview pulls much farther back than the harbor camera.
      // Cap the fog across the active ranks as the eye climbs.
      scene.fog.density = steppe
        ? Math.min(0.6 / size, 0.21 / field.distance)
        : (cinematic ? 0.0101 : 0.008) + weather.rain * 0.005;
      for (const layer of visibleLayers) layer.update?.(t, camera, mode, visibility.view);
      visibility.update();
      acoustic?.update(t, camera, weather, layers.express.focus(t));
      const batch = renderer.info;
      const before = batch.autoReset;
      batch.autoReset = false;
      batch.reset();
      try {
        if (enhanced && !renderer.getScissorTest()) enhanced(weather, cinematic || field.filming || !!field.unitView, t);
        else renderer.render(scene, camera);
      } finally {
        batch.autoReset = before;
      }
    },
  };
}
