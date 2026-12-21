import { airborne } from '../armada/catalog.js';
import { walkerBeltSpeed } from './walker-motion.js';
import { inspectHull } from './inspection.js';
import { escort, orbit } from './orbit.js';
import { skyProbe } from './armor.js';
import { contact, drydock } from './drydock.js';
// The hangar shares the battle meshes and renderer. Keep the platform in
// model-relative space so the same controls work for infantry and flagships.
const T = globalThis.THREE;
export class Hangar {
  constructor(field) {
    const { scene, key, batches, selection } = field;
    this.field = field;
    this.root = new T.Group();
    this.root.visible = false;
    this.keep = new Set([...batches, key, key.target, selection, this.root]);
    scene.add(this.root);
    this.bay = new T.Group();
    this.root.add(this.bay);
    this.deck = drydock(this.bay, field.roster);
    this.contacts = new Map();
    this.wings = [];
    this.probe = skyProbe(field.renderer, true);
    this.outdoor = field.roster[0].parts[0].mat.envMap;
    const hemi = new T.HemisphereLight(0xb4cef2, 0x655846, 0.26);
    const rim = new T.DirectionalLight(0x74d3ff, 2.16);
    rim.position.set(-0.17, 0.49, -1.5);
    const fill = new T.DirectionalLight(0xb5dcff, 0.14);
    fill.position.set(1, 0.67, 1.23);
    const edge = new T.DirectionalLight(0xff9c58, 0.86);
    edge.position.set(1, 0.22, -0.69);
    this.fill = fill;
    this.rim = rim;
    this.edge = edge;
    this.root.add(hemi, fill, fill.target, rim, edge, rim.target, edge.target);
  }
  enter() {
    const { scene, key, renderer } = this.field;
    this.saved = {
      bg: scene.background,
      fog: scene.fog,
      color: key.color.clone(),
      intensity: key.intensity,
      exposure: renderer.toneMappingExposure,
    };
    // World rendering can replace terrain cells between visits to the bay.
    this.hidden = scene.children.filter((o) => o.visible && !this.keep.has(o));
    for (const o of this.hidden) o.visible = false;
    for (const rig of this.field.roster) for (const { mat } of rig.parts) mat.envMap = this.probe;
    this.root.visible = true;
    scene.background = new T.Color(0x08101e);
    scene.fog = new T.FogExp2(0x0e1723, 0.12);
  }
  exit() {
    this.inspection?.dispose();
    this.inspection = null;
    this.slot = undefined;
    const { scene, key, renderer } = this.field;
    for (const o of this.hidden) o.visible = true;
    for (const rig of this.field.roster) for (const { mat } of rig.parts) mat.envMap = this.outdoor;
    this.root.visible = false;
    scene.background = this.saved.bg;
    scene.fog = this.saved.fog;
    key.color.copy(this.saved.color);
    key.intensity = this.saved.intensity;
    this.field.camera.near = 0.07;
    this.field.camera.updateProjectionMatrix();
    renderer.toneMappingExposure = this.saved.exposure;
  }
  draw(replay, view) {
    const field = this.field;
    const p = replay.size / 2,
      high = field.roster[view.kind * 2 + view.side].high;
    const { span } = view;
    this.root.position.set(p, 0, p);
    this.root.scale.setScalar(span);
    const slot = view.kind * 2 + view.side;
    const flying = airborne(view.kind);
    if (flying && !this.sky) {
      this.sky = orbit();
      this.root.add(this.sky);
    }
    if (this.sky) {
      this.sky.visible = flying;
      this.sky.material.uniforms.time.value = view.tick / 60;
    }
    this.bay.visible = !flying;
    this.deck.time.value = view.tick / 60;
    const tracked = view.kind === 3 || view.kind === 8;
    // The test belt and the planted sole must travel the same number
    // of hull lengths per second, including slow-motion inspection.
    const pace = tracked ? 0.15 / span : walkerBeltSpeed(view.kind);
    this.deck.belt.value.set(view.kind === 0 ? 0 : view.blend, (view.travelTick * pace) / 60);
    if (view.kind === 9 && !this.wings[view.side]) {
      this.wings[view.side] = escort(field, view.side);
      this.root.add(this.wings[view.side]);
    }
    this.wings.forEach((wing, side) => {
      wing.visible = view.kind === 9 && side === view.side && !view.wire;
      if (wing.visible) wing.fly(view.tick / 60);
    });
    if (this.inspection && (!view.wire || slot !== this.inspection.slot)) {
      this.inspection.dispose();
      this.inspection = null;
    }
    if (view.wire && !this.inspection)
      this.inspection = inspectHull(slot, field.roster[slot].parts, field.bodies[slot]);
    view.facets = this.inspection?.geometry;
    if (this.slot !== slot && !flying) {
      if (!this.contacts.has(slot)) this.contacts.set(slot, contact(field.roster[slot].parts, span));
      this.deck.footprint.material.map = this.contacts.get(slot);
    }
    // A baked foot contact would leave dark tracks under a raised boot.
    this.deck.footprint.material.opacity = 0.986 - (tracked || view.kind === 0 ? 0 : view.blend * 0.63);
    if (this.slot !== slot) {
      field.key.color.setHex(flying ? 0xffe6be : 0xebf4ff);
      field.key.intensity = flying ? 2.25 : 1.86;
      field.renderer.toneMappingExposure = flying ? 0.699 : 0.628;
      this.fill.intensity = flying
        ? 0.49
        : view.kind === 5 || view.kind === 7
          ? 0.61
          : view.kind === 6
            ? 0.1
            : 0.15;
      if (flying) {
        this.rim.intensity = 1.36;
        this.rim.position.set(-0.17, 0.49, -1.5);
        this.edge.intensity = 0.57;
      }
      this.slot = slot;
    }
    view.ground = 0;
    view.lift = view.kind === 9 ? 0.174 * span : 0;
    view.yaw = 0;
    // Clip the near wall even when the viewer zooms outside the gantry.
    field.camera.near = Math.max(0.015, field.distance - 2.08 * span);
    field.camera.updateProjectionMatrix();
    field.pose(p, p, true);
    const dy = high * 0.48 + view.lift - field.center.y;
    field.camera.position.y += dy;
    field.center.y += dy;
    if (flying) field.key.position.set(-6, 10, -26);
    else {
      // The moving light passes across the glaze while the warm kicker
      // keeps the shadow side legible against the dark bay.
      const sweep = Math.sin(view.tick / 103);
      field.key.position.set(-24, 16 + sweep * 3, 6 + sweep * 7);
      this.rim.position.set(-0.42 + sweep * 0.35, 0.44, -1.5);
      this.rim.intensity = 3.35 + 0.48 * sweep;
      this.edge.intensity = 1.29 - 0.3 * sweep;
    }
    field.key.position.add(field.center);
    field.key.target.position.copy(field.center);
    field.key.shadow.camera.zoom = 14 / span;
    field.key.shadow.camera.updateProjectionMatrix();
    field.key.shadow.normalBias = 0.0018 * span;
    field.scene.fog.density = flying ? 0 : 0.085 / span;
    // Pan only the camera. The shadow camera and key stay fixed on the hull.
    const pan = field.camera.position;
    const lateral = view.offsetX;
    const vertical = view.offsetY;
    const forward = -Math.sin(field.pitch) * vertical;
    pan.x += Math.cos(field.yaw) * lateral + Math.sin(field.yaw) * forward;
    pan.z += -Math.sin(field.yaw) * lateral + Math.cos(field.yaw) * forward;
    pan.y = Math.max(0.035 * span, pan.y + Math.cos(field.pitch) * vertical);
    field.camera.updateMatrixWorld();
    field.draw(replay, 0, null, view, flying ? null : this.deck.reflect);
  }
}
