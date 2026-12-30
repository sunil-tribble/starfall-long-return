import { LiveFeed } from '../src/mission/live-feed.mjs';

// The pose worker keeps all twelve steering channels for replay. Once the
// body animation has been baked into endpoints, the viewer still needs the
// exact heading for casualties, weapon bearing for Cinema and speed for audio.
export function packMotion(source, spare) {
  const length = source.length / 4;
  // Retire oversized storage as casualties accumulate, using the same
  // 1.5x capacity limit as the simulation checkpoints.
  const bytes = length * Float64Array.BYTES_PER_ELEMENT;
  const data = spare?.byteLength >= bytes && spare.byteLength <= 1.5 * bytes
    ? new Float64Array(spare, 0, length) : new Float64Array(length);
  for (let i = 0, j = 0; i < source.length; i += 12) {
    data[j++] = source[i];
    data[j++] = source[i + 2];
    data[j++] = source[i + 5];
  }
  return data;
}

function motion({ order, coords }, data) {
  const cursor = {};
  function get(id, out = {}) {
    const row = order[id];
    if (!row) return;
    out.x = coords[2 * row - 2];
    out.z = coords[2 * row - 1];
    out.yaw = data[3 * row - 3];
    out.bearing = data[3 * row - 2];
    out.speed = data[3 * row - 1];
    return out;
  }
  return { data, get, sample: id => get(id, cursor) };
}

// The director follows a live subject. Only sparks and volley selection look
// farther back than the interpolation pair, and neither needs 150k old poses.
export class BattleFeed extends LiveFeed {
  constructor(s) {
    // The initial deployment is already visible. Skip cloning one spawn
    // event per actor before the first playable frame.
    super({ ...s, events: [] });
    this.history.length = 3;
    Object.assign(this.get(this.latest), { powers: s.powers, abilities: s.abilities, skills: s.skills, duel: s.duel, duelDelay: s.duelDelay });
    this.effects = new Array(24);
    this.view = {
      get: tick => {
        const frame = this.get(tick) ?? this.effects[tick % this.effects.length];
        return frame?.t === tick ? frame : undefined;
      },
    };
  }
  takeRanks() {
    const buffer = this.retiredRanks;
    this.retiredRanks = undefined;
    return buffer;
  }
  receive(data, s, changes) {
    const expired = this.get(data.t - this.history.length);
    super.receive(data, s, changes);
    const { powers, abilities, skills, duel, duelDelay } = data;
    const frame = this.get(data.t);
    Object.assign(frame, { powers, abilities, skills, duel, duelDelay });
    frame.steering = motion(frame.live, data.steering.data);
    if (!expired) return;
    const { t, events, shots, shotIds, steering } = expired;
    this.effects[t % this.effects.length] = { t, events, shots, shotIds };
    this.retired = steering.data.buffer;
    this.retiredRanks = expired.live.coords.buffer;
  }
}
