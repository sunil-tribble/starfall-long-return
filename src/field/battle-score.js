// Two bars of sixteenths per pattern. The transport belongs to the audio
// clock. Replay speed changes the action but never the players' tempo.
const rowTime = 60 / 88 / 4;
const bars = [
  null, // Each act opens on its own harmony.
  [-4, 3, 12, 19], // Bbmaj7
  [3, 10, 19, 24], // F6
  [-2, 5, 14, 24], // C(add9)
  [5, 12, 20, 26], // Gm6
  [0, 7, 12, 22], // D open
  [-4, 3, 10, 24], // Bb(add9)
  [-5, 2, 12, 19], // Asus4
  null,
  [5, 12, 21, 26],
  [-2, 5, 12, 19],
  [3, 10, 17, 22],
  [5, 12, 20, 27],
  [0, 7, 15, 22],
  [-2, 5, 14, 19],
  [-5, 2, 11, 19], // A, leading back to D
];
// Each act answers the opening film in its own register. Rest between
// phrases and vary the orchestration on each circuit of the progression.
// Entries are [row, semitones above D2, touch].
const calls = [
  [
    [2, 27, 1],
    [8, 31, 0.76],
    [14, 24, 0.94],
    [25, 26, 0.46],
  ],
  [
    [2, 29, 0.8],
    [5, 33, 0.62],
    [10, 36, 0.88],
    [18, 34, 0.72],
    [24, 31, 0.52],
  ],
  [
    [3, 24, 1],
    [10, 23, 0.88],
    [16, 19, 0.8],
    [23, 26, 0.72],
  ],
  [
    [1, 24, 0.75],
    [7, 26, 0.68],
    [10, 28, 0.8],
    [16, 31, 1],
    [26, 36, 0.5],
  ],
];
const turn = [
  [0, 7, 12, 26],
  [5, 12, 21, 26],
  [-5, 2, 11, 19],
  [0, 7, 16, 26],
];
const bass = [0.084, 0.052, 0.04, 0.026];
const seats = [0.09, -0.47, 0.64, -0.68];
const rate = (pitch) => 2 ** ((pitch - 24) / 12);

function progress(s) {
  const o = s.objective;
  let sites = 0;
  for (const site of o?.sites ?? []) if (site.done) sites++;
  return { wave: s.wave, tier: s.tier, stage: o?.stage, gate: o?.checkpoint, sites };
}

// Track transitions, never a list of old cues. Entering from a checkpoint,
// restoring audio or moving the replay head must not announce earlier wins.
function direction({ play, bow, score }) {
  let prior,
    home,
    surge = 0,
    award = 0,
    danger = false;
  return (now, s, reset) => {
    if (!s) return 0;
    // Grand Battle has no Citadel. A missing one would rescan every rank
    // for a hull warning each time the score advances.
    if (!home || reset)
      home = s.mode === 'legions' ? undefined : s.units.find((u) => u.core && u.side === (s.player ?? 0));
    const critical = home && home.hp < home.max * 0.35;
    const escalated = critical && !danger && s.time - s.lastAlarm < 16;
    const hit = Math.max(s.lastAlarm, s.objective?.lastAlarm ?? -Infinity);
    const underFire = s.time - hit < 10;
    const warning = s.waveWarned ? Math.max(0, 1 - (s.nextWave - s.time) / 20) : 0;
    const current = progress(s);
    if (reset) {
      prior = undefined;
      surge = award = 0;
    }
    if (prior) {
      const launched = current.wave > prior.wave;
      if (launched || escalated) {
        // The downbeat lands just after a short intake of air. A second,
        // lower strike marks a hull breach even when the camera is away.
        play(score, 'inhale', now, 0.2, -0.27);
        play(score, 'drum', now + 0.62, 0.24, 0, 0.84);
        if (escalated) play(score, 'drum', now + 0.89, 0.23, 0, 0.71);
        surge = now + 7;
      } else if (
        now >= award &&
        !underFire &&
        !s.objective?.call &&
        (current.stage > prior.stage ||
          current.sites > prior.sites ||
          current.gate > prior.gate ||
          current.tier > prior.tier)
      ) {
        for (const [i, note] of [19, 24, 31].entries())
          play(score, 'felt', now + 0.16 * i, 0.11 - i * 0.018, i * 0.26 - 0.26, rate(note));
        bow(score, now, 12, 0.075, 0.31, 2.9, 0.12);
        award = now + 4;
      }
    }
    prior = current;
    danger = critical;
    const deadline = Math.max(0, 1 - (s.duration - s.time) / 45);
    return Math.max(
      underFire ? (critical ? 1 : 0.67) : 0,
      warning * 0.57,
      Math.max(0, surge - now) * 0.1,
      deadline * 0.56,
    );
  };
}

export function battleScore(mix) {
  const { play, bow, score, pulse } = mix;
  const direct = direction(mix);
  let origin,
    cursor = 0;
  return (now, tension, { mission, speaking }, reset) => {
    const act = Math.floor(((mission?.mission ?? 1) - 1) / 6);
    const puzzle = !!mission?.objective?.call;
    const energy = Math.max(tension, direct(now, mission, reset));
    const space = puzzle ? 0.42 : speaking ? 0.49 : 1;
    score.gain.setTargetAtTime(space * (1 - 0.31 * energy), now, speaking ? 0.034 : 0.42);
    pulse.gain.setTargetAtTime(energy * space, now, speaking ? 0.034 : 0.23);

    // Recompute every row from its integer index. Never bunch missed hits
    // at the current sample or restart a pad over its own release.
    origin ??= now;
    cursor = Math.max(cursor, Math.ceil((now - origin - 0.045) / rowTime));
    for (; origin + cursor * rowTime < now + 0.24; cursor++) {
      const time = Math.max(now, origin + cursor * rowTime);
      const step = cursor % 32;
      const pattern = Math.floor(cursor / 32);
      const cycle = Math.floor(pattern / bars.length);
      const harmony = bars[pattern % bars.length];
      const chord = harmony ?? turn[act];
      const [root, fifth, middle, top] = chord;
      if (!step) {
        chord.forEach((note, i) => {
          const pan = seats[i];
          bow(score, time, note, bass[i], 0.61 + i * 0.23, 7.15, pan);
          bow(score, time, note + 0.049, bass[i] * 0.65, 0.88 + i * 0.26, 7.74, -pan);
        });
      }
      if (!puzzle && !speaking && energy < 0.63) {
        const left = (pattern + cycle) % 2 ? -0.38 : 0.38;
        if (!harmony) {
          for (const [row, note, velocity] of calls[act]) {
            if (row !== step) continue;
            if ((cycle + pattern / 8 + (mission ? 0 : 1)) % 2)
              bow(score, time, note - 12, velocity * 0.058, 0.14, 2.86, left);
            else play(score, 'felt', time, velocity * 0.107, left, rate(note));
            if (act === 2) play(score, 'glass', time + rowTime * 1.5, 0.04, -left, rate(note + 12));
          }
        } else if ((pattern + cycle) % 4 !== 3) {
          if (step === 6 || step === 12 || (step === 22 && pattern % 2)) {
            const note = step === 6 ? middle + 12 : step === 12 ? top : fifth + 24;
            play(
              score,
              (pattern + cycle) % 3 ? 'felt' : 'glass',
              time,
              step === 6 ? 0.084 : 0.058,
              step === 12 ? left : -left,
              rate(note),
            );
          }
          if (step === 18 && !(pattern % 2)) bow(score, time, top, 0.034, 0.31, 3.7, left);
        }
      }
      if (energy < 0.09) continue;
      // Displace the last drum in alternate patterns, leaving a gap
      // for the weapons. Short string strokes only enter on contact.
      const accent = step === 0 || step === 10 || step === 16 || step === (pattern % 2 ? 26 : 28);
      if (accent) {
        play(pulse, 'drum', time, step ? 0.16 : 0.22, 0, step ? 1.03 : 0.89);
        bow(pulse, time, root, 0.167, 0.024, 0.91, 0.08);
      } else if (step % 8 === 6 || (energy > 0.49 && [3, 12, 19, 25].includes(step))) {
        bow(pulse, time, step % 8 === 6 ? fifth : middle, 0.108, 0.02, 0.76, Math.sin(step) * 0.48);
      }
      if (energy > 0.55 && (step === 3 || step === 15 || step === 21))
        bow(
          pulse,
          time,
          step === 3 ? middle : step === 15 ? top : fifth + 12,
          0.068,
          0.18,
          2.64,
          step === 3 ? -0.52 : 0.49,
        );
    }
  };
}

// The gameplay bus is leaving. Give the debrief one short, dry answer
// outside the fading battle. A closing film owns its own musical entry.
export function cadence({ play, bow, ui }, now, won) {
  play(ui, 'drum', now, 0.17, 0, won ? 0.93 : 0.73);
  for (const [i, note] of (won ? [0, 7, 16] : [0, 7, 15]).entries())
    bow(ui, now + i * 0.05, note, 0.12 - i * 0.023, 0.24 + i * 0.11, 2.32, seats[i]);
  for (const [i, note] of (won ? [28, 31, 36] : [27, 26, 24]).entries())
    play(ui, 'felt', now + 0.16 + 0.28 * i, 0.12 - i * 0.014, 0.22 * (i - 1), rate(note));
}

// Short motifs share the score's key. Keep the command channel readable
// even when the affected relay or Citadel is beyond the listening radius.
const signals = {
  capture: [24, 31, 36],
  loss: [31, 24, 20],
  cut: [28, 27, 16],
  alarm: [26, 26, 21, 26],
};
export function commandSignal({ play, ui }, now, event) {
  const urgent = event === 'alarm' || event === 'cut';
  if (urgent) play(ui, 'drum', now, 0.19, 0, 0.85);
  for (const [i, note] of signals[event].entries()) {
    const time = now + (event === 'alarm' ? 0.18 : 0.131) * i;
    play(ui, urgent ? 'key' : 'glass', time, urgent ? 0.18 : 0.14, 0, rate(note));
    play(ui, 'felt', time, 0.115, 0, rate(note - 12));
  }
}
