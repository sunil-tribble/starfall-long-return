import { count } from './champions.mjs';
import { summons, technique } from './sound-techniques.mjs';
import { powerSpec, powerState } from './power-rules.mjs';
import { limit } from './sound-studio.mjs';

// Body of the cast, followed by the material moving under load. The
// sustained layer follows the committed tick, including a stopped channel.
const load = {
  ...summons,
  P13: ['tension', .33, 1.13, 'ember', .88, .18],
  K13: ['flare', .36, 1.26, 'drive', 1.83, .25],
  P14: ['maul', .31, .68, 'vortex', .54, .31],
  K14: ['plate', .36, .72, 'drive', .86, .24],
  P15: ['shards', .37, .71, 'ember', .67, .17],
  K15: ['volley', .31, .79, 'vortex', 1.34, .26],
  P17: ['conch', .33, .83, 'vortex', .81, .34],
  K17: ['blast', .32, .68, 'drive', .65, .46],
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

function pulse(p, fire, crossing) {
  const red = p.side ? 1 : -1;
  const alternation = p.count % 2 ? red : -red;
  const drift = .25 * alternation;
  switch (p.kind) {
    case 'P13':
      // The bow releases in the middle. The two wings fan out in flight.
      fire('shaft', .39, crossing, .85);
      for (const sign of [-1, 1]) {
        fire('shaftPass', .26, crossing, 1.12, .011)
          ?.bend(sign * .93, .76, .28);
        fire('volley', .36, sign * .43, 1 + sign * .12, .096 + sign * .044);
        fire('strike', .205, sign * .29, 1.07, .223 + sign * .041, 'steel');
      }
      if (!p.regular) fire('blast', .19, .02, 1.35, .234);
      break;
    case 'K13':
      fire('lance', .44, crossing, 1.03)?.bend(-crossing, .65, .143);
      fire('flare', .263, .21, .88, .011, 'shear');
      fire('shock', .46, 0, 1.14, .107);
      fire('shards', .39, -.18, 1.18, .127);
      break;
    case 'P14':
      fire('maul', .49, crossing, .83);
      fire('shock', .54, 0, .89, .025);
      fire('fracture', .46, -.31, 1.09, .034)?.bend(.57, .77, .74);
      fire('rubble', .52, .21, .91, .135);
      if (!p.regular) fire('blast', .34, -.28, .81, .347, 'breakup');
      break;
    case 'K14':
      fire('plate', .48, 0, .69);
      fire('maul', .31, -.25, 1.03, .061);
      fire('strike', .24, .28, .74, .118, 'steel');
      if (!p.regular) {
        fire('shock', .472, -.079, .91);
        fire('plate', .24, .43, .57, .294);
      }
      break;
    case 'P15':
      fire('plate', .296, 0, 1.03);
      fire('shards', .513, -.24, .818, .034);
      fire('flare', .297, .24, .72, .02, 'veil');
      if (!p.regular) fire('shock', .24, -.07, 1.06);
      break;
    case 'K15':
      // Four committed arrow showers. Keep the ricochets behind the first
      // strike and alternate the edge that catches each incoming wave.
      fire('volley', .513, drift, .83 + .047 * p.count);
      fire('shaftPass', .31, -.52 * alternation, 1.28)?.bend(.73 * alternation, .76, .29);
      fire('grit', .27, -drift, .74, .077);
      fire('strike', .238, -.4 * alternation, .92, .164, 'steel');
      fire('rubble', .367, drift, 1.274, .134);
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
      fire('shock', first ? .483 : .332, 0, .86);
      fire('flare', .347, drift, .714, .016, first ? 'open' : 'shear');
      fire('rush', .369, -drift, .477, .081)?.bend(.94 * alternation, .29, .72);
      fire('shards', first ? .48 : .25, -drift, .62, .076);
      break;
    }
    case 'K17':
      // Flash, pressure front, secondary detonations, then debris. Only
      // start the sequence on damage, never on the predicted time of impact.
      fire('lance', .44, -.08, .62);
      fire('shock', .63, 0, .78, .026);
      fire('blast', .58, .092, .71, .064, 'ordnance');
      fire('fracture', .43, -.24, .77, .109);
      fire('blast', .36, -.48, .89, .262);
      fire('rubble', .49, .27, .77, .286);
      fire('blast', .334, .58, .653, .519, 'breakup');
      fire('shock', .315, -.18, .61, .956);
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
  function draw(frame, tick, locate) {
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
      if (!present || tick > p.end + 8) continue;
      const target = locate(p.x, p.z);
      const source = locate(p.fromX ?? p.x, p.fromZ ?? p.z);
      const first = current.start !== p.start;
      const volume = regular ? .28 + .4 * Math.max(source.gain, target.gain)
        : .79 + .21 * Math.max(source.gain, target.gain);
      const impact = regular ? mix.skill : mix.divine;
      let x = source.pan * .81;
      const layer = (key, level, pan, pitch, delay, take) =>
        impact(key, level * volume, x + pan, pitch, delay, take);
      if (first) {
        current.start = p.start;
        current.count = 0;
        current.warning = 0;
        if (tick - p.start <= 10) {
          // The two sides alternate volleys every few seconds. Announce
          // allied reinforcements, leaving space for the enemy weapons.
          if (!regular && visual && side === player) speak(p.kind);
          // Only the army under fire is ordered to clear the blast zone.
          if (!regular && !visual && (p.kind !== 'K17' || !player))
            speak(p.kind === 'P17' ? 'vishva' : p.kind === 'K17' ? 'warning' : p.kind);
          if (visual || !regular || p.kind === 'K13' || p.kind === 'K15') ignite(p, layer);
        }
      }
      x = target.pan * .73;
      const due = p.pulses[0];
      if (!p.count && due > tick && due - p.start > 1) {
        const [, , , name, rate, level] = load[p.kind];
        const charge = limit((tick - p.start) / Math.max(1, due - p.start));
        const turn = Math.sin(6.28 * charge) * .34;
        const pitch = rate * (p.kind === 'K17' ? .64 + 3.4 * charge ** 2 : .57 + 1.04 * charge);
        current.tone ??= mix.loop(name, mix.powers);
        current.tone.ride(level * (.31 + .93 * charge ** 2) * volume,
          source.pan * (1 - charge) + x * charge + turn, pitch, .046);
        if (p.kind === 'K17') {
          const left = Math.ceil((due - tick) / 20);
          if (left !== current.warning) {
            current.warning = left;
            layer('maul', .227, -.126, 1.11 - left * .083);
            layer('shaftPass', .226, .126, .82 + .04 * left, .076);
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
