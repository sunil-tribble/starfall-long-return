import { LiveFeed } from '../src/mission/live-feed.mjs';

// The director follows a live subject. Only sparks and volley selection look
// farther back than the interpolation pair, and neither needs 150k old poses.
export class BattleFeed extends LiveFeed {
  constructor(s) {
    super(s);
    this.history.length = 3;
    this.get(this.latest).events = [];
    Object.assign(this.get(this.latest), { powers: s.powers, abilities: s.abilities, skills: s.skills, duel: s.duel, duelDelay: s.duelDelay });
    this.effects = new Array(24);
    this.view = {
      get: tick => {
        const frame = this.get(tick) ?? this.effects[tick % this.effects.length];
        return frame?.t === tick ? frame : undefined;
      },
    };
  }
  receive(data, s, changes) {
    const expired = this.get(data.t - this.history.length);
    super.receive(data, s, changes);
    const { powers, abilities, skills, duel, duelDelay } = data;
    Object.assign(this.get(data.t), { powers, abilities, skills, duel, duelDelay });
    // Main-thread poses arrive complete. Keeping the replay chain here would
    // retain a second copy of the worker's steering history after each cut.
    this.get(data.t).steering.previous = undefined;
    if (!expired) return;
    const { t, events, shots, shotIds, steering } = expired;
    this.effects[t % this.effects.length] = { t, events, shots, shotIds };
    this.retired = steering.data.buffer;
  }
}
