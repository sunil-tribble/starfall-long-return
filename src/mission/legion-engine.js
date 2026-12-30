// The simulation can run two ticks ahead while the other worker poses
// the previous step. An order invalidates both speculative steps.
import { copyLegionPursuit, createLegions, legionOrder, stepLegions } from './legions.js?v=cb5092760be7';
import { checkpointRanks, LiveFeed } from './live-feed.js?v=18f79b067068';
import { fillFormationPoses, formationLength } from '../armada/formation.js?v=c80d9a6d0ec1';

// The numerical frame doubles as the physical rollback checkpoint. Keep
// command references local and preserve an unset focus after a fresh order.
function checkpoint(s) {
  const cooldown = new Float64Array(s.nextId), rotation = new Float64Array(s.nextId);
  const focus = new Array(s.nextId), orders = new Array(s.nextId), passes = new Array(s.nextId);
  let saved, pursuit, ranks;
  function record(u) {
    focus[u.id] = u.focus;
    orders[u.id] = u.order;
    passes[u.id] = u.pass;
  }
  return {
    rotation, orders, record,
    save(previous) {
      pursuit = copyLegionPursuit(s, pursuit);
      const { tick, time, lastAlarm, reason, result, units, armies, losses } = s;
      saved = { tick, time, lastAlarm, reason, result,
        armies: armies.map((a) => ({ ...a })), losses: losses.slice() };
      const size = units.length;
      ranks = checkpointRanks(size, s.nextId, ranks);
      const { coords, details, order } = ranks;
      order.fill(0);
      const changes = [];
      for (let i = 0; i < size; i++) {
        const u = units[i], id = u.id;
        if (previous && (u.order !== previous.orders[id] || u.rotation !== previous.rotation[id]))
          changes.push([id, u.order, u.rotation]);
        order[id] = i + 1;
        coords[2 * i] = u.x;
        coords[2 * i + 1] = u.z;
        details[4 * i] = id;
        details[4 * i + 1] = Math.round(10 * u.hp);
        details[4 * i + 2] = u.focus ?? 0;
        cooldown[id] = u.cooldown;
        rotation[id] = u.rotation;
        record(u);
      }
      const frame = { t: tick + 1, coords, details, events: s.events, shotIds: s.shots };
      return { changes, frame, armies, losses, result, reason, lastAlarm, time };
    },
    restore(roster) {
      // Replaying the same tick twice must not accumulate casualties.
      Object.assign(s, saved, { armies: saved.armies.map(a => ({ ...a })), losses: saved.losses.slice() });
      copyLegionPursuit(s, pursuit, true);
      const { details, coords } = ranks;
      s.units.length = coords.length / 2;
      for (let i = 0; i < s.units.length; i++) {
        const id = details[4 * i], u = roster[id];
        s.units[i] = u;
        u.x = coords[2 * i];
        u.z = coords[2 * i + 1];
        u.hp = details[4 * i + 1] / 10;
        u.cooldown = cooldown[id];
        u.rotation = rotation[id];
        u.focus = focus[id];
        u.order = orders[id];
        u.pass = passes[id];
      }
    },
  };
}

export function legionEngine(player, factions) {
  const s = createLegions(player, factions), roster = [null, ...s.units];
  const checkpoints = Array.from({ length: 3 }, () => checkpoint(s));
  checkpoints[0].save();
  return ({ tick, command, revision }) => {
    const before = checkpoints[tick % checkpoints.length];
    if (tick < s.tick && s.tick - tick < checkpoints.length) before.restore(roster);
    if (tick !== s.tick) throw Error('Grand Battle simulation lost its place');
    if (s.result) return;
    if (command) {
      // A second command can rewind to this same tick. Keep the issued
      // orders without recopying the physical state of every army.
      const error = legionOrder(s, command.ids, command.cmd, before.record);
      if (error) throw Error(error);
    }
    stepLegions(s);
    return { revision, ...checkpoints[s.tick % checkpoints.length].save(before) };
  };
}

export function legionPoses(player, factions) {
  const feed = new LiveFeed(createLegions(player, factions), { worker: true });
  const nextId = feed.get(feed.latest).live.order.length;
  return (result, { buffer, endpoints }) => {
    const { frame, changes } = result;
    feed.receive(frame, { mode: 'legions', nextId, shots: frame.shotIds }, changes);
    const current = feed.get(frame.t);
    const packed = result.frame = feed.pack();
    const source = packed.steering.data;
    // A revision can bring back a casualty, needing a longer buffer.
    if (buffer?.byteLength >= source.byteLength) {
      packed.steering.data = new Float64Array(buffer, 0, source.length);
      packed.steering.data.set(source);
    } else packed.steering.data = source.slice();
    packed.endpoints = fillFormationPoses(current, new Float32Array(endpoints ?? formationLength(current)));
    return result;
  };
}
