import { frontierTick } from './frontier.js';
import { DT, HOME, find, spawn, note, resolveFactions } from './state.js';
import { flightOrder } from './flight.js';
import { initEconomy, economyTick, economyOrder } from './economy.js';
import { haltWaves, initWaves, waveTick } from './waves.js';
import { tacticsOrder, tacticsTick } from './tactics.js';
import { applyLegacy } from './story.js';
import { durationFor, initObjectives, isControllable, objectiveTick } from './objectives.js';
import { deploymentFor, layoutFor } from './layouts.js';

export function createGame(mission = 1, history = {}, factions = [0, 1]) {
  const layout = layoutFor(mission);
  const deployment = deploymentFor(mission);
  const s = {
    version: 1,
    factions: resolveFactions(factions),
    mission,
    duration: durationFor(mission),
    history: { ...history },
    tick: 0,
    time: 0,
    nextId: 1,
    units: [],
    nodes: [],
    minerals: 0,
    gas: 0,
    tier: 1,
    events: [],
    shots: [],
    notes: [],
    result: null,
    kills: 0,
    lost: 0,
    lastAlarm: -60,
    lastHit: null,
    // Persist the surveyed layout with a checkpoint.  Old saves simply retain
    // their existing units; new sessions always rebuild this immutable plan.
    layout: layout.id,
  };
  spawn(s, 6, 0, ...HOME).core = true;
  for (const [x, z] of deployment.workers) spawn(s, 0, 0, x, z);
  for (const [x, z] of deployment.line) spawn(s, 5, 0, x, z);
  for (const [x, z] of deployment.assault) spawn(s, 3, 0, x, z);
  spawn(s, 10, 0, ...deployment.spire);
  initEconomy(s);
  initWaves(s);
  initObjectives(s);
  applyLegacy(s);
  return s;
}

export function order(s, ids, cmd) {
  if (s.result) return 'This operation has ended.';
  const own = [...new Set(ids)].filter((id) => isControllable(find(s, id)));
  if (!own.length) return 'Select a friendly unit first.';
  switch (cmd.type) {
    case 'load':
    case 'unload':
    case 'deploy':
      return flightOrder(s, own, cmd.type);
    case 'train':
    case 'cancel':
    case 'research':
    case 'build':
    case 'gather':
    case 'reassign':
      return economyOrder(s, own, cmd);
    case 'move':
    case 'assault':
    case 'attack':
    case 'stop':
    case 'hold':
      return tacticsOrder(s, own, cmd);
    default:
      return 'Unknown order.';
  }
}

export function step(s) {
  if (s.result) return;
  // Checkpoints from Last Light predate campaign metadata.
  s.mission ??= 1;
  s.history ??= {};
  s.duration ??= durationFor(s.mission);
  s.time = ++s.tick * DT;
  s.events = [];
  s.shots = [];
  economyTick(s);
  frontierTick(s);
  waveTick(s);
  tacticsTick(s);
  for (const [, target] of s.shots) {
    const u = s.units.find((v) => v.id === target);
    if (u?.side !== 0) continue;
    s.lastHit = { time: s.time, x: u.x, z: u.z };
    if (u.core && s.time - s.lastAlarm > 15) {
      s.lastAlarm = s.time;
      note(s, 'Citadel taking fire. Return to base!');
    }
    if (u.convoy && s.time - s.objective.lastAlarm > 15) {
      s.objective.lastAlarm = s.time;
      note(s, 'Transport ' + u.convoy + ' taking fire. Cover the convoy!');
    }
  }
  let home = false,
    enemy = false;
  s.units = s.units.filter((u) => {
    if (u.hp <= 0) {
      s.events.push([1, u.id, u.x, u.z]);
      const passengers = u.passengers?.length ?? 0;
      if (u.side) s.kills += 1 + passengers;
      else {
        s.lost += 1 + passengers;
        if (passengers) note(s, 'Transport lost with ' + passengers + ' aboard.');
      }
      return false;
    }
    if (u.core) {
      if (u.side) enemy = true;
      else home = true;
    }
    return true;
  });
  // The intermediate missions can outlast enemy HQ. Dispatched columns
  // keep fighting, but the HUD must retire any pending launch immediately.
  if (!enemy && s.nextWave !== null) haltWaves(s);
  objectiveTick(s, home, enemy);
}
