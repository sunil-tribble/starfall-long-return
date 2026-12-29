// Fast forward can have two fixed steps in flight. An order invalidates
// both so that its firing locks and collisions apply on the very next step.
import { copyLegionPursuit, createLegions, legionOrder, stepLegions } from './legions.js?v=3593ae2f7676';
import { LiveFeed } from './live-feed.js?v=6d3f932e2ec4';

// The immutable feed already owns exact positions, rotation and integer
// damage. Only capture the remaining simulation state for command replay.
function checkpoint(s) {
  const cooldown = new Float64Array(s.nextId);
  const focus = new Array(s.nextId), orders = new Array(s.nextId), passes = new Array(s.nextId);
  let saved, pursuit;
  return {
    orders,
    save(live, previous) {
      this.live = live;
      pursuit = copyLegionPursuit(s, pursuit);
      const { tick, time, lastAlarm, reason, result, units, armies, losses } = s;
      saved = { tick, time, lastAlarm, reason, result,
        armies: armies.map((a) => ({ ...a })), losses: losses.slice() };
      const changed = [];
      for (let i = 0; i < units.length; i++) {
        const u = units[i], id = u.id;
        if (previous && (u.order !== previous.orders[id] || live.roster[id] !== previous.live.roster[id]))
          changed.push([id, u.order, u.rotation]);
        cooldown[id] = u.cooldown;
        focus[id] = u.focus;
        orders[id] = u.order;
        passes[id] = u.pass;
      }
      return changed;
    },
    restore(roster) {
      Object.assign(s, saved);
      copyLegionPursuit(s, pursuit, true);
      const { size, details, coords } = this.live;
      s.units.length = size;
      for (let i = 0; i < size; i++) {
        const id = details[4 * i], u = roster[id];
        s.units[i] = u;
        u.x = coords[2 * i];
        u.z = coords[2 * i + 1];
        u.hp = details[4 * i + 1] / 10;
        u.cooldown = cooldown[id];
        u.rotation = this.live.roster[id].rotation;
        u.focus = focus[id];
        u.order = orders[id];
        u.pass = passes[id];
      }
    },
  };
}

export function legionEngine(player) {
  const s = createLegions(player), feed = new LiveFeed(s, { worker: true });
  const roster = [null, ...s.units];
  const checkpoints = Array.from({ length: feed.history.length }, () => checkpoint(s));
  checkpoints[0].save(feed.get(feed.latest).live);
  return ({ tick, command, revision }) => {
    const before = checkpoints[tick % checkpoints.length];
    if (tick < s.tick && s.tick - tick < checkpoints.length) before.restore(roster);
    if (tick !== s.tick) throw Error('Grand Battle simulation lost its place');
    // A prefetched request can follow a terminal step before the UI sees it.
    if (s.result) return;
    if (command) {
      const error = legionOrder(s, command.ids, command.cmd);
      if (error) throw Error(error);
      // Multiple orders can replace the very same speculative tick.
      before.save(before.live);
    }
    stepLegions(s);
    feed.record(s);
    const after = checkpoints[s.tick % checkpoints.length];
    const changes = after.save(feed.get(feed.latest).live, before);
    const { armies, losses, result, reason, lastAlarm, time } = s;
    return { revision, changes, frame: feed.pack(), armies, losses, result, reason, lastAlarm, time };
  };
}
