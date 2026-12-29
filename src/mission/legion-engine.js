// Keep one fixed step in flight. If new orders arrive before presentation,
// recompute that step from its exact firing locks and collision state. The
// player never has to wait out a tick that was planned before the order.
import { copyLegionPursuit, createLegions, legionOrder, stepLegions } from './legions.js?v=1aebf8774907';
import { LiveFeed } from './live-feed.js?v=0b7d0131eaca';

function checkpoint(s) {
  const rows = s.units.map((unit) => ({ unit }));
  const active = [];
  let saved, pursuit;
  return {
    rows,
    save() {
      pursuit = copyLegionPursuit(s, pursuit);
      const { tick, time, lastAlarm, reason, result, units, armies, losses } = s;
      saved = { tick, time, lastAlarm, reason, result, count: units.length,
        armies: armies.map((a) => ({ ...a })), losses: losses.slice() };
      for (let i = 0; i < units.length; i++) {
        const u = units[i], row = rows[u.id - 1];
        row.x = u.x;
        row.z = u.z;
        row.hp = u.hp;
        row.cooldown = u.cooldown;
        row.rotation = u.rotation;
        row.focus = u.focus;
        row.order = u.order;
        row.pass = u.pass;
        active[i] = row;
      }
    },
    restore() {
      const { count, ...state } = saved;
      Object.assign(s, state);
      copyLegionPursuit(s, pursuit, true);
      s.units.length = count;
      for (let i = 0; i < count; i++) {
        const row = active[i], u = row.unit;
        s.units[i] = u;
        u.x = row.x;
        u.z = row.z;
        u.hp = row.hp;
        u.cooldown = row.cooldown;
        u.rotation = row.rotation;
        u.focus = row.focus;
        u.order = row.order;
        u.pass = row.pass;
      }
    },
  };
}

export function legionEngine(player) {
  const s = createLegions(player), feed = new LiveFeed(s, { worker: true });
  const before = checkpoint(s);
  return ({ tick, command, revision }) => {
    if (tick === s.tick - 1) before.restore();
    if (tick !== s.tick) throw Error('Grand Battle simulation lost its place');
    if (command) {
      const error = legionOrder(s, command.ids, command.cmd);
      if (error) throw Error(error);
    }
    before.save();
    stepLegions(s);
    feed.record(s);
    const changes = [];
    for (const u of s.units) {
      const old = before.rows[u.id - 1];
      if (u.order !== old.order || u.rotation !== old.rotation)
        changes.push([u.id, u.order, u.rotation]);
    }
    const { armies, losses, result, reason, lastAlarm, time } = s;
    return { revision, changes, frame: feed.pack(), armies, losses, result, reason, lastAlarm, time };
  };
}
