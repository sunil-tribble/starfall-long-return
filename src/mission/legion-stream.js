import { legionOrder } from './legions.js';

// Unit and army identities are shared with the selection, follow camera and
// order previews. Reuse those identities as the packed combat frame arrives.
export function legionStream(s, feed, worker, fail, onReady) {
  const roster = [null, ...s.units];
  let revision = 0, requested = s.tick, failure;
  const waiters = [], pending = [];
  function request(command) {
    if (command) {
      pending.length = 0;
      requested = s.tick;
      revision++;
    }
    const buffer = feed?.takeBuffer();
    worker.postMessage({ player: s.player, tick: requested++, revision, command, buffer }, buffer ? [buffer] : []);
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
      if (!error) request({ ids: Uint16Array.from(ids), cmd });
      return error;
    },
    commit(fast = false) {
      if (!pending.length) return false;
      const { frame, changes, armies, losses, result, reason, time, lastAlarm } = pending.shift();
      const { coords, details, shotIds, events, t } = frame;
      if (t !== s.tick + 2) throw Error('Unexpected Grand Battle tick');
      s.tick++;
      if (result) {
        pending.length = 0;
        worker.terminate();
      } else {
        // Keep the worker busy during the draw when two ticks can fall
        // within one refresh. Drain back to one as soon as the rate drops.
        const limit = s.tick + (fast ? 2 : 1);
        while (requested < limit) request();
      }
      Object.assign(s, { losses, result, reason, time, lastAlarm, shots: shotIds, events });
      for (const army of armies) Object.assign(s.armies[army.side], army);
      for (const [type, id] of events) if (type === 1) roster[id].hp = 0;
      for (const [id, order, rotation] of changes) {
        roster[id].order = order;
        roster[id].rotation = rotation;
      }
      const count = coords.length / 2;
      s.units.length = count;
      for (let i = 0; i < count; i++) {
        const u = roster[details[4 * i]];
        u.x = coords[2 * i];
        u.z = coords[2 * i + 1];
        u.hp = details[4 * i + 1] / 10;
        u.focus = details[4 * i + 2] || null;
        s.units[i] = u;
      }
      feed.receive(frame, s, changes);
      return true;
    },
  };
}
