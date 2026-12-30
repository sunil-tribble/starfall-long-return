import { reachedGate } from './tactics.mjs';
import { actFor, operation } from './operations.mjs';
import { DT, DURATION, ENEMY, STATS, dist, find, note, spawn } from './state.mjs';

export const CAPTURE_SECONDS = 30;
export const FUEL = { minerals: 1700, gas: 650 };
const limits = [0, DURATION, 600, 720, 480, 660, 720];
export function durationFor(mission = 1) {
  const limit = limits[mission] ?? operation(mission)?.duration;
  if (!Number.isInteger(mission) || !limit) throw new RangeError('Unknown mission.');
  return limit;
}

export const isControllable = (u) => u?.side === 0 && u.hp > 0 && !u.convoy;
const point = (x, z, label, radius) => ({ x, z, label, radius, done: false });
const gates = [
  point(18, 38, 'Gate 1', 2.75),
  point(30, 32, 'Gate 2', 2.75),
  point(41, 39, 'Gate 3', 2.75),
  point(54, 45, 'Extraction', 2.75),
];

const checkpoints = gates.length - 1;
export const convoyTarget = (s) => gates[s.objective.checkpoint];

function tower(s, x, z, label, hp) {
  const spire = spawn(s, 10, 1, x, z);
  spire.max = spire.hp = hp;
  if (s.mission === 5) spire.jammer = true;
  else spire.relay = true;
  return { ...point(x, z, label, 2.5), id: spire.id };
}

export function initObjectives(s) {
  if (s.mission > 6) return actFor(s.mission).init(s);
  switch (s.mission) {
    case 2:
      s.objective = {
        sites: [point(14, 24, 'North relay', 4.5), point(40, 49, 'East relay', 4.5)].map((site) => ({
          ...site,
          ticks: 0,
          progress: 0,
          contested: false,
        })),
      };
      break;
    case 3:
      s.objective = { sites: [point(31, 53, 'East outpost', 4)] };
      break;
    case 4:
      s.objective = { checkpoint: 0, depart: 60, survivors: 3, lastAlarm: -60 };
      for (let i = 1; i <= 3; i++) {
        const transport = spawn(s, 12, 0, 17 + (i - 2) * 1.5, 49);
        transport.convoy = i;
        transport.max = transport.hp = 580;
      }
      break;
    case 5:
      s.objective = {
        sites: [
          tower(s, 13, 21, 'North jammer', 760),
          tower(s, 33, 31, 'Central jammer', 960),
          tower(s, 46, 48, 'East jammer', 840),
        ],
      };
      break;
    case 6: {
      const core = s.units.find((u) => u.core && u.side);
      core.shielded = true;
      s.objective = {
        sites: [
          tower(s, 29, 16, 'North shield', 1050),
          tower(s, 49, 34, 'East shield', 1050),
          { ...point(...ENEMY, 'Citadel · Shielded', 3.5), id: core.id, shielded: true },
        ],
      };
      break;
    }
  }
}

export function markers(s) {
  if (s.mission > 6) return actFor(s.mission).markers(s);
  if (s.mission !== 4) return s.objective?.sites ?? [];
  const { checkpoint } = s.objective;
  const result = s.units
    .filter((u) => u.convoy && u.hp > 0)
    .map((u) => ({
      ...point(u.x, u.z, u.convoy + ' · Transport', 1.25),
      convoy: u.convoy,
      id: u.id,
    }));
  if (checkpoint < checkpoints) result.push({ ...gates[checkpoint], checkpoint: checkpoint + 1 });
  result.push({ ...gates[checkpoints], extraction: true, done: s.result === 'victory' });
  return result;
}

export function goalText(s) {
  if (s.mission > 6) return actFor(s.mission).goalText(s);
  const sites = s.objective?.sites;
  const done = sites?.filter((site) => site.done).length;
  switch (s.mission) {
    case 2:
      return 'Capture relays · ' + done + '/2';
    case 3: {
      const load = (key) => Math.min(s[key], FUEL[key]) + '/' + FUEL[key];
      const base = sites[0].done ? 'Outpost ✓' : 'Build east outpost';
      return base + ' · ' + load('minerals') + ' M · ' + load('gas') + ' G';
    }
    case 4: {
      const { checkpoint, depart, survivors } = s.objective;
      const stage =
        s.time < depart
          ? 'Move in ' + Math.ceil(depart - s.time) + 's'
          : checkpoint < checkpoints
            ? gates[checkpoint].label + '/' + checkpoints
            : 'Extraction';
      return survivors + ' left · ' + stage;
    }
    case 5:
      return 'Jammers down · ' + done + '/3';
    case 6:
      return done < 2 ? 'Shields down · ' + done + '/2' : 'Destroy the Citadel';
    default:
      return 'Hold the beacon or destroy the Citadel';
  }
}

function capture(s, sites) {
  for (const site of sites) {
    if (site.done) continue;
    let occupied = false,
      hostile = false;
    for (const u of s.units) {
      if (dist(site, u) > site.radius) continue;
      if (u.side) hostile = true;
      else if (STATS[u.kind].speed && STATS[u.kind].damage) occupied = true;
    }
    site.contested = occupied && hostile;
    if (!occupied || hostile) continue;
    site.progress = (++site.ticks * DT) / CAPTURE_SECONDS;
    if (site.progress >= 1) {
      site.done = true;
      note(s, site.label + ' linked. Signal locked.');
    }
  }
  return sites.every((site) => site.done);
}

function refuel(s, site) {
  const wasOnline = site.done;
  site.done = s.units.some(
    (u) => !u.side && u.kind === 6 && !u.core && !u.building && dist(site, u) <= site.radius,
  );
  if (wasOnline && !site.done) note(s, 'East outpost lost. Rebuild inside the ring.');
  return site.done && s.minerals >= FUEL.minerals && s.gas >= FUEL.gas;
}

function escort(s) {
  const convoy = s.units.filter((u) => u.convoy);
  const route = s.objective;
  if (convoy.length < route.survivors) {
    route.survivors = convoy.length;
    note(s, convoy.length ? 'Transport lost. Keep the others moving!' : 'All transports lost.');
  }
  if (!convoy.length) {
    s.failure = 'convoy';
    return false;
  }
  if (s.time < route.depart) return false;
  const target = convoyTarget(s);
  // Advance together when one crosses the ring. A vehicle delayed by traffic
  // rejoins the column instead of stranding the others at a cleared gate.
  if (convoy.some((u) => reachedGate(s, u, target))) {
    if (route.checkpoint === checkpoints) return true;
    route.checkpoint++;
    route.depart = (s.tick + 15 / DT) * DT;
    note(s, target.label + ' clear. Transports depart in 15s.');
    for (const u of convoy) u.order = null;
  } else {
    if (s.time === route.depart) note(s, 'Convoy moving to ' + target.label + '.');
    for (const u of convoy) {
      if (!u.order) u.order = { type: 'move', x: target.x, z: target.z, pace: 0.22 };
    }
  }
  return false;
}

function strike(s, sites) {
  for (const site of sites) {
    if (site.done || site.shielded || find(s, site.id)) continue;
    site.done = true;
    note(s, site.label + ' destroyed.');
  }
  if (s.mission === 6 && sites[2].shielded && sites[0].done && sites[1].done) {
    const core = find(s, sites[2].id);
    core.shielded = sites[2].shielded = false;
    sites[2].label = 'Citadel';
    note(s, 'Shield down. Strike the enemy Citadel!');
  }
  return sites.every((site) => site.done);
}

function complete(s, enemy) {
  if (s.mission > 6) return actFor(s.mission).tick(s);
  switch (s.mission) {
    case 2:
      return capture(s, s.objective.sites);
    case 3:
      return refuel(s, s.objective.sites[0]);
    case 4:
      return escort(s);
    case 5:
    case 6:
      return strike(s, s.objective.sites);
    default:
      return !enemy || s.time >= s.duration;
  }
}

export function objectiveTick(s, home, enemy) {
  if (!home) s.failure = 'beacon';
  else if (complete(s, enemy)) s.result = 'victory';
  else if (!s.failure && s.time >= s.duration) s.failure = 'timeout';
  if (s.failure) s.result = 'defeat';
}

export const guidance = (s) => actFor(s.mission)?.guidance(s) ?? '';
