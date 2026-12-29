// Fast forward can have two fixed steps in flight. An order invalidates
// both so that its firing locks and collisions apply on the very next step.
import { copyLegionPursuit, createLegions, legionOrder, stepLegions } from './legions.js?v=c59b74014cad';
import { LiveFeed } from './live-feed.js?v=022663660c4c';

function checkpoint(s) {
  // A dense, one-based roster survives compaction. Keep doubles exact and
  // preserve the distinction between a cleared lock and a fresh command.
  const roster = [null, ...s.units], active = new Uint16Array(s.nextId);
  const values = new Float64Array(5 * s.nextId);
  const focus = new Array(s.nextId), orders = new Array(s.nextId), passes = new Array(s.nextId);
  let saved, pursuit;
  return {
    save() {
      pursuit = copyLegionPursuit(s, pursuit);
      const { tick, time, lastAlarm, reason, result, units, armies, losses } = s;
      saved = { tick, time, lastAlarm, reason, result, count: units.length,
        armies: armies.map((a) => ({ ...a })), losses: losses.slice() };
      for (let i = 0; i < units.length; i++) {
        const u = units[i], id = u.id, j = 5 * id;
        active[i] = id;
        values[j] = u.x;
        values[j + 1] = u.z;
        values[j + 2] = u.hp;
        values[j + 3] = u.cooldown;
        values[j + 4] = u.rotation;
        focus[id] = u.focus;
        orders[id] = u.order;
        passes[id] = u.pass;
      }
    },
    changes() {
      const changed = [];
      for (const u of s.units)
        if (u.order !== orders[u.id] || u.rotation !== values[5 * u.id + 4])
          changed.push([u.id, u.order, u.rotation]);
      return changed;
    },
    restore() {
      const { count, ...state } = saved;
      Object.assign(s, state);
      copyLegionPursuit(s, pursuit, true);
      s.units.length = count;
      for (let i = 0; i < count; i++) {
        const id = active[i], u = roster[id], j = 5 * id;
        s.units[i] = u;
        u.x = values[j];
        u.z = values[j + 1];
        u.hp = values[j + 2];
        u.cooldown = values[j + 3];
        u.rotation = values[j + 4];
        u.focus = focus[id];
        u.order = orders[id];
        u.pass = passes[id];
      }
    },
  };
}

export function legionEngine(player) {
  const s = createLegions(player), feed = new LiveFeed(s, { worker: true });
  const checkpoints = [checkpoint(s), checkpoint(s)];
  return ({ tick, command, revision }) => {
    const before = checkpoints[tick % checkpoints.length];
    if (tick < s.tick && s.tick - tick <= checkpoints.length) before.restore();
    if (tick !== s.tick) throw Error('Grand Battle simulation lost its place');
    // A prefetched request can follow a terminal step before the UI sees it.
    if (s.result) return;
    if (command) {
      const error = legionOrder(s, command.ids, command.cmd);
      if (error) throw Error(error);
    }
    before.save();
    stepLegions(s);
    feed.record(s);
    const changes = before.changes();
    const { armies, losses, result, reason, lastAlarm, time } = s;
    return { revision, changes, frame: feed.pack(), armies, losses, result, reason, lastAlarm, time };
  };
}
