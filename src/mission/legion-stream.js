import { fillFormationPoses, formationLength } from '../armada/formation.js';
import { legionOrder } from './legions.js';

// Unit and army identities are shared with the selection, follow camera and
// order previews. Reuse those identities as the packed combat frame arrives.
export function legionStream(s, feed, worker, fail, onReady) {
  const roster = [null, ...s.units];
  if (feed) {
    const opening = feed.get(feed.latest);
    opening.endpoints = fillFormationPoses(opening, new Float32Array(formationLength(opening)));
  }
  // Keep the original actor references held by the HUD. Resolve live
  // values only when inspected, instead of rewriting 150,000 objects
  // each tick. The simulation owns the writable actors in its worker.
  let live = feed?.get(feed.latest).live;
  const cleared = new Uint32Array(roster.length);
  const view = {
    get x() { return live.coords[2 * live.order[this.id] - 2]; },
    get z() { return live.coords[2 * live.order[this.id] - 1]; },
    get hp() { return live.details[4 * live.order[this.id] - 3] / 10; },
    get focus() {
      if (cleared[this.id] === s.tick + 1) return undefined;
      return live.details[4 * live.order[this.id] - 2] || null;
    },
    // An order clears a lock until the first recomputed tick arrives.
    set focus(value) { cleared[this.id] = value === undefined ? s.tick + 1 : 0; },
  };
  for (const u of s.units) {
    delete u.x;
    delete u.z;
    delete u.hp;
    delete u.focus;
    Object.setPrototypeOf(u, view);
  }
  let revision = 0, requested = s.tick, failure;
  const waiters = [], pending = [];
  function request(command) {
    if (command) {
      pending.length = 0;
      requested = s.tick;
      revision++;
    }
    const buffer = feed?.takeBuffer(), endpoints = feed?.takeEndpoints();
    const transfer = [];
    if (buffer) transfer.push(buffer);
    if (endpoints) transfer.push(endpoints);
    worker.postMessage({ player: s.player, factions: s.factions, tick: requested++, revision, command, buffer, endpoints }, transfer);
  }
  worker.onmessage = ({ data }) => {
    if (failure || data.revision !== revision) return;
    pending.push(data);
    // At 4×, 80 ticks are due every second, even on a 60 Hz display.
    // Drain any debt between draws before waiting for another repaint.
    onReady?.();
    if (!pending.length && !s.result) return;
    while (waiters.length) waiters.pop().resolve();
  };
  worker.onerror = worker.onmessageerror = (event) => {
    if (failure) return;
    failure = new Error(event.message || 'Grand Battle worker stopped');
    pending.length = 0;
    worker.terminate();
    while (waiters.length) waiters.pop().reject(failure);
    fail(failure);
  };
  request();
  return {
    ready() {
      if (failure) return Promise.reject(failure);
      if (!pending.length && !s.result) return new Promise((resolve, reject) => waiters.push({ resolve, reject }));
    },
    order(state, ids, cmd) {
      if (failure) return failure.message;
      const error = legionOrder(state, ids, cmd);
      if (!error) request({ ids: Uint32Array.from(ids), cmd });
      return error;
    },
    commit() {
      if (!pending.length) return false;
      const { frame, changes, armies, losses, result, reason, time, lastAlarm } = pending.shift();
      const { coords, details, shotIds, events, t } = frame;
      if (t !== s.tick + 2) throw Error('Unexpected Grand Battle tick');
      s.tick++;
      if (result) {
        pending.length = 0;
        worker.terminate();
      } else {
        // Keep the two workers occupied, but never get more than two
        // ticks ahead of the last committed order and firing locks.
        while (requested < s.tick + 2) request();
      }
      Object.assign(s, { losses, result, reason, time, lastAlarm, shots: shotIds, events });
      for (const army of armies) Object.assign(s.armies[army.side], army);
      for (const [type, id, x, z] of events) if (type === 1) {
        Object.defineProperties(roster[id], {
          hp: { value: 0 }, x: { value: x }, z: { value: z }, focus: { value: null },
        });
      }
      for (const [id, order, rotation] of changes) {
        roster[id].order = order;
        roster[id].rotation = rotation;
      }
      const count = coords.length / 2;
      if (count !== s.units.length) {
        s.units.length = count;
        for (let i = 0; i < count; i++) s.units[i] = roster[details[4 * i]];
      }
      feed.receive(frame, s, changes);
      live = feed.get(t).live;
      return true;
    },
  };
}
