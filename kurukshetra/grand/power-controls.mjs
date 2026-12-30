import { DT } from '../src/mission/state.mjs';
import { active, heroes, ultimates, inner, radii, reach } from './powers.mjs';
import { $, formatCount } from './ui.mjs';
import { colors } from './roster.mjs';

const set = (node, text) => { if (node.textContent !== text) node.textContent = text; };
const seconds = (end, tick) => ((end - tick) * DT).toFixed(1) + 's';

// Project the same rings as the simulation uses for distance tests. At
// command zoom the terrain can cross the camera, so clip the far arc.
function ring(ctx, p, radius, project, tint, fill) {
  ctx.beginPath();
  let open = false;
  for (let i = 0; i <= 96; i++) {
    const t = i * Math.PI / 48;
    const [x, y, z] = project({ x: p.x + radius * Math.cos(t), z: p.z + radius * Math.sin(t) });
    if (z > 1 || z < -1) { open = true; continue; }
    if (open) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
    open = false;
  }
  ctx.lineWidth = 2;
  ctx.strokeStyle = tint;
  ctx.stroke();
  if (fill) {
    ctx.fillStyle = tint + '28';
    ctx.fill();
  }
}

export function powerControls({ s, aim, mode, toast, select, project, order, go, ready, start }) {
  const side = s.player, commander = s.commanders[side], hero = heroes[side], spell = ultimates[side];
  const summon = $('summon'), cast = $('ultimate'), portrait = $('commander'), cancel = $('cancelPower');
  portrait.title = 'Select and center on ' + hero.name + ' (E)';
  portrait.innerHTML = `<img src="../art/${hero.id}.webp" alt="${hero.name}"><i></i><kbd>E</kbd>`;
  const health = portrait.querySelector('i');
  cast.title = side
    ? 'Mark a strike within ' + reach + ' tiles. After 4s, enemies take 260 damage inside the core and 100 in the outer ring. One use.'
    : 'Transform Krishna for 12s. Six pulses deal 32 damage each. The first shields nearby allies for 30 HP for 6s. One use.';
  cast.innerHTML = `<img src="../art/${spell.id}.webp" alt=""><span>${spell.name}<small></small></span><kbd>R</kbd>`;
  const detail = cast.querySelector('small');
  const alert = $('omen');
  function focus(point, radius) {
    const d = Math.max(1, innerHeight / innerWidth) * radius;
    if (point.kind === 'P17') go(point.x, point.z, d, 11, .47);
    else if (point.kind === 'K17') go(point.x, point.z, d, 9, .73);
    else go(point.x, point.z, d, .23);
  }
  function invoke(point = {}) {
    const error = order(s, [], { type: 'ultimate', ...point });
    if (error) return toast(error);
    aim();
    focus(s.powers[side], side ? 242 : 171);
    if (ready()) start();
  }
  function action(name) {
    if (s.result) return;
    if (name === 'commander') {
      if (!commander.hp) return toast(hero.name + ' has fallen');
      select([commander]);
      focus(commander, 16);
      return;
    }
    if (s.powers[side]) {
      if (active(s, side)) focus(s.powers[side], side ? 242 : 171);
      else toast(spell.name + ' has already been used');
      return;
    }
    if (!commander.hp) return toast(hero.name + ' has fallen');
    if (!side) return invoke();
    if (mode() === 'ultimate') return aim();
    focus(commander, 457);
    aim('ultimate');
  }
  portrait.onclick = () => action('commander');
  cast.onclick = () => action('ultimate');
  cancel.onclick = () => {
    const error = order(s, [], { type: 'cancelPower' });
    if (error) return toast(error);
    toast(spell.name + ' ended');
  };
  alert.onclick = () => {
    const p = active(s, 1) ?? active(s, 0);
    if (p) focus(p, p.radius * 3.5);
  };
  function update() {
    const tick = s.tick + 1;
    const p = s.powers[side], live = active(s, side);
    if (mode() === 'ultimate' && (!commander.hp || p)) aim();
    const aiming = mode() === 'ultimate';
    const label = live ? seconds(p.end, tick) + ' · Active' : p?.cancelled ? 'Interrupted' :
      p ? formatCount(p.kills) + ' slain' : !commander.hp ? hero.name + ' fallen' :
      aiming ? 'Choose a target' : hero.name + ' · Ready';
    set(detail, label);
    const pressed = aiming || !!live;
    if ((cast.getAttribute('aria-pressed') === 'true') !== pressed) cast.setAttribute('aria-pressed', pressed);
    if (cancel.hidden !== !live) cancel.hidden = !live;
    const disabled = !!s.result || !live && (!!p || !commander.hp);
    if (disabled !== cast.disabled) cast.disabled = disabled;
    if (portrait.disabled !== !commander.hp) portrait.disabled = !commander.hp;
    health.style.transform = 'scaleX(' + commander.hp / commander.max + ')';
    summon.classList.toggle('casting', !!live);
    const k = active(s, 1), v = active(s, 0);
    if ((!k && !v) !== alert.hidden) alert.hidden = !k && !v;
    if (!alert.hidden) {
      const info = k ? 'Brahmastra · ' + (side ? 'Impact in ' : 'Evacuate · ') + seconds(k.end, tick)
        : 'Vishvarupa · Pulse ' + Math.min(v.count + 1, v.pulses.length) + ' in ' + seconds(v.pulses[v.count], tick);
      set(alert, info);
      alert.style.setProperty('--alert', colors[k ? 1 : 0]);
    }
  }
  function draw(ctx, point) {
    ctx.save();
    if (mode() === 'ultimate') {
      ctx.setLineDash([6, 5]);
      ring(ctx, commander, reach, project, '#ffda87');
      ctx.setLineDash([]);
      if (point) {
        const inRange = Math.hypot(point.x - commander.x, point.z - commander.z) <= reach;
        const color = inRange ? '#ff5a23' : '#998888';
        ring(ctx, point, radii[side], project, color, true);
        ring(ctx, point, inner, project, inRange ? '#ffe891' : color, true);
      }
    }
    if (commander.hp && !active(s, side)) {
      const [x, y, depth] = project(commander);
      if (depth >= -1 && depth <= 1) {
        ctx.translate(x, y - 10);
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-6, -8); ctx.lineTo(0, -16); ctx.lineTo(6, -8); ctx.closePath();
        ctx.strokeStyle = '#fff3bf';
        ctx.fillStyle = colors[side];
        ctx.shadowBlur = 4; ctx.shadowColor = '#000';
        ctx.fill(); ctx.stroke();
      }
    }
    ctx.restore();
  }
  return { action, invoke, update, draw };
}
