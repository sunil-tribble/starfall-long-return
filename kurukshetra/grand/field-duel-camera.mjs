import { DT } from '../src/mission/state.mjs';
import { crossingPoint, decisiveArrow, duelPoint } from './field-duel-effects.mjs';
import { champions } from './champions.mjs';

const mix = (a, b, t) => a + (b - a) * t;
function ease(t) {
  const s = Math.max(0, Math.min(1, t));
  return s * s * (3 - 2 * s);
}

// Match the rank interpolation in formation-render. Steering targets lead the
// displayed archer by up to a full tick, enough to shake a long-lens shot.
function anchor(hero, tick, feed) {
  const frame = Math.floor(tick);
  const a = feed?.get(frame),
    b = feed?.get(frame + 1);
  if (!a?.live.has(hero.id) || !a.endpoints) return hero;
  const i = 12 * hero.id;
  const t = b?.live.has(hero.id) && b.endpoints ? tick - frame : 0;
  const pos = (index) => (t ? mix(a.endpoints[index], b.endpoints[index], t) : a.endpoints[index]);
  return { x: pos(i), z: pos(i + 1) };
}

export function duelCamera(s, tick, aspect, feed, field) {
  // The next worker snapshot can already contain a death. Direct from the
  // frame on screen or a cancelled arrow will cut away a tick before impact.
  const duel = feed?.get(Math.floor(tick))?.duel ?? s.duel;
  if (!duel || duel.reason === 'broken') return null;
  const { start, contact, end, winner, slots, ids, events, side } = duel;
  const t = (tick - start) * DT,
    after = (tick - end) * DT;
  if (end && after >= 4.6) return null;
  const pair = slots.map((slot, i) => anchor(s.heroes[i][slot], tick, feed));
  const cast = slots.map((slot, i) => champions[i][slot]);
  const [a, b] = pair;
  const span = Math.hypot(a.x - b.x, a.z - b.z);
  const axis = Math.atan2(a.x - b.x, a.z - b.z);
  const center = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 };
  const h = (cast[0].high + cast[1].high) / 2;
  const scale = Math.max(1, 1.45 / aspect);
  const archers = cast.every((unit) => unit.weapon === 'bow');
  // Stay on one side of the axis even when cutting from shooter to target.
  function shot(mark, i, angle, pitch, d, lift, fov = 37) {
    return {
      x: mark.x,
      z: mark.z,
      yaw: axis + angle,
      pitch,
      d: d * scale,
      lift,
      fov,
      focalActor: ids[i],
      focalTarget: ids[1 - i],
    };
  }
  function single(i, angle, d, level, pitch, lead = 0.1) {
    const height = cast[i].high;
    const mark = pair[i],
      other = pair[1 - i];
    const k = (lead * height) / Math.max(1, span);
    const target = { x: mix(mark.x, other.x, k), z: mix(mark.z, other.z, k) };
    return shot(target, i, i ? angle : Math.PI - angle, pitch, height * d, height * level, 35);
  }
  function close(i, angle, d, pitch = 0.005, face = 1) {
    const lens = single(i, angle, d, 0.862, pitch, 0.055);
    lens.face = face;
    lens.fov = 30;
    return lens;
  }
  function both(angle, pitch, d, level = 0.55) {
    return shot(center, side, angle, pitch, d, level * h, 44);
  }
  // Specify the vertical crop in actor heights. Keep the camera beyond the
  // bow hand and tighten the lens so the wrist never looms over the face.
  function portrait(i, angle, height, pitch, face, lead = 0.18) {
    const d = 1.18 + 0.4 * height;
    const frame = single(i, angle, d, 0.69, pitch, lead);
    frame.face = face;
    frame.fov = (360 / Math.PI) * Math.atan(height / (2 * d));
    return frame;
  }
  if (end && after >= 0) {
    if (winner == null) return both(1.5, 0.31 + 0.12 * after, span + 5 + after * 7);
    if (after < 1.24) {
      const fall = ease((after - 0.08) / 1.04);
      const frame = single(
        1 - winner,
        1.18 + 0.48 * fall,
        1.32 + 0.99 * fall,
        0.72 - 0.52 * fall,
        0.031 + 0.43 * fall,
        0.21 - 0.24 * fall,
      );
      frame.fov = 34 + 4 * fall;
      return frame;
    }
    const u = after - 1.24;
    // Cut back to the hosts before the victor brings the bow back across the lens.
    const portraitTime = winner ? 1.78 : 1.61;
    const pull = (u - portraitTime) / (4.6 - 1.24 - portraitTime);
    const frame =
      pull < 0
        ? close(
            winner,
            0.84 - (winner ? 0.36 : 0.17) * ease(u / portraitTime),
            1.14 - 0.825 * ease(u / 1.59),
            -0.124 + 0.13 * ease(u / 1.83),
            0.22 + 0.78 * ease(u / 1.69),
          )
        : both(1.18 + 0.41 * pull, 0.192 + 0.362 * pull, 34 * 4.8 ** pull, 1.04);
    frame.title = {
      army: 'Duel decided',
      name: cast[winner].name,
      caption: duel.outside ? cast[1 - winner].name + ' fell in battle' : 'Defeated ' + cast[1 - winner].name,
      side: winner,
      alpha: ease(u / 0.27) * ease((3.3 - u) / 0.5),
    };
    return frame;
  }
  if (!contact || tick < contact) {
    // Descend over the ranks and settle alongside the advancing archer.
    // Interpolate distance exponentially so the last two meters take
    // as much screen time as the first forty.
    const k = ease(t / 2.18);
    const frame = both(1.49 + 0.28 * Math.sin(0.64 * t), 0.09, Math.max(6, span * 1.13 + 2));
    if (start === 1 && archers && !slots[0] && !slots[1]) {
      const mark = pair[side],
        rival = pair[1 - side];
      const lead = mix(0.5, (0.22 * h) / Math.max(1, span), ease(t / 1.82));
      frame.x = mix(mark.x, rival.x, lead);
      frame.z = mix(mark.z, rival.z, lead);
      frame.pitch = 0.326 - 0.356 * k;
      frame.yaw = axis + (side ? 0.41 + 0.72 * k : Math.PI - 0.41 - 1.03 * k);
      frame.d = scale * h * 1.52 * 34 ** (1 - k);
      frame.lift = h * (0.69 + 1.19 * (1 - k));
      frame.fov = 46 - 15 * k;
    } else if (start === 1 && t < 1.45) {
      Object.assign(frame, both(0.99 + 0.39 * k, 0.47 - 0.32 * k, 152 - 109 * k, 1.75));
    }
    if (t < 2.15)
      frame.title = {
        army: 'Kurukshetra',
        name: cast[0].name + ' vs ' + cast[1].name,
        caption: start === 1 ? 'Grand Battle  /  150,000 warriors' : 'Challenge',
        alpha: ease(t / 0.21) * ease((2.15 - t) / 0.34),
      };
    return frame;
  }
  // Each beat begins on a real wind-up. No cuts assume a hit, or even a
  // release. A stun, parry or early death can interrupt the shot list.
  const e = events.findLast((e) => e.side === side && e.start <= tick && e.kind !== 'cancelled');
  if (!e) return both(1.36, 0.16, span + 4);
  const beat = e.sequence % 7,
    elapsed = (tick - e.start) * DT,
    flight = (tick - e.tick) / (e.impact - e.tick);
  const dir = side ? -1 : 1;
  const rival = 1 - side;
  const recoil =
    flight >= 1 ? Math.sin((tick - e.impact) * 2.4) * Math.exp(-(tick - e.impact) * 0.46) * 0.023 : 0;
  if (span < 4.5) {
    const k = ease(elapsed / 1.45);
    return both(
      1.54 + dir * (0.55 - k) * (beat % 2 ? 1 : -1),
      beat % 3 === 1 ? 0.6 - 0.26 * k : 0.033 + 0.06 * k + recoil,
      Math.max(3.3, span * 0.85 + 1.42 * h) - 0.53 * k,
      0.64,
    );
  }
  // Travel alongside the first arrow capable of ending the duel. The defense
  // and damage are still unresolved. Only the shot clock changes tempo.
  const last = decisiveArrow(events, tick);
  if (last && field?.actors[last.from].launchTick === last.tick) {
    const u = (tick - last.tick) / (last.impact - last.tick);
    const target = 1 - last.side;
    const cut = 0.84;
    let frame;
    if (u < cut) {
      const point = duelPoint(field.arrow, field, last, tick);
      const level = point.y - field.scene.userData.surfaceHeight(point.x, point.z);
      const arc = ease(u / cut);
      // Hold the arrow tip on the leading third as the lens swings from
      // profile toward the target. Don't mutate the ballistic trajectory.
      const angle = 1.72 - 1.26 * arc;
      const yaw = (last.side ? Math.PI : 0) + (last.side ? -angle : angle);
      const direction = Math.atan2(last.tx - last.x, last.tz - last.z);
      const mark = {
        x: point.x - 0.19 * Math.sin(direction),
        z: point.z - 0.19 * Math.cos(direction),
      };
      frame = shot(mark, last.side, yaw, 0.14 - 0.21 * Math.sin(Math.PI * arc), 1.64 + 0.51 * arc, level, 38);
    } else {
      frame = single(target, 1.18, 1.32, 0.72, 0.031, 0.21);
      frame.fov = 34;
    }
    frame.pace = 1 - 0.64 * ease(u / 0.19) * ease((1 - u) / 0.24);
    return frame;
  }
  if (archers) {
    // After the opening exchange, follow the Pandava draw clock so
    // the two shield reversals stay in frame whichever side initiated.
    const cue =
      side && e.sequence >= 2
        ? (events.findLast((v) => !v.side && v.kind !== 'cancelled' && v.start <= tick) ?? e)
        : e;
    const ready = duel.ready?.[cue.side] ?? cue.impact;
    const cycle = cue.sequence + Math.min(1, (tick - cue.start) / Math.max(1, ready - cue.start));
    const between = (from, to) => ease((cycle - from) / (to - from));
    if (!e.sequence && flight < 0.9) {
      // Clear the nearer pupil before the arrow meets the cheek. Let
      // the lens continue its original move into the release.
      const swing = ease(elapsed / .713);
      const k = ease(elapsed / 0.98);
      const follow = ease(elapsed / 1.48);
      // Drift away from the string as the hand brings it back across the chin.
      const recover = ease(flight / 0.9);
      return portrait(
        side,
        side ? 1.13 - 0.4 * k - 0.14 * follow : 1.44 - 0.8 * swing - 0.23 * follow + 0.38 * recover,
        0.843 - 0.49 * k - 0.09 * follow,
        -0.03 + (side ? -0.065 : 0.162) * k,
        0.8 * k,
        0.22 - 0.04 * k,
      );
    }
    // The countershot starts just before contact. Hold through the hit,
    // the answering draw and the shift of weight toward the second shot.
    if (cycle < 2) {
      const k = between(0.87, 2);
      return portrait(
        rival,
        side ? 0.46 + 0.19 * k : 0.71 - 0.09 * k,
        0.235 + 0.16 * k,
        (side ? 0.097 : -0.061 - 0.066 * Math.sin(Math.PI * k) + 0.106 * between(1.55, 1.92)) + recoil,
        0.87 - 0.48 * k,
      );
    }
    if (cycle < 3) {
      const k = between(2, 2.94);
      // Karna lifts his inside pauldron at recovery. Drift around it
      // while Arjuna's reverse needs space for the returning bow.
      const look = portrait(
        side,
        side ? 0.65 + 0.17 * k : 0.92 - 0.27 * between(2, 2.43) + 0.18 * between(2.64, 3),
        0.323 - 0.159 * k,
        side ? -0.098 : 0.05 - 0.04 * k + .126 * between(2.42, 2.6),
        0.74 + 0.26 * k,
      );
      // Give the archer a beat to regain his sight through the recoil.
      look.pace = 1 - .4 * Math.sin(Math.PI * k) ** 2;
      return look;
    }
    if (cycle < 4.4) {
      const k = between(3, 4.4);
      return single(side, 2.74 - 0.52 * k, 1.38 + 1.31 * k, 0.69, 0.043 + 0.098 * k, 0.64);
    }
    if (cycle < 6) {
      const k = between(4.4, 6);
      const frame = both(1.97 - 0.84 * k, 0.49 - 0.49 * k, span * (1.35 - 0.52 * k) + 1, 0.72);
      // Match the two real arrowheads for the crossing insert. The first
      // displayed frame of each release is what populates its launch socket.
      const reverse = events.find((v) => v.side !== side && v.tick === e.tick &&
        v.impact === e.impact && v.kind !== 'cancelled');
      if (reverse && flight > 0 && flight < 1) {
        frame.pace = 1 - .73 * ease(flight / .36) * ease((1 - flight) / .36);
        if (flight >= .22 && flight < .86 &&
            field?.actors[e.from].launchTick === e.tick &&
            field.actors[reverse.from].launchTick === reverse.tick) {
          const point = crossingPoint(field.arrow, field, e, reverse);
          const level = point.y - field.scene.userData.surfaceHeight(point.x, point.z);
          const path = ease((flight - .22) / .64);
          const shock = Math.sin(14 * Math.max(0, flight - .5)) * Math.exp(-8 * Math.abs(flight - .5));
          const insert = shot(point, side, 1.17 + .86 * path, -.12 + .19 * path - .075 * shock,
            3.41 + 1.3 * (2 * path - 1) ** 2, level + .06, 34);
          insert.pace = frame.pace;
          return insert;
        }
      }
      return frame;
    }
    // Give each shield its own angle. Keep both combatants on the
    // established axis as the reverse volley skims the ground.
    if (cycle < 7.4) {
      const k = between(6, 7.4);
      return single(1, 0.69 + 0.13 * k, 1.29 + 0.92 * k, 0.668, -0.083 + 0.231 * k, 0.21);
    }
    if (cycle < 8.61) {
      const k = between(7.4, 8.61);
      // Catch the drawing arm then see past the shoulder to the other bow.
      return single(0, 2.10 + .7 * k, 1.62 - .28 * k, .74, -.036 + .10 * k, .53);
    }
    if (cycle < 9.68) {
      const k = between(8.61, 9.68);
      return single(0, 0.88 - 0.21 * k, 2.25 - 0.28 * k, 0.655 + 0.04 * k, -0.088 + 0.166 * k, 0.24);
    }
    // Hold the wide angle until the high guard drops on the countershot.
    const reveal = side ? 10.75 : 11.37;
    if (cycle < reveal) {
      const k = between(9.68, reveal);
      return both(1.88 - .67 * k, .019 + .052 * k, span * (1.04 - .09 * k), .82);
    }
    // Let the draw hand settle in the foreground before following the
    // missile. The live event chooses the shooter even for a reversal.
    const charge =
      events.find((v) => v.decisive && v.kind !== 'cancelled' && v.start <= tick) ??
      events.find((v) => v.charged && v.kind !== 'cancelled' && v.start <= tick);
    const shooter = charge?.side ?? 1;
    // Both draw at once. Cut on the first release warning, not the
    // predicted winner. The target can still dodge or interrupt the cast.
    if (charge?.decisive && tick < charge.tick && tick >= charge.start) {
      const u = (tick - charge.start) / (charge.tick - charge.start);
      const target = 1 - shooter;
      if (u < .495) {
        const k = ease(u / .5);
        // Rise with the chin as the near shoulder recoils. Holding
        // the low attack angle here hides the eyes behind the cheek.
        const closeup = portrait(target, .51 + .059 * k, .144 - .089 * k,
          target ? .024 + .057 * k : .092, 1);
        closeup.pace = .68 + .32 * (1 - ease(u / .42));
        return closeup;
      }
      // Match the eyes across the reverse cut. Hold until the string
      // comes taut, then open the frame to reveal the release.
      const open = ease((u - .527) / .473);
      const shot = portrait(shooter, .51 + .238 * open, .055 + .457 * open,
        shooter ? -.09 : .091 + .064 * open, 1 - .6 * open, .245);
      shot.pace = .68 + .32 * ease((u - .52) / .48);
      return shot;
    }
    const k = between(reveal, 12.02);
    return portrait(shooter, shooter ? .63 + .12 * k : .51 + .23 * k,
      .20 + .21 * k, shooter ? -.073 - .043 * k : .093, .91 - .39 * k);
  }

  // Spears and ranged implements pivot across a different line of
  // action. A two-shot keeps both weapons visible on the approach.
  const k = ease(elapsed / 1.61);
  if (beat % 3 === 0) return both(1.22 + 0.36 * k, 0.061 + 0.17 * k, span * 1.12 + 2);
  const i = beat % 3 === 1 ? rival : side;
  return single(i, 1.51 - 0.62 * k, 1.88 - 0.58 * k, 0.64 + 0.08 * k, 0.05 + recoil, 0.24);
}
