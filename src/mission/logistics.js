import { DT, dist } from './state.js';
import { workerStatus, online } from './economy.js';
import { isControllable } from './objectives.js';
import { order } from './game.js';

// Sample actual cargo delivered, so a payment, refund or new research project
// never looks like a change in production. Windows begin afresh after a resume.
export function production(s) {
  const samples = [];
  function sample() {
    samples.push({ time: s.time, ...s.delivered });
    if (samples.length > 61) samples.shift();
  }
  sample();
  return {
    tick() {
      if (s.tick % Math.round(1 / DT) === 0) sample();
    },
    totals() {
      const first = samples[0],
        last = samples.at(-1);
      return {
        seconds: Math.round(last.time - first.time),
        minerals: (last.minerals ?? 0) - (first.minerals ?? 0),
        gas: (last.gas ?? 0) - (first.gas ?? 0),
      };
    },
  };
}

function crews(s) {
  return s.units.filter((u) => isControllable(u) && u.kind === 0 && u.order?.type === 'gather');
}
export function transfer(s, resource) {
  // An idle surveyor might be holding a rescue ring. Only move active haulers.
  const ids = crews(s).map((u) => u.id);
  if (!ids.length) return 'No active haulers. Use Engineers to assign an idle engineer.';
  return order(s, ids, { type: 'reassign', resource });
}
export function routes(s) {
  const bases = s.units.filter(online);
  const workers = crews(s);
  return s.nodes.map((node) => ({
    node,
    assigned: workers.filter((u) => u.order.target === node.id).length,
    tiles: Math.min(...bases.map((base) => dist(base, node))),
  }));
}

export function manifest(s, window) {
  const crew = workerStatus(s);
  const columns = routes(s);
  const count = crew.total - crew.minerals - crew.gas;
  return `<div class="manifest">
    <small>Delivered in the last ${window.seconds}s</small>
    <div class="income">
      <span><b>+${window.minerals}</b> minerals<br>${crew.minerals} hauling</span>
      <span><b>+${window.gas}</b> gas<br>${crew.gas} hauling</span>
      <span><b>${crew.total}</b> crew<br>${count} off route</span>
    </div>
    <div class="haul-row"><span>Deposit</span><span>Left</span><span>Crew</span><span>To base</span></div>
    ${columns
      .map(
        ({ node, assigned, tiles }, i) => `
      <button class="haul-row ${node.type}" data-node="${i}" ${node.remaining ? '' : 'disabled'}>
        <span>${node.type === 'gas' ? 'Gas' : 'Ore'} ${i + 1} ↗</span>
        <span class="${node.remaining <= node.max / 5 ? 'low' : ''}"><i style="width:${(100 * node.remaining) / node.max}%"></i>${node.remaining}</span>
        <span>${assigned || '–'}</span>
        <span>${node.blocked ? 'Route cut' : tiles.toFixed(1) + ' tiles'}</span>
      </button>`,
      )
      .join('')}
    <p>Choose a deposit to locate it. A nearby Outpost shortens the haul. Transfers move one active hauler and preserve cargo.</p></div>`;
}
