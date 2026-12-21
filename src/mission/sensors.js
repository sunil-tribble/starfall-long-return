import { CONTESTED, NEUTRAL, effectText, groundEffect, territoryAt, territoryFor } from './territory.js';
import { height, mapGround } from '../field/terrain.js';
import { footprint } from '../field/telemetry.js';
import { design, modelKind, spans } from '../armada/catalog.js';
import { STATS, CAPACITY, LOAD_RADIUS, REPAIR_RADIUS, SCREEN_RADIUS, stats, dist } from './state.js';
import { CAPTURE_SECONDS } from './objectives.js';
import { workerOnMission } from './economy.js';

const ice = '#72eaff',
  gold = '#ffd28b',
  coral = '#ff7668',
  mint = '#73ffc7';
const ink = '#05111ded',
  white = '#f2fbff';
const face = '-apple-system,BlinkMacSystemFont,sans-serif';
const tau = Math.PI * 2;
const tone = (type) => (type === 'gas' ? mint : ice);
const pingColor = (type) =>
  type === 'attack' || type === 'assault' ? coral : type === 'gather' ? mint : gold;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const toneOf = (m) =>
  m.contested ? coral : m.shielded ? '#c0b5ff' : m.done || m.convoy || m.ally ? mint : gold;

export function markerDetail(m, mission) {
  if (m.contested) return 'Contested';
  if (m.progress != null) {
    const seconds = m.seconds ?? (mission === 2 ? CAPTURE_SECONDS : 0);
    const progress = clamp(m.progress, 0, 1);
    return seconds
      ? Math.floor(progress * seconds + 1e-6) + '/' + seconds + 's'
      : Math.floor(progress * 100) + '%';
  }
  if (m.worker && m.ally && m.id) return 'Select';
  return '';
}

// Dawn and Dusk share an initial. Numbered wrecks already carry their own
// short codes, so the tactical map can distinguish them at a glance.
export function markerSymbol(m, markers) {
  const first = m.label[0];
  if (!markers.some((p) => p !== m && !p.done && p.label[0] === first)) return first;
  return m.label.match(/\d+$/)?.[0] ?? m.label.slice(0, 2);
}

function fit(ctx, w, h) {
  const dpr = Math.min(2, devicePixelRatio),
    { canvas } = ctx;
  const width = Math.round(w * dpr),
    height = Math.round(h * dpr);
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  ctx.setTransform(width / w, 0, 0, height / h, 0, 0);
}

function stroke(ctx, color, width = 1) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function resource(ctx, x, y, type, r) {
  ctx.beginPath();
  if (type === 'gas') {
    ctx.arc(x, y, r, 0, tau);
    ctx.moveTo(x + r * 0.48, y);
    ctx.arc(x, y, r * 0.48, 0, tau, true);
  } else {
    ctx.moveTo(x, y - r * 1.25);
    ctx.lineTo(x + r, y);
    ctx.lineTo(x, y + r * 1.25);
    ctx.lineTo(x - r, y);
    ctx.closePath();
  }
  stroke(ctx, ink, 2);
  ctx.fillStyle = tone(type);
  ctx.fill();
}

function mapLayer(size) {
  const ground = document.createElement('canvas'),
    n = 288;
  ground.width = ground.height = n;
  mapGround(ground, size);
  const g = ground.getContext('2d');
  const shade = g.createRadialGradient(n / 2, n / 2, n / 6, n / 2, n / 2, n * 0.7);
  shade.addColorStop(0, '#08172831');
  shade.addColorStop(1, '#020b1796');
  g.fillStyle = shade;
  g.fillRect(0, 0, n, n);
  g.beginPath();
  for (let j = n / 8; j < n; j += n / 8) {
    g.moveTo(j + 0.5, 0);
    g.lineTo(j + 0.5, n);
    g.moveTo(0, j + 0.5);
    g.lineTo(n, j + 0.5);
  }
  stroke(g, '#c2efff39');
  // Two samples per tile keep narrow mine routes legible on the minimap.
  // Reuse the overlay until a building advances or a footprint disappears.
  const front = document.createElement('canvas');
  front.width = front.height = size * 2;
  const paint = front.getContext('2d');
  const mask = paint.createImageData(front.width, front.height);
  const palette = [[95, 219, 255, 88], [254, 80, 80, 100], [255, 199, 85, 218]];
  let version;
  return (ctx, w, h, territory) => {
    if (territory.version !== version) {
      version = territory.version;
      mask.data.fill(0);
      for (let row = 0; row < front.height; row++) {
        for (let col = 0; col < front.width; col++) {
          const owner = territoryAt(territory, (col + 0.5) / 2, (row + 0.5) / 2);
          if (owner !== NEUTRAL)
            mask.data.set(palette[owner === CONTESTED ? 2 : owner], (row * front.width + col) * 4);
        }
      }
      paint.putImageData(mask, 0, 0);
    }
    ctx.drawImage(ground, 0, 0, w, h);
    ctx.drawImage(front, 0, 0, w, h);
  };
}

function pulse(ctx, x, y, radius, opacity, color) {
  ctx.globalAlpha = opacity;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, tau);
  stroke(ctx, color, 1.6);
  ctx.globalAlpha = 1;
}

function mapObjectives(ctx, markers, sx, sz, glyph, mission) {
  const core = mission === 6 && markers.find((m) => m.shielded);
  const gate = markers.find((m) => m.checkpoint) ?? markers.find((m) => m.extraction);
  // The next gate is the only safe leg to draw. A line straight to
  // extraction would send the escort away from the column.
  if (core || gate) {
    ctx.beginPath();
    for (const m of markers) {
      const to = m.convoy ? gate : !m.done && !m.shielded ? core : null;
      if (!to) continue;
      ctx.moveTo(m.x * sx, m.z * sz);
      ctx.lineTo(to.x * sx, to.z * sz);
    }
    ctx.setLineDash([4, 3]);
    stroke(ctx, core ? toneOf(core) : gold, 1.25);
    ctx.setLineDash([]);
  }
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold ' + Math.round(10 * glyph + 1) + 'px ' + face;
  for (const m of markers) {
    const x = m.x * sx,
      y = m.z * sz;
    const color = toneOf(m);
    if (m.convoy) {
      pulse(ctx, x, y, 3.8 * glyph, 1, color);
      continue;
    }
    const r = (m.done ? 5 : 9) * glyph;
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.lineTo(x + r, y);
    ctx.lineTo(x, y + r);
    ctx.lineTo(x - r, y);
    ctx.closePath();
    ctx.fillStyle = ink;
    ctx.fill();
    stroke(ctx, ink, 3.5);
    stroke(ctx, color, 1.4);
    ctx.fillStyle = color;
    if (m.done) ctx.fillRect(x - 1, y - 1, 2, 2);
    else ctx.fillText(markerSymbol(m, markers), x, y + 0.5, 11 * glyph);
  }
  ctx.restore();
}

// Orders contain individual formation slots. Coalesce identical plans by
// their rally points, including after JSON reload loses object identity.
function planKey(first) {
  let key = '';
  for (let leg = first; leg; leg = leg.next) {
    key += leg.type + ':' + leg.waypoint.x + ',' + leg.waypoint.z + '/';
  }
  return key;
}

export function squadRoutes(units, selected) {
  const groups = new Map();
  for (const u of units) {
    if (!selected.has(u.id) || !u.order?.waypoint || u.hp <= 0) continue;
    const key = planKey(u.order);
    let group = groups.get(key);
    if (!group) {
      group = { x: 0, z: 0, count: 0, first: u.order };
      groups.set(key, group);
    }
    group.count++;
    group.x += (u.x - group.x) / group.count;
    group.z += (u.z - group.z) / group.count;
  }
  // While a formation turns, the front rank already draws the next leg.
  // Stop the rear rank's dashed preview where those routes join.
  if (groups.size > 1) {
    for (const group of groups.values()) {
      for (let leg = group.first.next; leg; leg = leg.next) {
        if (!groups.has(planKey(leg))) continue;
        group.until = leg;
        break;
      }
    }
  }
  return [...groups.values()];
}

function drawRoutes(ctx, routes, project, mini = false) {
  if (!routes.length) return;
  ctx.save();
  ctx.lineJoin = ctx.lineCap = 'round';
  const marks = [];
  for (const squad of routes) {
    let from = squad;
    for (let leg = squad.first; leg && leg !== squad.until; leg = leg.next) {
      const to = leg.waypoint;
      const color = pingColor(leg.type);
      const active = leg === squad.first;
      // Follow the terrain through the zoom range. A leg can cross the
      // viewport even when one end is behind the low command camera.
      const length = dist(from, to);
      const steps = mini ? 1 : Math.max(1, Math.ceil(length / 1.5));
      let p, prev, arrow;
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        prev = p;
        p = project(from.x + (to.x - from.x) * t, from.z + (to.z - from.z) * t);
        if (!p) continue;
        if (!prev) ctx.moveTo(p.x, p.y);
        else {
          ctx.lineTo(p.x, p.y);
          if (!mini && i === Math.ceil(steps / 2) && p.scale * length > 74) {
            arrow = {
              x: (p.x + prev.x) / 2,
              y: (p.y + prev.y) / 2,
              angle: Math.atan2(p.y - prev.y, p.x - prev.x),
            };
          }
        }
      }
      ctx.globalAlpha = active ? 0.92 : 0.8;
      if (!active) ctx.setLineDash(mini ? [3, 3] : [6, 6]);
      stroke(ctx, ink, mini ? 2.5 : 3.5);
      stroke(ctx, color, mini ? 1.1 : 1.6);
      ctx.setLineDash([]);
      if (arrow) {
        ctx.save();
        ctx.translate(arrow.x, arrow.y);
        ctx.rotate(arrow.angle);
        ctx.beginPath();
        ctx.moveTo(-4, -4);
        ctx.lineTo(4, 0);
        ctx.lineTo(-4, 4);
        stroke(ctx, ink, 4);
        stroke(ctx, color, 2);
        ctx.restore();
      }
      if (p) marks.push({ p, color, end: !leg.next });
      from = to;
    }
  }
  ctx.globalAlpha = 1;
  for (const { p, color, end } of marks) {
    const r = mini ? 2.4 : end ? 8 : 5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, tau);
    ctx.fillStyle = ink;
    ctx.fill();
    stroke(ctx, ink, 3);
    stroke(ctx, color, mini ? 1.2 : 1.7);
    if (!mini && end) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3, 0, tau);
      ctx.fillStyle = color;
      ctx.fill();
    }
  }
  ctx.restore();
}

function map(ctx, ground, field, s, selected, ping, markers, routes, territory) {
  const { width: w, height: h } = ctx.canvas.getBoundingClientRect();
  if (!w || !h) return;
  fit(ctx, w, h);
  ground(ctx, w, h, territory);
  const sx = w / field.size,
    sz = h / field.size;
  const glyph = clamp(Math.min(w, h) / 175, 0.72, 1.15);
  const c = Math.cos(field.yaw),
    d = Math.sin(field.yaw);
  ctx.beginPath();
  for (const [x, z] of footprint(field, false)) {
    ctx.lineTo((field.center.x + c * x + d * z) * sx, (field.center.z - d * x + c * z) * sz);
  }
  ctx.closePath();
  ctx.fillStyle = '#a4dbff1c';
  ctx.fill();
  stroke(ctx, '#050d15af', 3);
  stroke(ctx, '#f8fcffdf', 1.15);

  drawRoutes(ctx, routes, (x, z) => ({ x: x * sx, y: z * sz }), true);
  for (const node of s.nodes) {
    if (node.remaining > 0) resource(ctx, node.x * sx, node.z * sz, node.type, 3.3 * glyph);
    if (node.blocked) pulse(ctx, node.x * sx, node.z * sz, 6 * glyph, 1, coral);
  }
  for (const u of s.units) {
    if (u.kind === 6) continue;
    const x = u.x * sx,
      y = u.z * sz;
    const r = (u.kind === 0 ? 1.35 : u.kind === 9 || u.kind === 13 ? 3 : 2) * glyph;
    ctx.beginPath();
    if (u.side) {
      ctx.moveTo(x, y - r - 0.7);
      ctx.lineTo(x + r + 0.5, y + r);
      ctx.lineTo(x - r - 0.5, y + r);
      ctx.closePath();
    } else ctx.rect(x - r, y - r, r * 2, r * 2);
    stroke(ctx, ink, 1.6);
    ctx.fillStyle = u.side ? coral : selected.has(u.id) ? gold : ice;
    ctx.fill();
  }
  // Draw the cores last, even when workers or attackers crowd the gates.
  for (const u of s.units) {
    if (u.kind !== 6) continue;
    ctx.save();
    ctx.translate(u.x * sx, u.z * sz);
    ctx.rotate(Math.PI / 4);
    ctx.scale(glyph, glyph);
    const r = u.core ? 4.6 : 3.3;
    ctx.beginPath();
    ctx.rect(-r, -r, 2 * r, 2 * r);
    ctx.fillStyle = ink;
    ctx.fill();
    stroke(ctx, ink, 3.3);
    stroke(ctx, u.side ? coral : selected.has(u.id) ? gold : ice, 1.7);
    ctx.fillStyle = u.side ? coral : ice;
    ctx.fillRect(-1.75, -1.75, 3.5, 3.5);
    ctx.restore();
  }
  mapObjectives(ctx, markers, sx, sz, glyph, s.mission);
  const hit = s.lastHit;
  if (hit && s.time - hit.time < 3) {
    const phase = (s.time * 1.25) % 1;
    pulse(ctx, hit.x * sx, hit.z * sz, 7 + phase * 15, 1 - phase * 0.8, coral);
  }
  if (ping && ping.age < 1)
    pulse(ctx, ping.x * sx, ping.z * sz, 4 + 11 * ping.age, 1 - ping.age, pingColor(ping.type));
}

function ring(ctx, p, radius, color, strong, tall = false) {
  const a = Math.max(7, p.scale * radius),
    b = a * p.squeeze;
  ctx.beginPath();
  // Leave the rear arc open where a tall hull would occlude it.
  ctx.ellipse(p.x, p.y, a, b, 0, tall ? -0.35 : 0, tall ? Math.PI + 0.35 : tau);
  stroke(ctx, '#0610198a', 2.8);
  stroke(ctx, color, strong ? 1.35 : 1);
  if (!strong || a < 11) return;
  ctx.beginPath();
  for (let j = 0; j < (tall ? 3 : 4); j++) {
    const t = (j * tau) / 4;
    ctx.moveTo(p.x + (a + 2.8) * Math.cos(t - 0.15), p.y + (b + 2.8) * Math.sin(t - 0.15));
    ctx.ellipse(p.x, p.y, a + 2.8, b + 2.8, 0, t - 0.15, t + 0.15);
  }
  stroke(ctx, color, 2);
}

function meter(ctx, x, y, w, t, color) {
  ctx.fillStyle = ink;
  ctx.fillRect(x - 1, y - 1, w + 2, 5);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, Math.max(1, Math.round(w * t)), 3);
  if (w > 42) {
    ctx.fillStyle = '#05111d77';
    for (let j = 1; j < 4; j++) ctx.fillRect(x + Math.round((w * j) / 4), y, 1, 3);
  }
}

function label(ctx, x, y, name, detail, color, type) {
  if (x < 0 || x > innerWidth) return;
  const crew = typeof detail === 'number';
  ctx.font = '600 11px ' + face;
  const lead = Math.ceil(ctx.measureText(name).width);
  const w =
    lead + (detail ? Math.ceil(ctx.measureText(detail).width) + (crew ? 29 : 12) : 0) + (type ? 34 : 18);
  const left = Math.round(clamp(x - w / 2, 4, innerWidth - w - 4));
  const top = Math.round(y) - 22;
  ctx.beginPath();
  ctx.roundRect(left + 0.5, top + 0.5, w, 21, 4);
  ctx.fillStyle = ink;
  ctx.fill();
  stroke(ctx, color + '75');
  if (type) resource(ctx, left + 11, top + 11, type, 4.3);
  const text = left + (type ? 25 : 9);
  ctx.fillStyle = color;
  ctx.fillText(name, text, top + 15);
  if (detail) {
    ctx.fillStyle = white;
    if (crew) {
      const cx = text + lead + 16;
      ctx.beginPath();
      ctx.arc(cx, top + 11, 4.3, Math.PI, tau);
      ctx.moveTo(cx - 6, top + 11);
      ctx.lineTo(cx + 6, top + 11);
      ctx.moveTo(cx, top + 5);
      ctx.lineTo(cx, top + 9);
      ctx.moveTo(cx - 3.5, top + 13);
      ctx.quadraticCurveTo(cx, top + 18, cx + 3.5, top + 13);
      stroke(ctx, white, 1.2);
    }
    ctx.fillText(detail, text + lead + (crew ? 26 : 12), top + 15);
  }
}

function box(ctx, { x, y, x2, y2 }) {
  ctx.fillStyle = '#72eaff19';
  ctx.fillRect(x, y, x2 - x, y2 - y);
  ctx.beginPath();
  ctx.rect(x + 0.5, y + 0.5, x2 - x, y2 - y);
  stroke(ctx, ice);
  ctx.fillStyle = white;
  for (const left of [x, x2]) for (const top of [y, y2]) ctx.fillRect(left - 1, top - 1, 3, 3);
}

function order(ctx, p, { age, type }) {
  const color = pingColor(type);
  const r = 10 + 23 * Math.max(0, 1 - age * 3.6) ** 2;
  ctx.save();
  ctx.translate(p.x, p.y);
  pulse(ctx, 0, 0, 6 + age * 34, (1 - age) ** 2, color);
  ctx.globalAlpha = Math.min(1, (1 - age) * 2);
  ctx.fillStyle = color;
  for (let i = 0; i < 4; i++) {
    ctx.rotate(tau / 4);
    ctx.beginPath();
    ctx.moveTo(-4, r + 4);
    ctx.lineTo(0, r - 2);
    ctx.lineTo(4, r + 4);
    stroke(ctx, ink, 3);
    stroke(ctx, color, 2);
  }
  ctx.fillRect(-1.5, -1.5, 3, 3);
  ctx.restore();
}

// Project toward the viewport edge, then find the nearest free label position.
// Both the live radio and the command card can resize while the camera moves.
function guidePosition(point, half, obstacles) {
  const midX = innerWidth / 2,
    midY = innerHeight / 2;
  const dx = point.x - midX,
    dy = point.y - midY;
  const scale = Math.max(1, Math.abs(dx) / (midX - half - 8), Math.abs(dy) / (midY - 22));
  const x = midX + dx / scale,
    y = midY + dy / scale;
  const xs = [x],
    ys = [y];
  for (const r of obstacles) {
    xs.push(r.left - half - 6, r.right + half + 6);
    ys.push(r.top - 20, r.bottom + 20);
  }
  let best,
    distance = Infinity;
  for (const cy of ys) {
    if (cy < 18 || cy > innerHeight - 18) continue;
    for (const cx of xs) {
      if (cx < half + 4 || cx > innerWidth - half - 4) continue;
      const score = (cx - x) ** 2 + (cy - y) ** 2;
      if (score >= distance) continue;
      if (
        obstacles.some(
          (r) => r.right > cx - half - 5 && r.left < cx + half + 5 && r.top < cy + 19 && r.bottom > cy - 19,
        )
      )
        continue;
      best = { x: Math.round(cx), y: Math.round(cy), edge: scale > 1 };
      if (!score) return best;
      distance = score;
    }
  }
  return best;
}

function guide(ctx, marker, target, anchor, title, detail, color, obstacles, guides) {
  const compact = innerWidth < 680 || innerHeight < 500;
  ctx.save();
  ctx.font = '600 ' + (compact ? 11 : 12) + 'px ' + face;
  const textWidth = Math.ceil(ctx.measureText(title).width);
  const half = Math.ceil((textWidth + (detail ? ctx.measureText(detail).width + 9 : 0) + 37) / 2);
  const place = guidePosition(anchor, half, obstacles);
  if (place) {
    const { x, y, edge } = place;
    const left = x - half;
    const right = x + half;
    const angle = Math.atan2(target.y - y, target.x - x);
    const area = { marker, left, right, top: y - 14, bottom: y + 14 };
    obstacles.push(area);
    guides.push(area);
    // A displaced tag points to the objective, even for sites hidden behind
    // a HUD panel. Keep the center of a build/capture zone free for orders.
    const offset = edge || Math.abs(x - anchor.x) > 12 || Math.abs(y - anchor.y) > 12;
    ctx.beginPath();
    ctx.roundRect(left + 0.5, y - 13.5, half * 2, 27, 4);
    ctx.fillStyle = ink;
    ctx.fill();
    stroke(ctx, color + 'b0');
    ctx.fillStyle = color;
    ctx.textBaseline = 'middle';
    ctx.fillText(title, left + 26, y + 1);
    if (detail) {
      ctx.fillStyle = white;
      ctx.fillText(detail, left + 35 + textWidth, y + 1);
    }
    if (marker.progress > 0) {
      ctx.fillStyle = color;
      ctx.fillRect(left + 2, y + 12, Math.round((half * 2 - 4) * Math.min(1, marker.progress)), 2);
    }
    ctx.translate(left + 13, y);
    ctx.fillStyle = color;
    if (offset) {
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.moveTo(7, 0);
      ctx.lineTo(-5, 5);
      ctx.lineTo(-3, 0);
      ctx.lineTo(-5, -5);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.rotate(Math.PI / 4);
      ctx.beginPath();
      ctx.rect(-4, -4, 8, 8);
      stroke(ctx, color, 1.5);
      ctx.fillRect(-1.5, -1.5, 3, 3);
    }
  }
  ctx.restore();
}

export function sensors(field, overlayCanvas, mapCanvas) {
  overlayCanvas.style.pointerEvents = 'none';
  const ctx = overlayCanvas.getContext('2d'),
    radar = mapCanvas.getContext('2d');
  const ground = mapLayer(field.size);
  const panels = [...document.querySelectorAll('#hud > :not(#bar), #bar > *')];
  const v = new globalThis.THREE.Vector3(),
    { camera } = field;
  // Use camera depth for ring dimensions so the same selection fits near and far hulls.
  function project(x, z, y = height(x, z)) {
    v.set(x, y, z).applyMatrix4(camera.matrixWorldInverse);
    const depth = -v.z;
    v.applyMatrix4(camera.projectionMatrix);
    if (Math.abs(v.z) > 1) return;
    return {
      x: ((1 + v.x) * innerWidth) / 2,
      y: ((1 - v.y) * innerHeight) / 2,
      scale: (innerHeight * camera.projectionMatrix.elements[5]) / (2 * depth),
      squeeze: clamp((camera.position.y - y) / depth, 0.25, 1),
    };
  }

  // Spires cannot move to close a gap. Show the exact firing radius over
  // the local terrain, both when planning a site and inspecting its defenses.
  function coverage({ x, z, kind, radius = STATS[kind].range }, color) {
    ctx.beginPath();
    for (let j = 0; j <= 96; j++) {
      const angle = (j * tau) / 96;
      const p = project(x + radius * Math.cos(angle), z + radius * Math.sin(angle));
      if (p) ctx.lineTo(p.x, p.y);
    }
    ctx.fillStyle = color + '0a';
    ctx.fill();
    ctx.setLineDash([6, 5]);
    if (kind == null) stroke(ctx, '#08162391', 3);
    stroke(ctx, kind == null ? color : color + 'cc', 1.35);
    ctx.setLineDash([]);
  }

  function waypoints(s, ui, anchors, obstacles) {
    for (const m of ui.targets) {
      const p = project(m.x, m.z);
      // Near zoom may put a southern waypoint behind the camera entirely.
      // In command view north stays up, so its ground bearing remains valid.
      const target = p ?? {
        x: innerWidth / 2 + (m.x - field.center.x) * innerHeight,
        y: innerHeight / 2 + (m.z - field.center.z) * innerHeight * Math.sin(field.pitch),
      };
      const anchor = anchors.get(m.id) ?? {
        x: target.x,
        y: target.y - (p ? clamp(p.scale * p.squeeze * m.radius, 24, 90) : 0),
      };
      let title = m.label,
        detail = markerDetail(m, s.mission),
        color = toneOf(m);
      if (m.convoy) {
        const hulls = s.units.filter((u) => u.convoy);
        if (s.mission === 4) title = 'Convoy ×' + hulls.length;
        const weakest = Math.min(...hulls.map((u) => u.hp / u.max));
        if (weakest < 0.5) {
          detail = Math.ceil(weakest * 100) + '%';
          color = coral;
        }
      }
      guide(ctx, m, target, { x: anchor.x, y: anchor.y - 23 }, title, detail, color, obstacles, ui.guides);
    }
  }

  return function draw(s, ui) {
    const selected = new Set(ui.ids);
    const routes = squadRoutes(s.units, selected);
    const territory = territoryFor(s);
    map(radar, ground, field, s, selected, ui.ping, ui.markers, routes, territory);
    ui.guides = [];
    const anchors = new Map();
    const marked = new Set(ui.targets.map((m) => m.id));
    fit(ctx, innerWidth, innerHeight);
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    drawRoutes(ctx, routes, project);
    for (const m of ui.targets) {
      if (m.convoy) continue;
      if (!m.id) coverage(m, toneOf(m));
      else {
        const p = project(m.x, m.z);
        if (p) ring(ctx, p, m.radius * 0.76, toneOf(m), true, true);
      }
    }
    if (ui.preview?.kind === 10) coverage(ui.preview, ui.preview.valid ? mint : coral);
    const assigned = new Map(),
      bases = [];
    let tooltip;
    for (const u of s.units) {
      const { id, kind, side, order, building } = u;
      if (!side && kind === 6 && !building) bases.push(u);
      if (!side && order?.type === 'gather')
        assigned.set(order.target, (assigned.get(order.target) || 0) + 1);
      const model = field.screen.get(id);
      if (!model) continue;
      const active = selected.has(id) || ui.focus === id;
      const hover = !ui.preview && !ui.box && ui.hover === id;
      const job = building || u.queue[0];
      const bar = active || hover || side || u.hp < u.max || job || u.convoy || marked.has(id);
      const indicate = !bar && STATS[kind].speed && !ui.preview;
      if (!bar && !indicate && kind !== 0) continue;
      const { x, z, span, high, base, sx, sy } = model;
      const p = project(x, z, base);
      if (!p) continue;
      const color = u.convoy ? mint : side ? coral : ice;
      // A broken arc stays distinct from gold selection rings and cargo
      // icons. Fade out when the hull is large enough to show its paint.
      if (indicate) {
        // A longer weapon or wing should move the arc outward without
        // hiding it sooner on a slender hull.
        const size = p.scale * spans[kind];
        if (size < 52) {
          const r = clamp(size * 0.57, 7, 19) * (span / spans[kind]);
          ctx.globalAlpha = clamp((52 - size) / 19, 0, 1);
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, r, r * p.squeeze, 0, kind === 0 ? 1.13 : 0.62, kind === 0 ? 2.01 : 2.52);
          stroke(ctx, '#031531e8', 3.9);
          stroke(ctx, kind === 0 ? '#85dfff' : '#52baff', 1.95);
          ctx.globalAlpha = 1;
        }
        if (kind !== 0) continue;
      }
      if (u.convoy) ring(ctx, p, span * 0.72, color, true);
      if (active && !ui.preview && selected.size < 2) {
        if (kind === 10) coverage(u, color);
        const radius =
          kind === 12
            ? LOAD_RADIUS
            : kind === 11
              ? SCREEN_RADIUS
              : kind === 1
                ? stats(u).spot
                : kind === 0 && (!order || order.type === 'hold')
                  ? REPAIR_RADIUS
                  : 0;
        if (radius && !u.convoy) coverage({ x, z, kind, radius }, side ? coral : mint);
      }
      if (active || hover)
        ring(ctx, p, span * 0.62, active && !side ? gold : color, active, high > span * 0.7);
      const width = Math.round(clamp(p.scale * span * 0.8, active || hover ? 30 : 17, kind === 6 ? 75 : 42));
      const left = Math.round(sx - width / 2);
      const crown = project(x, z, base + high);
      // Project the roof and leave space for flat hulls and the Spire's overhanging barrel.
      const margin = Math.max((span - high) * 0.45, span * (kind === 10 ? 0.38 : 0.12));
      const top = Math.round((crown?.y ?? sy) - 9 - p.scale * p.squeeze * margin);
      if (marked.has(id)) anchors.set(id, { x: sx, y: top });
      const effect = groundEffect(territory, u);
      if (bar) {
        meter(ctx, left, top, width, u.hp / u.max, color);
        if (effect >= 0 || effect === CONTESTED) {
          ctx.save();
          ctx.translate(left - 7, top + 1.5);
          if (effect === CONTESTED) ctx.rotate(Math.PI / 4);
          ctx.fillStyle = ink;
          ctx.fillRect(-4.5, -4.5, 9, 9);
          ctx.fillStyle = effect === CONTESTED ? gold : mint;
          ctx.fillRect(-3.5, -1, 7, 2);
          ctx.fillRect(-1, -3.5, 2, 7);
          ctx.restore();
        }
      }
      if (job) meter(ctx, left, top + 5, width, 1 - job.remaining / job.seconds, gold);
      if (building && !building.builder && !hover) label(ctx, sx, top - 4, 'Paused', '', gold);
      if (kind === 0 && !side) {
        if (u.cargo) resource(ctx, bar ? left - 7 : sx, top + 1, u.cargo.type, 3.8);
        if (u.repairing && !hover) label(ctx, sx, top - 4, 'Repairing', '', mint);
        else if (!order && !hover && !workerOnMission(u, ui.targets))
          label(ctx, sx, top - 4, 'Idle', '', gold);
      }
      if (hover) {
        const name = u.convoy ? 'Transport ' + u.convoy : design(modelKind(u), u.faction).name;
        let detail = u.shielded ? 'Shield active' : Math.ceil(u.hp) + ' HP';
        if (kind === 12 && !u.convoy) detail += ' · ' + u.passengers.length + '/' + CAPACITY + ' aboard';
        if (u.carrierId) detail += ' · Wing';
        if (building) detail = building.builder ? Math.ceil(building.remaining) + 's' : 'Paused';
        if (kind === 0 && !side) {
          if (u.repairing) detail = 'Repairing';
          else if (u.cargo) detail = u.cargo.amount + ' ' + u.cargo.type;
          else if (order?.phase === 'extract') detail = 'Extracting';
          else if (order?.phase === 'build') detail = 'Building';
          else if (!order) detail = workerOnMission(u, ui.targets) ? 'On assignment' : 'Idle';
        }
        if (effectText(effect)) detail += ' · ' + effectText(effect);
        tooltip = [sx, top - 4, name, detail, color];
      }
    }

    const obstacles = panels.filter((el) => !el.hidden).map((el) => el.getBoundingClientRect());
    waypoints(s, ui, anchors, obstacles);
    const obscured = (x, y, half) =>
      obstacles.some((r) => r.left < x + half && r.right > x - half && r.top < y && r.bottom > y - 24);
    for (const node of s.nodes) {
      const p = project(node.x, node.z);
      if (!p || p.x < 0 || p.x > innerWidth || p.y < 0 || p.y > innerHeight + 4) continue;
      const { id, type, remaining } = node;
      const count = assigned.get(id) || 0;
      const active = !ui.preview && !ui.box && (ui.hover ?? ui.focus) === id;
      if (!active && (remaining <= 0 || p.scale <= 29 || ui.preview)) continue;

      // Anchor beside the approach when a deposit is in front of its drop-off.
      // Tracking individual workers instead would shift the tag on every trip.
      let x = p.x,
        y = p.y - p.scale * 1.22 - 4;
      if (count && bases.length) {
        const near = bases.reduce((a, b) => (dist(a, node) < dist(b, node) ? a : b));
        const base = project(near.x, near.z);
        if (base && p.y - base.y > Math.abs(p.x - base.x) * 0.7) {
          const dir = p.x < base.x ? -1 : 1;
          const half = active ? 98 : 56;
          for (const side of [dir, -dir]) {
            const offset = p.x + side * (p.scale * 1.26 + 26);
            const edge = p.y - p.scale * 0.88;
            if (offset < half || offset > innerWidth - half || obscured(offset, edge, half)) continue;
            x = offset;
            y = edge;
            ctx.beginPath();
            ctx.moveTo(x - 20 * side, y);
            ctx.lineTo(p.x + side * p.scale * 0.84, p.y - p.scale * 0.56);
            stroke(ctx, ink, 2.5);
            stroke(ctx, tone(type));
            break;
          }
        }
      }
      if (active) {
        ring(ctx, p, 1.18, tone(type), true, true);
        const name = node.blocked ? 'Supply cut' : remaining > 0 ? remaining + ' ' + type : 'Depleted';
        tooltip = [x, y, name, count + ' assigned', tone(type), type];
      } else if (!obscured(x, y, count ? 56 : 34)) {
        if (node.blocked) label(ctx, x, y, 'Route cut', '', coral);
        else label(ctx, x, y, String(remaining), count, tone(type), type);
      }
    }
    if (tooltip) label(ctx, ...tooltip);
    if (ui.ping && ui.ping.age < 1) {
      const p = project(ui.ping.x, ui.ping.z);
      if (p) order(ctx, p, ui.ping);
    }
    if (ui.box) box(ctx, ui.box);
  };
}
