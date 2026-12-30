import { field } from './surface-field.mjs';
import { planes } from './faces-likeness.mjs';

const T = globalThis.THREE;
const ids = Object.keys(planes).sort();
let fields;

function shared() {
  return fields ??= {
    grain: field(new URL('../art/skin-grain.webp', import.meta.url), [131,84,125,128], true),
    relief: field(new URL('../art/skin-relief.webp', import.meta.url), [0,82,115,237]),
    survey: field(new URL('../art/skin-survey.jpg', import.meta.url), [128,128,128,255]),
  };
}

export const skinGrain = () => shared().grain.texture;
export const skinRelief = () => shared().relief.texture;

// tools/astra/skin-survey.mjs samples the center pixel of each 3x3 cell
// in a 1024px portrait, with four outer padding texels on the atlas.
export function surveyTile(portrait) {
  const index = ids.indexOf(portrait);
  if (index < 0) throw Error('No measured portrait for ' + portrait);
  shared();
  const origin = 4 + .5 - 3.5/3;
  return new T.Vector2(index % 6 * 340 + origin, Math.floor(index/6) * 340 + origin);
}

export function bindSurvey(uniforms, tile) {
  uniforms.skinSurvey = { value: shared().survey.texture };
  uniforms.skinTile = { value: tile };
}

export async function prepareSkin(renderer) {
  if (!fields) return;
  for (const texture of await Promise.all(Object.values(fields).map(f => f.loaded))) {
    if (texture) renderer.initTexture(texture);
  }
}
