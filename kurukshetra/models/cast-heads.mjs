// Champions' portraits. Each face is a professional scan-based model, USC's
// ICT FaceKit, shaped and painted after the champion's own picture. Lids,
// brows, lips and jaw move through scanned expressions on the clock of the
// sculpted faces, so breath, effort and pain still read in a duel.
import { blank, castFor, expressive, finishFor } from './cast.mjs';
import { atelier } from './faces-atelier.mjs';
import { peacock } from './faces-crown.mjs';
import { performance } from './faces-expression.mjs';

const T = globalThis.THREE;
const { sin, max, min, floor } = Math;
const clamp = (t) => min(1, max(0, t));
const smooth = (t) => clamp(t) ** 2 * (3 - 2 * clamp(t));
const chance = (n) => { const v = sin(n * 127.1) * 43758.5453; return v - floor(v); };

// Eyes rest on a point, then jump to the next one within a few frames.
function glance(t, seed) {
  const beat = t / 1.7 + seed * 11, step = floor(beat), ease = smooth((beat - step) / 0.05);
  const aim = (n, k) => (chance(n * k + seed) - 0.5) * (chance(n + 5) > 0.45 ? 1 : 0.25);
  return [3.7, 9.1].map((k) => aim(step - 1, k) + (aim(step, k) - aim(step - 1, k)) * ease);
}

// Peacock feathers stay with the sculptor, who draws every barb. Krishna
// wears one behind the rim of his crown, Shikhandi a small pair at the temples.
const foot = [-0.287, 0.784, 0.337];
const PLUMES = {
  P16: [{ size: 0.82, at: [-0.29, 0.743, 0.091] }],
  P24: [-1, 1].map((side) => ({ side, size: 0.44, at: [side * 0.352, 0.7, -0.03], lean: -0.46 })),
};
function plumes(id, detail) {
  const h = atelier(id, detail);
  h.metal = h.finish('gold', 0.84, 0.29);
  h.stone = h.finish('jewels', 0.24, 0.2);
  peacock(h);
  const plume = h.bake();
  plume.position.set(...foot).negate();
  return PLUMES[id].map(({ side = -1, size, at, lean = 0 }, i) => {
    const holder = new T.Group();
    holder.add(i ? plume.clone() : plume);
    holder.position.set(...at);
    holder.rotation.z = -side * lean;
    holder.scale.set(-side * size, size, size);
    return holder;
  });
}

const HOODED = { P14: 0.02, P16: 0.14, K13: 0.18, K14: 0.18, K15: 0.12, K16: 0.1 };

function dressed(part, skeleton, feel) {
  const source = part.geometry ?? part.levels[0];
  const geometry = new T.BufferGeometry();
  geometry.index = source.index;
  geometry.attributes = { ...source.attributes };
  geometry.boundingBox = source.boundingBox;
  geometry.boundingSphere = source.boundingSphere;
  const finish = () => finishFor(part.textures, false, part.kind), lively = Boolean(part.moods);
  const skin = new T.SkinnedMesh(geometry, lively ? expressive(finish(), part, feel) : (part.finish ??= finish()));
  skin.castShadow = part.kind !== 'strand';
  skin.receiveShadow = true;
  skin.frustumCulled = false;
  skin.userData.lively = lively;
  if (lively && skin.castShadow) skin.customDepthMaterial = expressive(
    new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }), part, feel);
  skin.bind(skeleton, new T.Matrix4());
  return skin;
}

// The shaders of a face up close take longer to build than a frame lasts.
// Drawn once behind the curtain, this one has them ready for the first hero.
export function understudy() {
  const face = new T.Group(), bone = new T.Group();
  const skeleton = new T.Skeleton([bone], [new T.Matrix4()]);
  face.add(bone, ...['skin', 'mane', 'strand'].map((kind) => dressed(blank(kind), skeleton, new Float32Array(6))));
  return face;
}

// The chest, when there is one, carries the foot of the neck.
export function castHead(id, detail = 2) {
  const cast = castFor(id + 'H');
  const first = detail > 1 && cast?.near || !cast?.rank ? 'near' : 'rank';
  if (!cast?.[first]) return null;
  const { lock, eyes, shapes } = cast.meta;
  const face = new T.Group();
  face.name = id + ' head';
  const bone = (at) => {
    const node = new T.Group();
    node.position.set(...at);
    face.add(node);
    return node;
  };
  const skull = bone([0, 0, 0]), collar = bone([0, 0, 0]), hair = bone(lock);
  const gaze = eyes.map(bone), nodes = [skull, collar, hair, ...gaze];
  const skeleton = new T.Skeleton(nodes, nodes.map(({ position: p }) =>
    new T.Matrix4().makeTranslation(-p.x, -p.y, -p.z)));
  // How strongly he feels each expression. Every part of his face follows it.
  const skins = {}, feel = (face.userData.feel = new Float32Array(shapes?.length ?? 0));
  const cut = (part) => {
    const skin = dressed(part, skeleton, feel);
    face.add(skin);
    return skin;
  };
  // The same bones carry the portrait of the ranks and the one up close.
  face.userData.refine = (tier) => {
    const next = castFor(id + 'H')?.[tier];
    if (!skins[tier]) {
      if (!next) return false;
      skins[tier] = (next.parts ?? [next]).map(cut);
    }
    for (const [name, set] of Object.entries(skins)) for (const skin of set) skin.visible = name === tier;
    return true;
  };
  face.userData.refine(first);
  face.userData.shed = (tier) => {
    for (const skin of skins[tier] ?? []) {
      skin.removeFromParent();
      skin.geometry.dispose();
      if (!skin.userData.lively) continue;
      skin.material.dispose();
      skin.customDepthMaterial?.dispose();
    }
    delete skins[tier];
  };

  if (PLUMES[id]) skull.add(...plumes(id, detail));

  // How low the upper lids hang at rest: a steady gaze, never a stare.
  const hood = HOODED[id] ?? 0.16;
  const weights = [0, 0, 0, 0];
  let shut = 0, narrow = 0;
  const act = performance({ id, high: true, face: { mesh: { morphTargetInfluences: weights } } },
    (t, focus, closed, squint) => { shut = closed; narrow = squint; });
  // Every casting rests with closed lips, whatever the sculpt's own idle was.
  act(0, 0, 0, 0);
  const ajar = weights[1];
  const mood = {};
  face.userData.animate = (time, move = 0, attack = 0, seed = 0, ...rest) => {
    act(time, move, attack, seed, ...rest);
    const [effort, open, wince, lift] = weights;
    mood.brw = clamp(0.85 * effort - 0.7 * lift);
    // Lowered brows alone would make him look sleepy. Anger opens the lids.
    mood.lid = max(1.2 * shut - 0.2, hood + 0.25 * narrow - 0.55 * mood.brw);
    mood.jaw = clamp((open - ajar) / (1 - ajar));
    mood.lft = clamp(lift);
    mood.win = clamp(wince);
    feel.forEach((_, i) => { feel[i] = mood[shapes[i]] ?? 0; });
    const t = time + seed * 6.089;
    const [x, y] = glance(t, seed);
    for (const eye of gaze) eye.rotation.set(0.05 * y, 0.13 * x, 0);
    // Locks trail the stride and settle more slowly than the head.
    hair.rotation.set(0.035 * sin(t * 1.7) + 0.09 * move * (0.6 + 0.4 * sin(t * 9.58)) - 0.06 * attack,
      0, 0.022 * sin(t * 1.31 + 1) + 0.03 * move * sin(t * 4.79));
  };
  // The foot of the neck follows the ribs, not the nodding head.
  face.userData.wear = (chest, at) => {
    collar.position.set(...at);
    chest.add(collar);
    skeleton.boneInverses[1].identity();
  };
  return face;
}
