import { legionOrder } from './legions.js';

// Unit and army identities are shared with the selection, follow camera and
// order previews. Reuse those identities as the packed combat frame arrives.
export function legionStream(s, feed, worker, fail, onReady) {
  const roster = [null, ...s.units];
  let revision = 0, pending, failure;
  const waiters = [];
  function request(command) {
    pending = null;
    worker.postMessage({ player: s.player, tick: s.tick, revision: ++revision, command });
  }
  worker.onmessage = ({ data }) => {
    if (failure || data.revision !== revision) return;
    pending = data;
    // At 4×, 80 ticks are due every second, even on a 60 Hz display.
    // Drain any debt between draws before waiting for another repaint.
    onReady?.();
    if (!pending && !s.result) return;
    while (waiters.length) waiters.pop().resolve();
  };
  worker.onerror = worker.onmessageerror = (event) => {
    if (failure) return;
    failure = new Error(event.message || 'Grand Battle worker stopped');
    pending = null;
    worker.terminate();
    while (waiters.length) waiters.pop().reject(failure);
    fail(failure);
  };
  request();
  return {
    ready() {
      if (failure) return Promise.reject(failure);
      if (!pending && !s.result) return new Promise((resolve, reject) => waiters.push({ resolve, reject }));
    },
    order(state, ids, cmd) {
      if (failure) return failure.message;
      const error = legionOrder(state, ids, cmd);
      if (!error) request({ ids: Uint16Array.from(ids), cmd });
      return error;
    },
    commit() {
      if (!pending) return false;
      const { frame, changes, armies, losses, result, reason, time, lastAlarm } = pending;
      const { coords, details, shotIds, events, t } = frame;
      if (t !== s.tick + 2) throw Error('Unexpected Grand Battle tick');
      s.tick++;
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
      if (result) {
        pending = null;
        worker.terminate();
      } else request();
      feed.receive(frame, s);
      return true;
    },
  };
}
