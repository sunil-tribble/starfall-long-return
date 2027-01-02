import { catalog } from "./data.mjs";
import { clipGeometry, skinShader, poseRow } from "./grand/field-palette.mjs";
import { castClips } from "./grand/field-castings.mjs";
import { arrived, finishFor, preload } from "./models/cast.mjs";
import { finish, model } from "./models/index.mjs";
import { strikeWeight } from "./models/armor-casts.mjs";
import { strideLength } from "./models/footwork.mjs";
import { light, shade } from "./light.mjs";
import { ground } from "./ground.mjs";
import { effects } from "./fx.mjs";
import { DT, visible, find } from "./sim.mjs";

const T = THREE;
const spans = [
  0, 1.14, 1.31, 1.4, 1.85, 1.48, 1.54, 1.92, 1.32, 2.3, 2.35, 2.55, 3.05, 2.28, 2.16, 2.14, 2.26,
  3.94,
];
const buildings = {
  Ore: 1.93,
  Relay: 1.92,
  Citadel: 4.45,
  Sanctum: 2.99,
  Forge: 2.6,
  Stable: 2.8,
  Foundry: 2.72,
  Dock: 2.89,
};
const temp = new T.Object3D(),
  scratch = new T.Vector3();
export const clamp = (n, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, n));
const color = ["#7eeaff", "#ff6146"];

// Each unit has its own continuous phase in one palette. Both passes sample
// the same pose, so feet and weapons stay attached to their shadows.
function rig(id, lod, side, scene) {
  const casting = castClips(id),
    // The small body has a sheet of its own, or colors in its corners.
    textures = lod ? casting?.textures : casting?.mid,
    geo = casting?.levels[lod ? 6 : 4] ?? clipGeometry(id, lod, side, buildings[id] ? 1 : 0),
    rows = new T.InstancedBufferAttribute(new Float32Array(256), 1);
  geo.setAttribute("row", rows);
  const m = textures ? finishFor(textures, casting.arms, "", geo.userData.palette.userData.veil) : finish(),
    depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
  for (const mat of [m, depth]) {
    const prepare = mat.onBeforeCompile;
    if (casting) mat.defines = { ...mat.defines, CAST_BLEND: 1 };
    if (textures) mat.defines.CAST_FIELD = 1;
    mat.customProgramCacheKey = () => "skirmish" + !!textures;
    mat.onBeforeCompile = (shader, renderer) => {
      prepare.call(mat, shader, renderer);
      shader.uniforms.palette = { value: geo.userData.palette };
      shader.vertexShader =
        skinShader +
        "\nattribute float row;\n" +
        shader.vertexShader
          .replace(
            "#include <beginnormal_vertex>",
            "#include <beginnormal_vertex>\nvec3 bonePos = position; skin(row,bonePos,objectNormal);",
          )
          .replace(
            "#include <begin_vertex>",
            mat === depth
              ? "vec3 transformed=position; vec3 n=normal; skin(row,transformed,n);"
              : "vec3 transformed=bonePos;",
          );
    };
  }
  const mesh = new T.InstancedMesh(geo, m, 256);
  mesh.customDepthMaterial = depth;
  mesh.count = 0;
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  rows.setUsage(T.DynamicDrawUsage);
  scene.add(mesh);
  return { mesh, rows };
}

export function battlefield(s, canvas, overlay) {
  const { camera, scene, renderer, follow } = light(canvas);
  const land = ground(scene, s.nodes),
    fx = effects(scene);
  const look = { x: 13, z: 51, distance: 22, yaw: 0, tilt: 0.91 };
  const brush = overlay.getContext("2d"),
    banks = new Map(),
    requested = new Set(),
    figures = new Map(),
    records = new Map(),
    shown = [],
    labels = [];
  const discGeo = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const shades = new T.InstancedMesh(
    discGeo,
    new T.MeshBasicMaterial({
      map: shade(),
      color: 0x281307,
      opacity: 0.68,
      transparent: true,
      depthWrite: false,
    }),
    512,
  );
  shades.frustumCulled = false;
  scene.add(shades);
  const ore = model("Ore", 1);
  const seams = s.nodes.map((n) => {
    const mesh = ore.clone();
    mesh.scale.setScalar(buildings.Ore);
    mesh.rotation.y = n.id * 2.74;
    mesh.position.set(n.x, 0, n.z);
    scene.add(mesh);
    return { ...n, ore: true };
  });
  const view = () => {
    const { x, z, yaw, tilt, distance } = look;
    camera.position.set(
      x + distance * Math.cos(tilt) * Math.sin(yaw),
      distance * Math.sin(tilt) + 0.55,
      z + distance * Math.cos(tilt) * Math.cos(yaw),
    );
    camera.lookAt(x, 0.55, z);
    camera.updateMatrixWorld();
    follow(x, z);
    const k = Math.min(1.6, devicePixelRatio),
      w = Math.floor(innerWidth * k),
      h = Math.floor(innerHeight * k);
    if (overlay.width !== w || overlay.height !== h) {
      overlay.width = w;
      overlay.height = h;
      brush.setTransform(k, 0, 0, k, 0, 0);
    }
  };
  view();
  function project(x, y, z) {
    scratch.set(x, y, z).project(camera);
    return {
      x: innerWidth * (1 + scratch.x) * 0.5,
      y: innerHeight * (1 - scratch.y) * 0.5,
      clip: scratch.z,
    };
  }
  const ray = new T.Raycaster(),
    plane = new T.Plane(new T.Vector3(0, 1, 0), 0);
  function map(x, y) {
    ray.setFromCamera({ x: (x * 2) / innerWidth - 1, y: 1 - (y * 2) / innerHeight }, camera);
    const v = ray.ray.intersectPlane(plane, scratch);
    return v ? { x: clamp(v.x, 0, 64), z: clamp(v.z, 0, 64) } : { x: look.x, z: look.z };
  }
  function pick(x, y) {
    let best,
      score = Infinity;
    for (const a of shown) {
      const d = Math.hypot(x - a.x, y - a.y) / a.r;
      if (d < 1.12 && d < score) {
        best = a.u;
        score = d;
      }
    }
    return best;
  }
  function ring(x, z, r, tint, width = 1.7, label = null) {
    brush.strokeStyle = tint;
    brush.lineWidth = width;
    brush.beginPath();
    for (let i = 0; i <= 44; i++) {
      const theta = (Math.PI * i) / 22;
      const p = project(x + r * Math.cos(theta), 0.052, z + r * Math.sin(theta));
      if (p.clip > 1) return;
      if (i) brush.lineTo(p.x, p.y);
      else brush.moveTo(p.x, p.y);
    }
    brush.stroke();
    if (label) labels.push([project(x, 0.4, z - r), label, tint]);
  }
  function blob(x, z, w, d) {
    temp.rotation.set(0, 0, 0);
    temp.position.set(x, 0.023, z);
    temp.scale.set(w, 1, d);
    temp.updateMatrix();
    shades.setMatrixAt(shades.count++, temp.matrix);
  }
  function tick() {
    for (const u of s.units) {
      const v = records.get(u.id);
      if (!v) continue;
      const dx = u.x - v.x,
        dz = u.z - v.z;
      v.lastX = v.x;
      v.lastZ = v.z;
      v.x = u.x;
      v.z = u.z;
      v.step = Math.hypot(dx, dz);
      v.travel += v.step;
      v.move = Math.min(1, v.step * 11);
      const target = find(s, u.focus);
      if (target) v.heading = Math.atan2(target.x - u.x, target.z - u.z);
      else if (v.move > 0.015) v.heading = Math.atan2(dx, dz);
    }
    for (const [a, b] of s.shots) {
      const v = records.get(a),
        target = find(s, b);
      if (v) {
        v.last = s.time;
        if (target) v.heading = Math.atan2(target.x - v.x, target.z - v.z);
      }
    }
    for (const ev of s.events) if (ev.type === "death") records.delete(ev.id);
    fx.tick(s);
  }
  const always = (u) =>
    s.spectator
      ? !u.cloakUntil || u.cloakUntil <= s.time || visible(s, u, 1 - u.side)
      : visible(s, u);
  function frame(t, frac, selected, pointer, hover, ghost) {
    view();
    land(t, camera);
    shown.length = labels.length = shades.count = 0;
    brush.clearRect(0, 0, innerWidth, innerHeight);
    for (const r of banks.values()) r.mesh.count = 0;
    for (const actor of figures.values()) actor.visible = false;
    const px = innerHeight / (2 * Math.tan((camera.fov * Math.PI) / 360));
    for (const n of seams) {
      const p = project(n.x, 0.49, n.z);
      if (p.clip > 1) continue;
      const size = px / camera.position.distanceTo(scratch.set(n.x, 0.49, n.z));
      shown.push({ x: p.x, y: p.y, r: Math.max(12, size * 0.88), u: n });
      blob(n.x, n.z, 2.13, 2.13);
      if (hover?.id === n.id) ring(n.x, n.z, 1, "#fef2a1", 2, "Ore seam");
    }
    for (const m of s.campaign?.markers ?? []) {
      const guard = find(s, m.id);
      if (!m.done)
        ring(
          m.x,
          m.z,
          m.radius,
          m.kind === "attack" ? "#ff7551" : "#ffe079",
          2,
          guard?.hero && always(guard) ? null : m.label,
        );
    }
    for (const u of s.units) {
      if (!always(u)) continue;
      const code = u.form || u.code;
      let rec = records.get(u.id);
      if (!rec) {
        const a = u.structure
          ? u.side === s.player
            ? -0.32
            : 2.8
          : u.side === s.player
            ? 2.35
            : -0.78;
        records.set(
          u.id,
          (rec = {
            x: u.x,
            z: u.z,
            lastX: u.x,
            lastZ: u.z,
            ang: a,
            heading: a,
            move: 0,
            travel: 0,
            step: 0,
            last: -10,
            time: t,
          }),
        );
      }
      const dt = clamp(t - rec.time, 0, 0.08);
      rec.time = t;
      const x = rec.lastX + (rec.x - rec.lastX) * frac,
        z = rec.lastZ + (rec.z - rec.lastZ) * frac;
      const facing = code === "P17" && rec.move < 0.03 ? look.yaw : rec.heading;
      rec.ang +=
        Math.atan2(Math.sin(facing - rec.ang), Math.cos(facing - rec.ang)) *
        (1 - Math.exp(-dt * 13));
      const seed = u.id * 0.271;
      const phase = t * 1.51 + seed;
      // Interpolate the odometer across the same simulation tick as XZ.
      // It advances even while the camera is looking elsewhere.
      const travel = rec.travel - (1 - frac) * rec.step;
      const y = u.air ? 2.4 + 0.108 * Math.sin(phase * 2) : 0;
      const size = buildings[code] ?? spans[+code.slice(1)];
      const range = camera.position.distanceTo(scratch.set(x, y, z));
      // At ground zoom the camera can enter a passing hull. Use its ground
      // track for both the flight marker and picking until the ship clears.
      if (u.air && range < size * 0.82) {
        const track = project(x, 0.55, z);
        if (track.clip < -1 || track.clip > 1) continue;
        // Keep the marker above the command tray during a flyover.
        track.y = clamp(track.y, 0.1 * innerHeight, 0.7 * innerHeight);
        const active = selected.has(u.id) || hover?.id === u.id;
        const tint = color[u.side];
        shown.push({ x: track.x, y: track.y, r: 18, u });
        brush.beginPath();
        brush.arc(track.x, track.y, 14, 0, Math.PI * 2);
        brush.fillStyle = "#100c0bcc";
        brush.fill();
        brush.strokeStyle = active ? "#fff9ce" : tint;
        brush.lineWidth = active ? 2 : 1;
        brush.stroke();
        labels.push([{ x: track.x, y: track.y + 4 }, "▲", tint]);
        labels.push([{ x: track.x, y: track.y - 20 }, catalog[code].name, tint]);
        continue;
      }
      const p = project(x, y + 0.37 * size, z);
      const extent = (px * size) / range;
      if (
        p.clip > 1 ||
        p.x < -extent ||
        p.y < -extent ||
        p.x > innerWidth + extent ||
        p.y > innerHeight + extent
      )
        continue;
      const sel = selected.has(u.id),
        hot = hover?.id === u.id;
      shown.push({ x: p.x, y: p.y, r: Math.max(10, 0.49 * extent), u });
      const elapsed = t - rec.last;
      const growth = u.building?.seconds
        ? clamp(1 - u.building.remaining / u.building.seconds)
        : 1;
      // Fight on with the sculpt until the unit's casting has arrived.
      if (!requested.has(code)) {
        requested.add(code);
        preload([code]);
      }
      const pieces = arrived(code), cast = pieces ? `cast${pieces}` : "";
      // Unique champions keep their painted faces and individual articulation.
      if (u.hero) {
        const level = extent > 175 || u.form ? 2 : 1;
        const key = code + level + cast;
        if (!figures.has(key)) {
          const actor = model(code, level);
          figures.set(key, actor);
          scene.add(actor);
        }
        const actor = figures.get(key);
        actor.visible = true;
        actor.position.set(x, y, z);
        actor.rotation.y = rec.ang;
        actor.scale.setScalar(size);
        const stride = u.form ? 0 : (rec.stride ??= strideLength(code, actor.children[0].scale.x * size));
        const gait = stride ? 2 * Math.PI * (seed + travel / stride) : undefined;
        actor.userData.animate(t, rec.move, strikeWeight(elapsed / DT), seed, 0, undefined, gait, false, elapsed);
      } else {
        const detail = extent > 98 || u.code === "Citadel" ? 1 : 0;
        const key = code + detail + (u.structure ? u.side : cast);
        if (!banks.has(key)) banks.set(key, rig(code, detail, u.side, scene));
        const { mesh, rows } = banks.get(key);
        temp.position.set(x, y, z);
        temp.scale.set(size, size * (0.18 + 0.82 * growth), size);
        temp.rotation.set(0, rec.ang, 0);
        temp.updateMatrix();
        mesh.setMatrixAt(mesh.count, temp.matrix);
        if (u.structure) {
          if (!mesh.count) rows.setX(0, mesh.geometry.userData.portrait(0, t, 0, 0, 0));
          rows.setX(mesh.count++, rows.getX(0));
        } else {
          const stride = (rec.stride ??= mesh.geometry.userData.strideLength * size);
          const cycle = rec.move <= 0.15 ? phase * 0.17 : stride ? seed + travel / stride : phase;
          const attack = stride ? strikeWeight(elapsed / DT) : Math.sin(clamp(elapsed / 0.44) * Math.PI);
          rows.setX(mesh.count++, poseRow(cycle, rec.move, attack > 0.01 ? attack : 0));
        }
      }
      blob(x, z, size * 1.16, size * 0.94);
      const own = u.side === s.player,
        col = color[u.side];
      if (sel || hot)
        ring(
          x,
          z,
          Math.max(0.42, u.radius * 1.26),
          sel ? "#baf88c" : own ? "#fff9ce" : col,
          sel ? 2.2 : 1.4,
        );
      if (sel || hot || u.building || u.hp < u.max || u.hero || !own) {
        const width = clamp(extent * 0.8, 18, 63),
          y = p.y - extent * 0.47;
        brush.fillStyle = "#100c0bcc";
        brush.fillRect(p.x - width / 2 - 1, y - 1, width + 2, 5);
        brush.fillStyle = u.building ? "#ffe08b" : col;
        brush.fillRect(p.x - width / 2, y, width * (u.building ? growth : u.hp / u.max), 3);
        if (u.hero || hot)
          labels.push([
            { x: p.x, y: y - 4 },
            catalog[code]?.name || u.code,
            u.hero ? "#ffe7a0" : col,
          ]);
      }
    }
    if (ghost) ring(ghost.x, ghost.z, ghost.r, ghost.error ? "#ff5025" : "#edff98", 2, ghost.name);
    brush.font = "600 12px system-ui";
    brush.textAlign = "center";
    brush.lineWidth = 3;
    for (const [p, name, tint] of labels) {
      brush.strokeStyle = "#170d08";
      brush.strokeText(name, p.x, p.y);
      brush.fillStyle = tint;
      brush.fillText(name, p.x, p.y);
    }
    if (pointer?.box) {
      const { x, y, endX, endY } = pointer;
      brush.fillStyle = "#7bdeff25";
      brush.strokeStyle = "#fff9d9";
      brush.lineWidth = 1;
      brush.fillRect(x, y, endX - x, endY - y);
      brush.strokeRect(x, y, endX - x, endY - y);
    }
    for (const { mesh, rows } of banks.values()) {
      mesh.visible = mesh.count > 0;
      if (!mesh.visible) continue;
      mesh.instanceMatrix.needsUpdate = rows.needsUpdate = true;
    }
    shades.instanceMatrix.needsUpdate = true;
    fx.frame(s, t, camera);
    renderer.render(scene, camera);
  }
  return { look, camera, map, pick, tick, frame, shown, always };
}
