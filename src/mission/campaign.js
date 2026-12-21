import { chapters, decisions, outcome } from './story.js';
import { lines } from './script.js';
import { durationFor } from './objectives.js';
import { resolveFactions } from './state.js';
import { factions } from '../armada/catalog.js';

export const archiveKey = 'starfall.sky.1';
export const fleetKey = 'starfall.fleets.1';
export const checkpointKey = (mission) =>
  mission === 1 ? 'starfall.last-light.1' : 'starfall.sky.save.' + mission;
export const final = chapters.length - 1;
export const number = (n) => String(n).padStart(2, '0');
export const clock = (t) => number(Math.floor(t / 60)) + ':' + number(Math.floor(t % 60));

export function deployment(query, prior) {
  const pair = resolveFactions(prior);
  return resolveFactions(['faction', 'opponent'].map((key, side) => {
    const value = query.get(key);
    const index = factions.findIndex((_, i) => String(i) === value);
    return index === -1 ? pair[side] : index;
  }));
}

export function missionURL(page, mission, pair) {
  return page + '?mission=' + mission + '&faction=' + pair[0] + '&opponent=' + pair[1];
}

function validRoute(m, id) {
  return id === 'clear' || (m === 4 && id === 'all') || decisions[m]?.routes.some(([key]) => key === id);
}
function progress(data, limit = final) {
  const cleared = {};
  let next = 1;
  while (next <= limit && validRoute(next, data?.cleared?.[next])) {
    cleared[next] = data.cleared[next];
    next++;
  }
  return cleared;
}
export function archive(data) {
  const cleared = progress(data);
  const reports = {};
  for (const m of Object.keys(cleared)) {
    const row = data?.reports?.[m];
    if (
      row &&
      ['seconds', 'wave', 'kills', 'lost', 'ore', 'gas'].every(
        (k) => Number.isSafeInteger(row[k]) && row[k] >= 0,
      )
    )
      reports[m] = { ...row, factions: resolveFactions(row.factions), ...transcript(row.radio) };
  }
  const endings = {};
  for (let m = 6; m <= final; m += 6) {
    if (!cleared[m]) break;
    // The original six-mission release stored just its closing flight.
    const past = data.endings?.[m] ?? (m === 6 ? data.epilogue : null);
    const flight = progress({ cleared: past }, m);
    if (flight[m]) endings[m] = flight;
  }
  return { cleared, reports, endings, unlocked: Math.min(final, Object.keys(cleared).length + 1) };
}
export function startAt(ledger, query) {
  const requested = Number(query);
  return Number.isInteger(requested) && requested > 0 && requested <= ledger.unlocked
    ? requested
    : ledger.unlocked;
}
export function historyFor(ledger, mission) {
  const history = {};
  for (let i = 1; i < mission; i++) history[i] = ledger.cleared[i];
  return history;
}
export function recordWin(ledger, s) {
  if (s.result !== 'victory' || s.mission > ledger.unlocked) return ledger;
  const cleared = { ...ledger.cleared, [s.mission]: outcome(s) };
  // Revisiting an earlier chapter changes future deployments. The film and
  // report always refer to the convoy that actually made the last crossing.
  const endings = { ...ledger.endings };
  if (s.mission % 6 === 0) endings[s.mission] = { ...s.history, [s.mission]: outcome(s) };
  return archive({ cleared, reports: { ...ledger.reports, [s.mission]: debrief(s) }, endings });
}
// Store heard takes with the deployment. A later replay with a different
// earlier decision must not rewrite a completed chapter’s conversation.
export function transcript(items) {
  if (items === undefined) return {};
  const heard = Array.isArray(items)
    ? items.filter((id) => typeof id === 'string' && Object.hasOwn(lines, id))
    : [];
  return { radio: [...new Set(heard)] };
}
export function debrief(s) {
  return {
    factions: resolveFactions(s.factions),
    seconds: Math.floor(s.time),
    wave: s.wave,
    kills: s.kills,
    lost: s.lost,
    ore: s.delivered?.minerals ?? 0,
    gas: s.delivered?.gas ?? 0,
    legacy: !!s.partialDeliveries,
    ...transcript(s.radio),
  };
}
export function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}
export function checkpoint(data, mission) {
  if (
    data?.version !== 1 ||
    (data.mission ?? 1) !== mission ||
    !Number.isSafeInteger(data.tick) ||
    data.tick <= 0 ||
    data.result ||
    !Array.isArray(data.units) ||
    !Array.isArray(data.nodes) ||
    !data.units.some((u) => u?.core && !u.side) ||
    (mission > 1 && !data.objective)
  )
    return null;
  // The standalone first mission used the same save format without chapter fields.
  const { before, ...state } = data;
  const pair = resolveFactions(state.factions);
  // Original saves have role IDs and actual hull values, but no fleet IDs.
  // Keep damage, campaign bonuses, cargo and pending production intact.
  function restoreUnit(unit) {
    const restored = { ...unit, faction: pair[unit.side] };
    if (unit.kind === 12) restored.passengers = (unit.passengers ?? []).map(restoreUnit);
    return restored;
  }
  return {
    ...state,
    factions: pair,
    units: state.units.map(restoreUnit),
    ...transcript(state.radio),
    mission,
    history: data.history ?? {},
    duration: durationFor(mission),
    partialDeliveries: data.partialDeliveries ?? !data.delivered,
  };
}
export function routeName(m, id) {
  if (m === 4) return id === 'all' ? 'All three transports' : 'Crossing made';
  return decisions[m]?.routes.find((r) => r[0] === id)?.[1] ?? 'Complete';
}

// Keep the earlier deployment with the ordinary checkpoint, so a player
// resuming a losing fight still has a way to change the approach.
export function recovery(data, mission) {
  const before = checkpoint(data?.before, mission);
  const pair = resolveFactions(data?.factions);
  let anchor = before && before.tick < data.tick && before.factions.every((f, i) => f === pair[i]) ? before : null;
  let pending = null;
  return {
    get earlier() {
      return anchor;
    },
    capture(s) {
      if (!pending || s.time - pending.time >= 90) {
        if (pending) anchor = pending;
        pending = structuredClone(s);
      }
      return anchor ? { ...s, before: anchor } : s;
    },
  };
}
