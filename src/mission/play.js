import { loadCrewAssets } from './film/crew-assets.js';
import { commandLink, director } from './adjutant.js';
import { commandZoom } from './controls.js';
import { Field } from '../field/scene.js';
import { skyProbe } from '../field/armor.js';
import { unitCamera } from './unit-camera.js';
import { flyover } from './flyover.js';
import { Optics } from '../field/optics.js';
import { createSoundscape } from '../field/soundscape.js';
import { DT, SIZE, HOME, ENEMY, note } from './state.js';
import { createGame, step } from './game.js';
import { production, manifest, transfer } from './logistics.js';
import { LiveFeed } from './live-feed.js';
import { createFerries, departures } from './ferries.js';
import { createDeposits } from './deposits.js';
import { sensors as makeSensors } from './sensors.js';
import { makeHud } from './hud.js';
import { chapters, dispatches, dilemma, choose, ending } from './story.js';
import { acts, lastPage } from './saga.js';
import { lines, cast } from './script.js';
import { dressField } from './biomes.js';
import { createCinema } from './cinema.js';
import { VOICE_SECONDS } from './voices/index.js';
import { timeline, subtitle, createRadio, answeringCall } from './transmission.js';
import {
  archiveKey,
  archive,
  checkpointKey,
  recovery,
  checkpoint,
  final,
  startAt,
  historyFor,
  recordWin,
  debrief,
  number,
  clock,
  read,
  routeName,
} from './campaign.js';

const $ = (id) => document.getElementById(id);
const status = (window.starfall = { ready: false });
const ledger = archive(read(archiveKey));
const mission = startAt(ledger, new URLSearchParams(location.search).get('mission'));
const key = checkpointKey(mission);
const chapter = chapters[mission];
const heading = number(mission) + '   /   ' + chapter.title;
const here = (m) => 'index.html?mission=' + m;

const trailer = $('previewFilm');
const video = trailer.querySelector('video');
const siege = $('siege');
const prologue = $('prologue');

function backdrop() {
  siege.hidden = mission !== 1 || $('intro').hidden;
  if (siege.hidden || trailer.open || document.hidden || !siege.src) siege.pause();
  else siege.play().catch(() => {}); // The poster stays up when autoplay is disabled.
}
if (mission === 1) {
  siege.poster = 'src/mission/ember-rift.jpg';
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) siege.src = 'src/mission/ember-rift.mp4';
  prologue.src = 'src/mission/last-light.mp4';
  backdrop();
}
$('trailer').hidden = mission !== 1 && !!ledger.cleared[mission];
$('trailer').onclick = () => {
  trailer.showModal();
  backdrop();
  video.currentTime = 0;
  video.play().catch((error) => {
    if (error.name !== 'AbortError')
      $('loadError').textContent = 'Trailer unavailable in this browser. You can still begin the mission.';
  });
};
trailer.querySelector('button').onclick = () => trailer.close();
trailer.onclose = () => {
  video.pause();
  backdrop();
};

const actIndex = (m) => Math.floor((m - 1) / 6);
const numerals = ['I', 'II', 'III', 'IV'];
const actName = (i) => numerals[i] + '  /  ' + acts[i];
const codas = ['The last boat home', 'The sentence', 'The forecast', 'Home'];

function briefing(s) {
  document.title = 'Starfall · ' + chapter.title;
  $('callSign').textContent = number(mission) + '  /  ' + chapter.place + '  ·  ' + chapter.operation;
  $('missionTitle').textContent = chapter.title;
  $('briefing').textContent = chapter.brief;
  $('orders').textContent = chapter.goal;
  $('flight').textContent =
    'Limit ' +
    clock(s.duration) +
    '   ·   Tier ' +
    s.tier +
    '   /   ' +
    Object.keys(ledger.cleared).length +
    ' of ' +
    final +
    ' complete';
  $('radar').querySelector('small').firstChild.textContent = chapter.place + ' ';
  $('world').setAttribute('aria-label', chapter.place + ' battlefield');
  acts.forEach((name, i) => {
    const tab = document.createElement('button');
    tab.innerHTML = '<b>' + numerals[i] + '</b><span>' + name + '</span>';
    tab.setAttribute('aria-label', actName(i));
    tab.setAttribute('aria-controls', 'route');
    tab.onclick = () => browse(i);
    $('acts').append(tab);
  });
  browse(actIndex(mission));
}

function browse(index) {
  for (const [i, tab] of Array.from($('acts').children).entries())
    tab.setAttribute('aria-pressed', String(index === i));
  $('route').replaceChildren();
  $('preview').hidden = true;
  $('route').setAttribute('aria-label', actName(index));
  const hues = ['#42cfc4', '#91cef3', '#d57643', '#9982e8', '#e75132', '#ffbe61'];
  for (let i = index * 6 + 1; i <= (index + 1) * 6; i++) {
    const locked = i > ledger.unlocked;
    const tab = document.createElement('button');
    const label = ledger.cleared[i]
      ? 'Complete'
      : locked
        ? 'Locked'
        : i === mission
          ? 'Selected'
          : 'Available';
    tab.innerHTML =
      '<i></i><span><b data-index="' +
      number(i) +
      '">' +
      number(i) +
      ' · ' +
      label +
      '</b>' +
      chapters[i].title +
      '</span>';
    tab.style.setProperty('--halo', hues[(i - 1) % 6]);
    tab.title =
      chapters[i].title + ' · ' + (locked ? 'Finish ' + chapters[i - 1].title + ' to unlock' : label);
    tab.setAttribute('aria-label', tab.title);
    if (i === mission) tab.setAttribute('aria-current', 'step');
    if (locked) {
      tab.dataset.locked = 'true';
      tab.title += ' · ' + chapters[i].operation;
      tab.onclick = () => {
        $('preview').textContent =
          number(i) +
          '  /  ' +
          chapters[i].title +
          '  ·  ' +
          chapters[i].operation +
          '  ·  Clear ' +
          chapters[i - 1].title +
          ' to unlock';
        $('preview').hidden = false;
      };
    } else if (i !== mission) tab.onclick = () => (location.href = here(i));
    $('route').append(tab);
  }
}

// Any tile can receive a player order. Reserve all of them from static
// boulder and grove placement, and render only interactive deposits.
const terrain = {
  mission,
  bases: [HOME, ENEMY],
  tiles: Array.from({ length: SIZE * SIZE }, (_, i) => i),
  deposits: true,
};

async function boot() {
  let s = createGame(mission, historyFor(ledger, mission)),
    feed = new LiveFeed(s);
  briefing(s);
  const radio = createRadio();
  const link = commandLink($('adjutant'), $('comms'));
  let nextSignal;
  const field = new Field($('world'));
  await field.init(SIZE, { ...terrain, nodes: s.nodes });
  const optics = new Optics();
  window.addEventListener('resize', () => field.resize());
  const dock = { probe: skyProbe(field.renderer, true) };
  const crewAssets = await loadCrewAssets({ probe: dock.probe });
  const data = read(key);
  const saved = checkpoint(data, mission);
  let fallback, income;
  let dress, filmPlan, drawFilm, closing, currentLine, report, credit, dispatchQueue, radioAt;
  const choir = answeringCall();
  let silent = false;
  let prompted = false;
  let recorded = false;
  let replaying = false;
  let screening = false;
  let scene = 'orbit',
    elapsed = 0,
    acc = 0,
    last = performance.now(),
    docked = true;
  let paused = false,
    speed = 1,
    sound = null,
    hud,
    ferries,
    sensors,
    pending = false;
  const ui = {
    ids: [],
    focus: null,
    hover: null,
    box: null,
    mode: null,
    preview: null,
    ping: null,
    center: [12, 53.5],
  };
  const view = {
    tick: 0,
    kind: 9,
    side: 0,
    units: [[1, 9, 0, 3200, 3200, 1, 1, 0]],
    blend: 0,
    travelTick: 0,
  };
  const tour = flyover(
    field,
    () => ['orbit', 'play'].includes(scene) && !$('screen').open && !trailer.open,
    (active) => {
      $('intro').hidden = active || scene !== 'orbit';
      backdrop();
      $('hud').hidden = $('overlay').hidden = active || scene !== 'play';
      link.suspend(active || document.hidden || $('screen').open);
      if (tour.following) return;
      radio.visibility(active || document.hidden);
      if (active) {
        sound?.dispose();
        sound = null;
      } else if (scene === 'play') audio(!silent);
      last = performance.now();
    },
    (enabled) => field.world.sound(enabled),
    () => !silent,
  );

  function follow() {
    if (scene !== 'play' || tour.active || $('screen').open) return;
    const camera = unitCamera(field, feed, s, ui.ids[0], {
      get paused() { return paused; },
      set paused(value) { paused = value; },
    });
    if (!camera) return note(s, 'Train a mobile unit to use the unit camera.');
    tour.enter(0, false, camera);
  }
  $('unitView').onclick = follow;

  function audio(on) {
    silent = !on;
    link.mute(silent);

    if (!on) {
      sound?.dispose();
      sound = null;
    }
    try {
      field.world.sound(on && scene === 'play' && !document.hidden);
      radio.set(on);
      if (on && scene === 'play' && !sound) sound = createSoundscape();
    } catch {
      note(s, 'Audio unavailable.');
    }
  }
  function receive() {
    // Only queue lines that are still ahead of this checkpoint. A vote
    // refreshes the remaining branch-specific lines without replaying old ones.
    dispatchQueue ??= dispatches(s).filter(
      ([at, id, stage]) => !s.radio?.includes(id) && (stage ? s.objective.stage < stage : at >= s.time - 1),
    );
    const time = performance.now() / 1000;
    if (tour.active || document.hidden) return;
    const onAir = link.busy();
    if (!onAir && time > radioAt) $('comms').hidden = true;
    if (paused || $('screen').open || s.result) return;
    const index = dispatchQueue.findIndex(([at, , stage]) =>
      stage ? s.objective.stage >= stage : s.time >= at,
    );
    const signal = nextSignal(s, onAir || time < credit, index >= 0);
    if (signal) {
      // The warning replaces a routine transmission. Keep the interrupted
      // crew recording in the flight log and never talk over a decision.
      if (signal.urgent) radio.clear(0.08, true);
      link.show(signal);
      return;
    }
    if (onAir) return;
    if (mission === 15) {
      const tone = choir(s.objective, time);
      if (tone) radio.play(tone);
    }
    if (time < credit || index < 0) return;
    const [[, id]] = dispatchQueue.splice(index, 1);
    radio.play(id);
    if (id === 'knocks') {
      credit = time + 1.7;
      return;
    }
    (s.radio ??= []).push(id);
    subtitle($('comms'), id);
    $('comms').hidden = false;
    credit = time + VOICE_SECONDS[id] + 0.35;
    radioAt = Math.max(credit, time + 6);
  }

  function save() {
    if (scene !== 'play' || s.result || !s.tick) return false;
    try {
      localStorage.setItem(key, JSON.stringify(fallback.capture(s)));
      return true;
    } catch {
      return false;
    }
  }

  function dialog(kicker, title, html, buttons) {
    if (scene === 'play') link.suspend(true);
    $('chapter').textContent = kicker;
    $('title').textContent = title;
    $('copy').innerHTML = html;
    $('saveStatus').textContent = '';
    $('options').replaceChildren();
    for (const [label, action] of buttons) {
      const b = document.createElement('button');
      b.textContent = label;
      if (!$('options').childElementCount) b.className = 'primary';
      b.onclick = action;
      $('options').append(b);
    }
    if (!$('screen').open) $('screen').showModal();
  }
  const close = () => {
    $('screen').close();
    last = performance.now();
  };
  $('contact').disabled = false;
  $('contact').onclick = () => {
    const act = actIndex(mission);
    let personal = false;
    const transmit = () => {
      const key = personal ? 'log' + (act + 1) : 'mission' + mission;
      $('chapter').textContent = personal ? 'Adjutant  /  Personal log' : chapter.place + '  /  Mission briefing';
      $('title').textContent = personal ? actName(act) : chapter.title;
      $('ordersBrief').hidden = personal;
      $('options').lastElementChild.textContent = personal ? 'Mission briefing' : 'Sunil’s log';
      link.show({ key }, $('copy'));
    };
    dialog(heading, chapter.title, '<p id="ordersBrief">' + chapter.goal + '</p>', [
      ['Return', close],
      ['Replay', transmit],
      ['Sunil’s log', () => {
        personal = !personal;
        transmit();
      }],
    ]);
    link.mute(false);
    transmit();
  };
  function deliveries(row) {
    return (
      '<div class="haul"><small>Forager deliveries' +
      (row.legacy ? ' since update' : '') +
      '</small><span>' +
      row.ore +
      ' minerals</span><span>' +
      row.gas +
      ' gas</span></div>'
    );
  }
  function recordings(row) {
    if (!row?.radio?.length) return '';
    return (
      '<details class="tapes"><summary>Radio archive · ' +
      row.radio.length +
      '</summary>' +
      row.radio
        .map((id) => {
          const [actor, text] = lines[id];
          return (
            '<button data-take="' +
            id +
            '" data-actor="' +
            actor +
            '"><i class="face"></i><span><b>▶ ' +
            cast[actor] +
            '</b>' +
            text +
            '</span></button>'
          );
        })
        .join('') +
      '</details>'
    );
  }
  let review = false;
  $('copy').addEventListener('click', (ev) => {
    const button = ev.target.closest('[data-take]');
    if (!button) return;
    if (silent) {
      $('saveStatus').textContent = 'Audio is muted. Turn it on to listen to the archive.';
      return;
    }
    radio.set(true);
    link.stop();
    review = true;
    radio.play(button.dataset.take);
  });
  $('screen').addEventListener('close', () => {
    if ($('screen').open) return;
    if (scene === 'orbit') link.stop();
    else if (scene === 'play') link.suspend(document.hidden || tour.active);
    if (review) radio.clear(0.08);
    review = false;
  });
  function logbook(source) {
    const rows = Object.entries(source.cleared).map(([idx, id]) => {
      const m = +idx;
      const group = m % 6 === 1 ? '<small>' + actName(actIndex(m)) + '</small>' : '';
      const story =
        m > 6
          ? lastPage({ mission: m, choice: id, history: source.endings[m] ?? source.cleared })
          : chapters[m].brief;
      const row = source.reports[idx];
      return (
        group +
        '<details><summary><b>' +
        number(m) +
        ' · ' +
        chapters[m].title +
        '</b><span>' +
        routeName(m, id) +
        '</span><time>' +
        (row ? clock(row.seconds) : '') +
        '</time></summary><p>' +
        story +
        '</p>' +
        (row ? deliveries(row) + recordings(row) : '') +
        '</details>'
      );
    });
    const seconds = Object.values(source.reports).reduce((t, row) => t + row.seconds, 0);
    return (
      '<div class="journal"><p>' +
      rows.length +
      ' of ' +
      final +
      ' operations  ·  ' +
      Math.floor(seconds / 3600) +
      'h ' +
      (Math.floor(seconds / 60) % 60) +
      'm logged</p>' +
      rows.join('') +
      '</div>'
    );
  }
  function openLog() {
    dialog(
      'The Long Return',
      'Flight log',
      logbook(ledger) +
        '<p>Winning a chapter updates its entry. New missions carry those choices forward. A saved mission keeps the crew it started with.</p>',
      [['Back', close]],
    );
  }
  $('logbook').hidden = !ledger.cleared[1];
  $('logbook').onclick = openLog;
  function logistics() {
    if (scene !== 'play') return;
    function shift(resource) {
      const error = transfer(s, resource);
      if (!error) logistics();
      $('saveStatus').textContent = error ?? 'One Forager redirected to ' + resource + '.';
    }
    dialog(chapter.place + '  /  Paused', 'Supply lines', manifest(s, income.totals()), [
      ['Return', close],
      ['To ore +1', () => shift('minerals')],
      ['To gas +1', () => shift('gas')],
    ]);
    for (const button of $('copy').querySelectorAll('[data-node]')) {
      button.onclick = () => {
        const node = s.nodes[button.dataset.node];
        ui.center = [node.x, node.z];
        close();
      };
    }
  }
  $('stock').onclick = () => logistics();
  function menu() {
    if (scene !== 'play' || $('screen').open) return;
    dialog(
      heading,
      'Mission paused',
      '<p>' +
        chapter.goal +
        '</p>' +
        deliveries(debrief(s)) +
        recordings(s) +
        '<dl><dt>Select</dt><dd>Click or drag a box. Shift adds units.</dd><dt>Give orders</dt><dd>Right-click terrain, deposits or enemies. On touch, choose an action then tap a target.</dd><dt>Camera</dt><dd>WASD, middle drag or minimap. Scroll or pinch to zoom.</dd><dt>Shortcuts</dt><dd>H base · O objectives · F army · I idle worker · Q attack-move · L supply lines · Space tactical pause · U follow unit · V city flyover</dd><dt>Groups</dt><dd>Ctrl + 1–9 assigns. Press the number to recall.</dd></dl>',
      [
        ['Return', close],
        [
          'Save checkpoint',
          () => {
            $('saveStatus').textContent = save()
              ? 'Saved at ' + clock(s.time)
              : s.tick
                ? 'Storage unavailable. Keep this tab open.'
                : 'Start the clock before saving.';
          },
        ],
        ['Supply lines', logistics],
        [
          'City flyover',
          () => {
            close();
            tour.enter();
          },
        ],
        ['Restart', () => confirmRestart()],
        [
          'Leave mission',
          () => {
            save();
            location.href = here(mission);
          },
        ],
      ],
    );
  }
  function confirmRestart() {
    dialog(heading, 'Restart mission?', '<p>A fresh landing will replace the current checkpoint.</p>', [
      ['Keep playing', close],
      [
        'Restart',
        () => {
          try {
            localStorage.removeItem(key);
          } catch {}
          scene = 'reset';
          location.reload();
        },
      ],
    ]);
  }
  function branch(d) {
    tour.exit();
    const [actor, line] = lines[d.cue];
    prompted = true;
    link.stop();
    $('comms').hidden = true;
    (s.radio ??= []).push(d.cue);
    radio.play(d.cue);
    dialog(
      chapter.place + '   /   ' + cast[actor],
      d.title,
      '<p class="dispatch" data-actor="' +
        actor +
        '"><i class="face"></i>“' +
        line +
        '”</p>' +
        d.routes.map(([, name, impact]) => '<p><b>' + name + '</b> · ' + impact + '</p>').join(''),
      d.routes.map(([, label], i) => [
        label,
        () => {
          choose(s, i === 0);
          radio.clear(0.12);
          dispatchQueue = null;
          credit = 0;
          prompted = false;
          save();
          close();
        },
      ]),
    );
  }

  function endScreen() {
    scene = 'end';
    $('cut').hidden = true;
    const won = s.result === 'victory';
    const complete = won && mission === final;
    const buttons = [];
    if (won && !complete)
      buttons.push(['Next · ' + chapters[mission + 1].title, () => (location.href = here(mission + 1))]);
    if (complete) buttons.push(['Chapter select', () => (location.href = here(final))]);
    if (!complete) buttons.push([won ? 'Play again' : 'Regroup', () => (location.href = here(mission))]);
    if (!won && fallback.earlier) {
      const prior = fallback.earlier;
      buttons.push([
        'Rewind to ' + clock(prior.time),
        () => {
          try {
            localStorage.setItem(key, JSON.stringify(prior));
            location.href = here(mission);
          } catch {
            $('saveStatus').textContent = 'Cannot restore the earlier save. Check browser storage.';
          }
        },
      ]);
    }
    if (!complete) buttons.push(['Chapter select', () => (location.href = here(mission))]);
    const row = replaying ? report.reports[mission] : debrief(s);
    const run = row
      ? '<div class="report">' +
        clock(row.seconds) +
        ' · ' +
        row.wave +
        ' waves launched · ' +
        row.kills +
        ' enemy losses · ' +
        row.lost +
        ' allied losses</div>' +
        deliveries(row)
      : '';
    dialog(
      heading + '   •   ' + (complete ? 'Campaign complete' : won ? 'Victory' : 'Defeat'),
      won ? chapter.heading : 'Signal lost',
      '<p>' +
        ending(s) +
        '</p>' +
        run +
        (complete
          ? '<details class="credits"><summary>Campaign flight log</summary>' + logbook(report) + '</details>'
          : ''),
      buttons,
    );
    if (won && mission % 6 === 0) link.show({ key: 'act' + mission }, $('copy'));
    if (won && !recorded)
      $('saveStatus').textContent =
        'Browser storage unavailable. Enable local storage to save your campaign and unlock the next mission.';
    if (!won && fallback.earlier)
      $('saveStatus').textContent =
        'Rewind replaces the latest autosave with an earlier position. Choose Resume on the next screen.';
  }

  function finish() {
    link.stop();
    tour.exit();
    field.world.sound(false);
    const won = s.result === 'victory';
    sound?.dispose();
    sound = null;
    radio.clear(0.1, won && mission === 15);
    if (won) {
      report = recordWin(archive(read(archiveKey)), s);
      try {
        localStorage.setItem(archiveKey, JSON.stringify(report));
        recorded = true;
        localStorage.removeItem(key);
      } catch {}
    }
    if (won && mission % 6 === 0) beginFilm(true);
    else endScreen();
  }
  function leaveOrbit() {
    if (!docked) return;
    tour.restore();
    docked = false;
    dress = dressField(field, mission, s.nodes, s);
    const deposits = createDeposits(field, s);
    // Mining particles follow the actual posed hands, including on pause.
    field.afterPose = (screen) => deposits(s, scene === 'play' ? ui.preview : null, screen);
    if (mission === 1) ferries = createFerries(field);
    sensors = makeSensors(field, $('overlay'), $('map'));
  }
  function command() {
    if (scene !== 'cut') return;
    const watchedVideo = !prologue.hidden;
    prologue.hidden = true;
    prologue.pause();
    drawFilm?.dispose();
    drawFilm = null;
    radio.clear(0.24);
    if (closing) return endScreen();
    // A video preview leaves the battlefield untouched. In-engine screenings
    // take ownership of the scene and still need a fresh chapter on return.
    if (screening && watchedVideo) {
      screening = false;
      scene = 'orbit';
      $('cut').hidden = true;
      $('intro').hidden = false;
      backdrop();
      $('opening').focus({ preventScroll: true });
      return;
    }
    if (screening) {
      scene = 'end';
      location.replace(here(mission));
      return;
    }
    leaveOrbit();
    field.world.frame('battle');
    scene = 'play';
    nextSignal = director(s, s === saved);
    income = production(s);
    audio(!silent);
    commandZoom(field, Math.min(46, Math.max(25, (16 * innerHeight) / innerWidth)));
    field.yaw = 0;
    $('cut').hidden = true;
    $('hud').hidden = false;
    $('overlay').hidden = false;
    hud = makeHud(field, s, ui, {
      menu,
      pause: () => {
        paused = !paused;
      },
      audio: () => audio(silent),
      speed: () => {
        speed = { 1: 2, 2: 4, 4: 0.5, 0.5: 1 }[speed];
      },
      active: () => !tour.active && scene === 'play' && !$('screen').open,
    });
    last = performance.now();
  }
  function launch(restore) {
    if (scene !== 'orbit') return;
    tour.restore();
    if (!restore && saved) {
      try {
        localStorage.removeItem(key);
      } catch {}
    }
    if (restore) {
      s = saved;
      feed = new LiveFeed(s);
    }
    fallback = recovery(restore ? data : null, mission);
    audio(true);
    $('intro').hidden = true;
    if (restore) {
      backdrop();
      scene = 'cut';
      command();
      return;
    }
    beginFilm(false);
  }
  function beginFilm(outro) {
    closing = outro;
    scene = 'cut';
    elapsed = 0;
    currentLine = null;
    $('hud').hidden = true;
    $('overlay').hidden = true;
    $('cut').hidden = false;
    $('caption').hidden = true;
    $('slate').textContent = closing
      ? 'Act ' + numerals[actIndex(mission)] + '   /   ' + codas[actIndex(mission)]
      : heading;
    backdrop();
    filmPlan = timeline(s, closing);
    drawFilm?.dispose();
    drawFilm = null;
    if (mission === 1 && !closing && !prologue.error) {
      prologue.hidden = false;
      prologue.currentTime = 0;
      playPrologue();
    } else liveFilm();
  }
  function playPrologue() {
    if (document.hidden) return;
    prologue.play().catch((error) => {
      if (error.name !== 'AbortError') useLiveFilm();
    });
  }
  // If the browser cannot decode the video, run the original in-engine
  // sequence. A late load failure after Skip must never reopen the film.
  function useLiveFilm() {
    if (prologue.hidden) return;
    prologue.hidden = true;
    prologue.pause();
    elapsed = 0;
    currentLine = null;
    $('caption').hidden = true;
    liveFilm();
  }
  prologue.onerror = useLiveFilm;
  prologue.onended = () => {
    if (!prologue.hidden) command();
  };
  function liveFilm() {
    radio.loadFilm(filmPlan);
    drawFilm = createCinema({
      crewAssets,
      field,
      dock,
      optics,
      view,
      s,
      feed,
      leaveOrbit,
      drawGround() {
        leaveOrbit();
        dress(elapsed, true);
        ferries?.(elapsed - filmPlan.length);
        field.world.frame('battle', elapsed);
        field.draw(feed, 1, null);
        if (field.world.low) optics.apply(field.renderer);
      },
    });
    radio.play(filmPlan.music, filmPlan.length);
    last = performance.now();
  }
  $('skip').onclick = command;
  $('screen').oncancel = (e) => {
    e.preventDefault();
    if (scene === 'orbit' || (scene === 'play' && !prompted)) close();
  };
  window.addEventListener('keydown', (e) => {
    if (tour.active) return;
    if (e.code === 'KeyU' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) follow();
    if (scene === 'play' && e.code === 'KeyL' && !e.repeat && !$('screen').open && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      logistics();
      return;
    }
    if (scene === 'cut' && (e.code === 'Escape' || e.code === 'Space')) {
      e.preventDefault();
      command();
      e.stopImmediatePropagation();
    }
  });
  window.addEventListener('pagehide', save);
  document.addEventListener('visibilitychange', () => {
    last = performance.now();
    backdrop();
    if (!prologue.hidden) {
      if (document.hidden) prologue.pause();
      else playPrologue();
    }
    if (document.hidden && tour.following) tour.exit();
    link.suspend(document.hidden || tour.active || (scene === 'play' && $('screen').open));
    radio.visibility(document.hidden || tour.active);
    field.world.sound(!document.hidden && (tour.active ? tour.status().sound : scene === 'play' && !silent));
    if (document.hidden && !tour.active && scene === 'play') {
      save();
      menu();
    }
  });

  function orbit() {
    // Later chapters use their own establishing shot as the backdrop.
    drawFilm ??= createCinema({ field, dock, optics, s, crewAssets });
    const position = 0.46 + 0.18 * Math.sin(elapsed * 0.12);
    drawFilm(chapter.film[0][0], position * 7, 7);
  }
  function film() {
    // Drive speech and captions from one clock, including during buffering.
    const recordedFilm = !prologue.hidden;
    if (recordedFilm) elapsed = prologue.currentTime;
    else if (elapsed >= filmPlan.length) return command();
    const cue = filmPlan.shots.findLast((c) => elapsed >= c.start);
    const local = elapsed - cue.start;
    const remaining = filmPlan.length - elapsed;
    const fade = recordedFilm ? remaining / 0.42 : Math.min(elapsed / 0.7, remaining / (closing ? 2 : 0.75));
    $('dissolve').style.opacity = 1 - Math.min(1, Math.max(0, fade));
    if (local < cue.lead) $('caption').hidden = true;
    if (local >= cue.lead && currentLine !== cue.key) {
      currentLine = cue.key;
      subtitle($('caption'), cue.key);
      $('caption').hidden = false;
      if (!recordedFilm) radio.play(cue.key);
    }
    if (!recordedFilm) drawFilm(cue.shot, local, cue.length);
  }
  function battle(dt) {
    const playing = !paused && !$('screen').open;
    if (playing) {
      acc += dt * speed;
      while (acc >= DT && !s.result) {
        const d = dilemma(s);
        if (d) {
          branch(d);
          acc = 0;
          break;
        }
        step(s);
        income.tick();
        feed.record(s);
        acc -= DT;
        if (s.tick % 600 === 0 && !save() && !pending) {
          note(s, 'Automatic saves unavailable in this browser.');
          pending = true;
        }
      }
    }
    const tick = feed.time(s.result ? 1 : acc / DT);
    if (tour.following) tour.followUnit(tick, dt);
    if (!tour.following) {
      hud.update(dt, { paused, speed, sound: !silent });
      field.pose(...ui.center);
    }
    dress(s.time);
    if (ferries) {
      ferries((tick - 1) * DT);
      const evac = departures.filter((t) => t <= s.time).length;
      const label = 'Ferries ' + evac + ' / ' + departures.length;
      if ($('evac').textContent !== label) $('evac').textContent = label;
    }
    receive();
    field.draw(feed, tick, null);
    if (!tour.following) sensors(s, ui);
    if (s.result) finish();
  }

  function frame(now) {
    const dt = Math.min(0.3, Math.max(0, (now - last) / 1000));
    last = now;
    if (tour.active && !tour.following) {
      tour.frame(document.hidden ? 0 : dt);
      field.draw(feed, feed.time(acc / DT), null);
      requestAnimationFrame(frame);
      return;
    }
    if (!document.hidden) elapsed += dt;
    view.tick += dt * 60;
    if (scene === 'orbit' && mission > 1 && !trailer.open) orbit();
    if (scene === 'cut') film();
    if (scene === 'play') battle(dt);
    if (sound) {
      const tick = feed.time(s.result ? 1 : acc / DT);
      sound.update({
        frame: feed.get(Math.floor(tick)),
        tick,
        center: tour.following ? [field.center.x, field.center.z] : ui.center,
        distance: field.distance,
        yaw: field.yaw,
        playing: scene !== 'end' && !paused && !$('screen').open,
        view: docked ? view : null,
        speed: speed / 3,
        replay: feed,
        selected: ui.ids[0],
        dual: false,
      });
    }
    if (scene !== 'end') requestAnimationFrame(frame);
    else sound?.dispose();
  }
  status.status = () => ({
    scene,
    mission,
    closing: !!closing,
    shot: scene === 'cut' ? currentLine : null,
    tick: s.tick,
    time: s.time,
    result: s.result,
    paused,
    speed,
    wave: s.wave,
    choice: s.choice,
    selected: ui.ids,
    center: ui.center,
    minerals: s.minerals,
    gas: s.gas,
    tier: s.tier,
    visible: field.screen.size,
    models: field.roster.length,
    visuals: field.world.stats(),
    tour: tour.status(),
  });
  const flightNumber = new URLSearchParams(location.search).get('tour');
  if (flightNumber) tour.enter((Number(flightNumber) || 1) - 1, true);
  frame(performance.now());
  $('explore').disabled = false;
  status.ready = true;
  $('launch').disabled = false;
  $('launch').firstElementChild.textContent = saved ? 'New mission' : 'Begin mission';
  if (saved) {
    $('resume').textContent = 'Resume  ·  ' + clock(saved.time);
    $('resume').hidden = false;
    $('launch').className = '';
  }
  $('launch').onclick = () => {
    if (!saved) return launch(false);
    dialog(
      heading,
      'Start over?',
      '<p>Beginning a new mission will replace your checkpoint at ' + clock(saved.time) + '.</p>',
      [
        [
          'Resume',
          () => {
            close();
            launch(true);
          },
        ],
        [
          'Start over',
          () => {
            close();
            launch(false);
          },
        ],
      ],
    );
  };
  $('resume').onclick = () => launch(true);
  if (mission === 1 || ledger.cleared[mission]) {
    $('opening').hidden = false;
    $('opening').onclick = () => {
      screening = true;
      $('intro').hidden = true;
      audio(true);
      beginFilm(false);
    };
  }
  if (mission % 6 === 0 && ledger.cleared[mission]) {
    $('epilogue').hidden = false;
    $('epilogue').onclick = () => {
      s.result = 'victory';
      replaying = true;
      const flight = ledger.endings[mission] ?? ledger.cleared;
      s.history = historyFor({ cleared: flight }, mission);
      s.choice = flight[mission];
      report = ledger;
      recorded = true;
      $('intro').hidden = true;
      audio(true);
      beginFilm(true);
    };
  }
}
boot().catch((error) => {
  console.error(error);
  status.error = error.message;
  $('loadError').textContent = 'Could not prepare mission. ' + error.message;
});
