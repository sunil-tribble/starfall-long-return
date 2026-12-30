import { DT } from '../src/mission/state.mjs';
import { champions, count } from './champions.mjs';
import { departure } from './field-heroes.mjs';
import { summons, technique } from './sound-techniques.mjs';
import { powerSpec, powerState } from './power-rules.mjs';
import { limit } from './sound-studio.mjs';

// Body of the cast, followed by the material moving under load. The
// sustained layer follows the committed tick, including a stopped channel.
const load = {
  ...summons,
  P13: ['tension', .33, 1.13, 'frost', .88, .255],
  K13: ['flare', .36, 1.26, 'furnace', 1.18, .263],
  P14: ['maul', .31, .68, 'vortex', .54, .31],
  K14: ['plate', .36, .72, 'drive', .86, .24],
  P15: ['shards', .37, .71, 'ember', .67, .17],
  K15: ['volley', .31, .79, 'vortex', 1.34, .26],
  P17: ['conch', .33, .83, 'vortex', .81, .34],
  K17: ['blast', .32, .68, 'furnace', .65, .388],
};

function ignite(cast, fire) {
  const [attack, volume, rate] = load[cast.kind];
  fire(attack, volume, 0, rate);
  switch (cast.kind) {
    case 'P13': fire('shaft', .17, -.31, .74, .068); break;
    case 'K13': fire('glass', .166, .24, .64, .14); break;
    case 'P14': fire('fracture', .27, -.16, .62, .081); break;
    case 'K14': fire('strike', .211, .21, .62, .192, 'steel'); break;
    case 'P15': fire('plate', .227, .16, .86, .024); break;
    case 'K15': fire('tension', .372, -.28, .83, .031); break;
    case 'P17': fire('flare', .28, -.21, .52, .15, 'open'); break;
    case 'K17': fire('lance', .24, -.19, .51, .04, 'horizon'); break;
  }
}

// The hand leaves the guard before the damage pulse, sometimes by
// several seconds. Keep departure separate from the hit, also for each
// of Bhishma's four independently fired volleys.
function launch(p, fire, direction, flight) {
  const { weapon } = champions[p.side][p.slot];
  const pitch = (p.side ? .87 : 1.07) + .065 * Math.cos(p.start + p.count * 2);
  const across = (key, gain, rate, delay = 0) =>
    fire(key, gain, 0, pitch * rate, delay)?.bend(direction, .73 * pitch * rate, Math.min(flight, .54));
  if (weapon === 'bow') {
    const bow = p.kind === 'P13' ? 'gandiva' : p.kind === 'K13' ? 'vijaya' : 'bow';
    fire(bow, .414, 0, pitch);
  }
  switch (p.kind) {
    case 'P13':
      fire('split', .348, -.16, 1.12, .021);
      for (const sign of [-1, 1]) {
        fire('rush', .36, sign * .08, .84 + sign * .16, .02)
          ?.bend(.91 * sign, .52, .32);
        fire('volley', .296, .18 * sign, 1.04 + sign * .15, .087)
          ?.bend(.91 * sign, .82, .36);
      }
      break;
    case 'K13':
      across('lance', .414, 1.23);
      across('flame', .35, 1.27, .061);
      break;
    case 'P14':
      fire('maul', .448, 0, .81);
      across('fracture', .398, 1.02, .044);
      break;
    case 'P15': case 'P17':
      fire('halo', .343, 0, p.kind === 'P17' ? .53 : .91);
      for (const sign of [-1, 1])
        fire('rush', .243, 0, .63 + .081 * sign)?.bend(sign, .43, .38);
      break;
    case 'K15':
      across('volley', .279, 1.12 + .08 * p.count);
      fire('rush', .224, .31, .92 + .073 * p.count, .07)?.bend(-.36, .63, .37);
      break;
    case 'K17':
      fire('thunder', .352, -.24, .68);
      across('flare', .336, .82);
      fire('embers', .331, .32, .81, .072);
      break;
    case 'K22':
      if (p.regular) across('cut', .266, 1.11);
      else {
        across('cut', .367, .91);
        across('fracture', .312, 1.36, .05);
      }
      break;
    default:
      if (weapon === 'mace') across('rush', .34, .73);
      else if (weapon === 'bow' || weapon === 'spear') across('feathers', .127, 1.47);
      else across(weapon === 'sword' ? 'cut' : 'flare', .252, 1.08);
  }
}

function pulse(p, fire, crossing) {
  const red = p.side ? 1 : -1;
  const alternation = p.count % 2 ? red : -red;
  const drift = .25 * alternation;
  switch (p.kind) {
    case 'P13':
      fire(p.regular ? 'shaft' : 'cuirass', .39, crossing, .85);
      for (const sign of [-1, 1]) {
        fire(p.regular ? 'volley' : 'arrowheads', .46, sign * .26, 1 + sign * .15, .052 + sign * .026)
          ?.bend(sign * .95, .74, .32);
        fire('strike', .223, sign * .49, 1.07, .216 + sign * .058, 'steel');
        if (!p.regular) fire('frostChips', .486, sign * .79, .91 + sign * .07, .394 + sign * .036);
      }
      if (!p.regular) fire('thunder', .389, .02, 1.29, .05);
      break;
    case 'K13':
      fire('pierce', .496, crossing, .61);
      fire('flare', .263, .21, .88, .011, 'shear');
      fire('concussion', .492, 0, 1.14, .043);
      fire('embers', .44, -.18, 1.18, .127);
      if (!p.regular) {
        fire('thunder', .386, .29, .91, .139);
        fire('flame', .356, -.37, .667, .21)?.bend(.61, .85, .56);
      }
      break;
    case 'P14':
      fire('maul', .49, crossing, .83);
      fire('concussion', .56, 0, .89, .012);
      fire('fracture', .46, -.31, 1.09, .034)?.bend(.57, .77, .74);
      fire('rubble', .52, .21, .91, .135);
      if (!p.regular) {
        fire('thunder', .414, .21, .79, .082);
        fire('blast', .34, -.28, .81, .347, 'breakup');
      }
      break;
    case 'K14':
      fire('plate', .48, 0, .69);
      fire('maul', .31, -.25, 1.03, .061);
      fire('strike', .24, .28, .74, .118, 'steel');
      if (!p.regular) {
        fire('concussion', .514, -.079, .91);
        fire('cuirass', .347, .14, .73, .037);
        for (const sign of [-1, 1])
          fire('rebound', .316, 0, .86 + .13 * sign, .042)?.bend(.91 * sign, .52, .373);
        fire('plate', .194, .43, .57, .294);
      }
      break;
    case 'P15':
      fire('plate', .296, 0, 1.03);
      fire('shards', .513, -.24, .818, .034);
      fire('flare', .297, .24, .72, .02, 'veil');
      if (!p.regular) {
        fire('shock', .24, -.07, 1.06);
        fire('halo', .31, .03, .68, .077);
      }
      break;
    case 'K15':
      // Four committed arrow showers. Keep the ricochets behind the first
      // strike and alternate the edge that catches each incoming wave.
      fire('arrowheads', .423 + .05 * p.count, drift, .83 + .067 * p.count)
        ?.bend(-.76 * alternation, 1.28, .341);
      fire(p.count < 3 ? 'grit' : 'cuirass', .32, -drift, .77 + p.count * .059, .059);
      fire('strike', .22, -.4 * alternation, 1.08 - .071 * p.count, .164, 'steel');
      if (p.count === 4) fire('concussion', .371, drift, .87, .081);
      else fire('rubble', .267, drift, 1.274, .134);
      fire('splinters', .361, -.19 * alternation, 1.33 - .138 * p.count, .073);
      break;
    case 'P16':
      fire('rush', .45, crossing, .84)?.bend(-crossing, .52, .26);
      fire('flare', .29, 0, 1.26, .086, 'drift');
      fire('glass', .153, .12, .67, .235);
      break;
    case 'K16':
      fire('suction', .32, -.12, 1.32);
      fire('flare', .239, .14, .71, .063, 'rend');
      fire('maul', .22, -.09, .62, .656);
      break;
    case 'P17': {
      const first = p.count === 1;
      fire('shock', first ? .483 : .292, 0, .79 + .039 * p.count);
      if (first) fire('flare', .347, drift, .714, .016, 'open');
      else fire('rebound', .244, drift, .53 + .084 * p.count, .032);
      fire('rush', first ? .369 : .291, -drift, .477, .081)?.bend(.94 * alternation, .29, .72);
      fire('shards', first ? .48 : .25, -drift, .62, .076);
      if (first) fire('thunder', .352, .08, .71, .072);
      fire('halo', first ? .386 : .19, drift, .623 + .041 * alternation, .263);
      break;
    }
    case 'K17':
      // Flash, pressure front, secondary detonations, then debris. Only
      // start the sequence on damage, never on the predicted time of impact.
      fire('lance', .42, -.08, .85);
      fire('concussion', .77, 0, .917, .012);
      fire('blast', .53, .092, .71, .068, 'ordnance');
      fire('fracture', .387, -.24, .77, .128)?.bend(.78, .52, .55);
      fire('blast', .344, -.48, .89, .293)?.bend(-.87, .67, .42);
      fire('rubble', .49, .27, .77, .286);
      fire('blast', .334, .58, .653, .519, 'breakup');
      fire('shock', .36, -.18, .73, .921);
      fire('thunder', .463, .04, .98, .081);
      fire('embers', .426, -.51, .71, .282);
      fire('thunder', .382, -.32, .74, .734);
      break;
  }
}

// Worker snapshots contain fresh objects every tick, so identify a cast by
// its slot and start tick. A regular ability can recharge many times.
export function manifestations(mix, player, speak) {
  const tracks = Array.from({ length: count * 4 }, (_, index) => {
    const side = Math.floor(index / count) % 2, slot = index % count, regular = index >= 2 * count;
    return { side, slot, regular, visual: powerSpec(side, slot, regular).visual, start: -1, count: 0 };
  });
  let strongest = 0;
  function draw(frame, tick, locate, field) {
    const now = mix.ctx.currentTime;
    let weight = 0;
    for (const current of tracks) {
      const { side, slot, regular, visual } = current;
      const p = powerState(frame, side, slot, regular);
      const present = p && !p.cancelled && tick >= p.start;
      if (current.tone && (!present || p.start !== current.start || p.count || tick >= p.end)) {
        current.tone.fade();
        current.tone = null;
      }
      if (!present) continue;
      const featured = !regular && field?.filming && field.focalActor === p.caster;
      // A close-up may return to the surviving caster several seconds
      // after the hit. Listen to the camera, so a cut away stays quiet.
      if (featured && field.face > .45 && Number.isFinite(field.heroYaw) &&
          current.start === p.start && !current.returned && tick > p.end + 8 && tick <= p.end + 60) {
        current.returned = true;
        const { high, weapon } = champions[side][slot];
        const effort = weapon === 'mace' || weapon === 'sword';
        const pitch = 1.73 / high + .13 * Math.sin(p.start);
        mix.touch(weapon === 'bow' ? 'grip' : 'silk', .17, -.06, pitch);
        mix.touch('exhale', effort ? .171 : .117, .04, pitch, effort ? .021 : .153);
        mix.touch(effort ? 'mail' : 'silk', .159, -.17, pitch * .84, .17);
      }
      if (tick > p.end + 12) continue;
      const target = locate(p.x, p.z);
      const source = locate(p.fromX ?? p.x, p.fromZ ?? p.z);
      const first = current.start !== p.start;
      const volume = regular ? .21 + .46 * Math.max(source.gain, target.gain)
        : .79 + .21 * Math.max(source.gain, target.gain);
      const impact = regular ? mix.skill : mix.divine;
      let x = source.pan * .81;
      const layer = (key, level, pan, pitch, delay, take) =>
        impact(key, level * volume, x + pan, pitch, delay, take);
      if (first) {
        current.start = p.start;
        current.count = 0;
        current.bounce = 0;
        current.launched = -1;
        current.returned = false;
        current.flight = (p.pulses[0] - p.start) * DT - departure(p);
        current.warning = 0;
        if (tick - p.start <= 10) {
          // The two sides alternate volleys every few seconds. Announce
          // allied reinforcements, leaving space for the enemy weapons.
          if (!regular && visual && side === player) speak(p.kind);
          // Only the army under fire is ordered to clear the blast zone.
          if (!regular && !visual && (p.kind !== 'K17' || !player))
            speak(p.kind === 'P17' ? 'vishva' : p.kind === 'K17' ? 'warning' : p.kind);
          if (visual || !regular || p.kind === 'K13' || p.kind === 'K15') ignite(p, layer);
          if (!regular && source.gain > .16) {
            const pitch = side ? .86 : 1.09;
            mix.touch('silk', .253 * source.gain, x, pitch);
            mix.touch('inhale', .277 * source.gain, x, pitch, .074);
            mix.touch('grip', .205 * source.gain, x, .93 * pitch, .21);
          }
        }
      }
      const next = p.pulses[p.count];
      if (next && tick < next && current.launched !== p.count && (!p.count || p.kind !== 'P17') &&
          (next - tick) * DT <= current.flight) {
        current.launched = p.count;
        if (current.flight - (next - tick) * DT < .24) {
          const direction = target.pan || (side ? -.61 : .61);
          launch(p, layer, direction, current.flight);
          if (!regular && !p.count && source.gain > .32)
            mix.touch('effort', .27 * source.gain, x, side ? .84 : 1.02);
        }
      }
      x = target.pan * .73;
      // Shakuni's die keeps rolling through a camera speed ramp. Its
      // second contact belongs to the same clock as the visible bounce.
      if (visual === 'dice' && p.count && current.bounce !== p.count) {
        const contact = p.pulses[p.count - 1] + .37 / DT;
        if (tick >= contact && tick < contact + 4) {
          current.bounce = p.count;
          const side = p.count % 2 ? 1 : -1;
          layer('knuckle', .48, .57 * side, .81);
          layer('bone', .271, .27 * side, .73, .102);
        }
      }
      const due = p.pulses[0];
      if (!p.count && due > tick && due - p.start > 1) {
        const [, , , name, rate, level] = load[p.kind];
        const charge = limit((tick - p.start) / Math.max(1, due - p.start));
        const turn = Math.sin(6.28 * charge) * .34;
        const pitch = rate * (p.kind === 'K17' ? .64 + 3.4 * charge ** 2 : .57 + 1.04 * charge);
        current.tone ??= mix.loop(name, regular ? mix.skirmish : mix.powers);
        const vacuum = p.kind === 'K17' ? limit((due - tick - 1.5) * .47) : .51 + .49 * limit((due - tick) / 4);
        const flight = current.flight > 0 ? limit(1 - (due - tick) * DT / current.flight) : 0;
        const track = (p.kind === 'P13' || p.kind === 'K13') && flight > 0;
        const point = track && locate(p.fromX + (p.x - p.fromX) * flight, p.fromZ + (p.z - p.fromZ) * flight);
        const pass = track && featured && field.distance < 20 ? point.gain * Math.sin(flight * Math.PI) : 0;
        const pan = point ? point.pan : source.pan * (1 - charge) + x * charge + turn;
        current.tone.ride(level * (.22 + .89 * charge ** 2 + .83 * pass) * volume * vacuum,
          pan, pitch * (1 - .38 * pass), .041);
        if (p.kind === 'K17') {
          const left = Math.ceil((due - tick) / 20);
          if (left !== current.warning) {
            current.warning = left;
            layer('maul', .19, -.126, 1.11 - left * .083);
            layer('rush', .221, .126, .61 + .034 * left, .076);
          }
        }
        if (!regular) weight = Math.max(weight, .49 + .39 * charge);
      }
      if (p.count > current.count) {
        current.count = p.count;
        if (tick - p.pulses[p.count - 1] > 8) continue;
        const crossing = limit(source.pan - x, -.72, .72) || (side ? .42 : -.42);
        if (visual) technique(visual, p.count, layer, crossing);
        else pulse(p, layer, crossing);
        if (!regular) strongest = now + (p.kind === 'K17' ? 1.91 : .68);
      }
    }
    return now < strongest ? 1 : weight;
  }
  return draw;
}
