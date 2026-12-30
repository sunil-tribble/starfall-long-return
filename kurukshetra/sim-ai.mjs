import { SIZE, dist, find } from './src/mission/state.mjs';
import { catalog, rules } from './data.mjs';
import { aiSkills, visible } from './skills.mjs';
import { autoMine, codeFor, economyOrder, emit, placement, supply } from './sim-economy.mjs';

// Both sides pay the same prices, mine the same seams and see the same fog.
// Difficulty sets recruitment priorities, how often the general acts, and
// how long to muster before a march.
const plans = {
  easy:   { workers: 8,  tier2: 145, tier3: 355, start: 165, interval: 125, large: 62, period: 40, first: 4 },
  normal: { workers: 11, tier2: 95,  tier3: 260, start: 110, interval: 90,  large: 36, period: 20, first: 6 },
  hard:   { workers: 14, tier2: 78,  tier3: 215, start: 88,  interval: 68,  large: 21, period: 10, first: 8 },
};
const plots = [[10, 48], [16, 54], [13, 59], [5, 46], [19, 59], [12, 44], [20, 53],
  [9, 44], [20, 56], [6, 42], [2, 53], [3, 57], [16, 62], [9, 62], [2, 61], [15, 44]];

function develop(s, side, plan, units, base) {
  const a = s.armies[side];
  const workers = units.filter((u) => u.worker);
  const sites = units.filter((u) => u.structure);
  const jobs = sites.flatMap((u) => u.queue);
  const free = (code) => sites.find((u) => u.code === code && !u.building && !u.queue.length);
  const has = (code) => units.some((u) => u.code === code) || jobs.some((j) => j.code === code);
  const train = (producer, code) => economyOrder(s, [producer], { type: 'train', code }, side);
  const build = (code) => {
    for (const [i, j] of plots) {
      const x = side === s.player ? i : SIZE - i, z = side === s.player ? j : SIZE - j;
      if (!placement(s, code, x, z, side))
        return !economyOrder(s, workers, { type: 'build', x, z, code }, side);
    }
    return false;
  };
  for (const u of workers) if (!u.order) autoMine(s, u);
  for (const site of sites) if (site.building && !site.building.builder)
    economyOrder(s, workers, { type: 'build', target: site.id }, side);

  if (!workers.length) {
    if (!base.queue.length) train(base, codeFor(side, 1));
    return;
  }
  if (!has('Forge')) { build('Forge'); return; }
  const { used, cap } = supply(s, side);
  if (used + 6 > cap && cap < rules.economy.supply.hard_cap &&
      !sites.some((u) => u.code === 'Relay' && u.building)) {
    if (a.ore < rules.economy.buildings.Relay.cost_ore || build('Relay')) return;
  }
  // Reserve the Citadel for research before committing to the next worker.
  if (workers.length >= 8 && (a.tier === 1 && s.time >= plan.tier2 || a.tier === 2 && s.time >= plan.tier3) &&
      !base.queue.length) {
    economyOrder(s, [base], { type: 'research' }, side);
    return;
  }
  const quota = s.time < plan.start ? Math.min(plan.workers, 8) : plan.workers;
  if (workers.length < quota && !base.queue.length) train(base, codeFor(side, 1));
  if (s.time >= 32 && !has('Stable')) { build('Stable'); return; }
  if (a.tier >= 2) {
    if (!has('Sanctum')) { build('Sanctum'); return; }
    const shrine = free('Sanctum');
    if (shrine) {
      const heroes = [a.hero ?? codeFor(side, 13)];
      if (a.tier === 3) heroes.push(codeFor(side, 16));
      const ready = heroes.find((code) => !has(code) && (a.returns[code] ?? 0) <= s.time);
      if (ready && cap - used >= catalog[ready].base.supply) {
        train(shrine, ready);
        return;
      }
    }
    if (!has('Foundry')) { build('Foundry'); return; }
    if (!has('Dock')) { build('Dock'); return; }
    if (a.charge && has(codeFor(side, 16)) && a.ore < rules.heroes.ultimates.cost_ore + 100) return;
  }
  // Cycle by recruitment, so casualties cannot leave the general training
  // the same kind forever. An air raid moves anti-air ahead of artillery.
  const airRaid = s.units.some((u) => u.side !== side && u.air && visible(s, u, side));
  const lineups = {
    Forge: a.tier >= 2 ? [3, 2, 5, 3, 8] : [3, 2, 3, 2],
    Stable: a.tier >= 3 ? [9, 4] : [4],
    Foundry: airRaid || a.tier < 3 ? [6] : [10, 6, 10],
    Dock: a.tier >= 3 ? [12, 7, 11] : [7],
  };
  // Save for the building that has waited longest.
  const ready = sites.filter((u) => lineups[u.code] && !u.building && !u.queue.length)
    .sort((u, v) => (u.trainedAt ?? 0) - (v.trainedAt ?? 0));
  for (const site of ready) {
    const choices = lineups[site.code];
    const next = site.trained ?? 0;
    const code = codeFor(side, choices[next % choices.length]);
    if (catalog[code].base.cost > a.ore) break;
    if (!train(site, code)) {
      site.trained = next + 1;
      site.trainedAt = s.time;
    }
  }
}

function command(s, side, plan, units, base, issue) {
  const a = s.armies[side];
  const army = units.filter((u) => !u.worker && !u.structure && !u.channel && !u.ultimate);
  const foe = find(s, s.armies[1 - side].base);
  if (!army.length || !foe) return;
  const raid = s.units.filter((u) => u.side !== side && !u.structure && dist(base, u) < 13 && visible(s, u, side))
    .sort((u, v) => dist(base, u) - dist(base, v))[0];
  const march = (group, point) => issue(s, group.map((u) => u.id),
    { type: 'assault', x: point.x, z: point.z }, side);
  if (raid) {
    const guards = army.filter((u) => !u.focus && !u.order && dist(u, base) < 20);
    if (guards.length) march(guards, raid);
    return;
  }
  a.nextMarch ??= s.large ? plan.large : plan.start;
  if (s.time < a.nextMarch) return;
  let ready = army.filter((u) => !u.order && !u.focus);
  if (!s.large && a.nextMarch === plan.start) ready = ready.slice(0, plan.first);
  if (ready.filter((u) => u.profile.targets.includes('building')).length < 3) return;
  march(ready, foe);
  emit(s, 'wave', base, { count: ready.length });
  a.nextMarch = s.time + plan.interval;
}

export function aiTick(s, side, issue) {
  const base = find(s, s.armies[side].base);
  if (!base) return;
  const plan = plans[s.difficulty] ?? plans.normal;
  if (s.tick === 1 || s.tick % plan.period === 0) {
    const units = s.units.filter((u) => u.side === side && u.hp > 0);
    develop(s, side, plan, units, base);
    command(s, side, plan, units, base, issue);
  }
  if (s.tick % Math.min(20, plan.period / 2) === 0) aiSkills(s, side);
}
