import { catalog, rules } from "./data.mjs";
import { DT, create, step, find, order, supply, quote, placement } from "./sim.mjs";
import { days, campaign, objective, advance } from "./campaign.mjs";
import { skillStatus } from "./skills.mjs";
import { battlefield, clamp } from "./field.mjs";
import { say, mute, silence } from "./voice.mjs";
import { battleAudio } from "./sound.mjs";

const $ = (id) => document.getElementById(id),
  q = new URLSearchParams(location.search);
const day = clamp(parseInt(q.get("day")) || 0, 0, 18),
  large = q.get("host") !== "camp";
const difficulty = ["easy", "normal", "hard"].includes(q.get("level")) ? q.get("level") : "normal";
const s = day
  ? campaign(day, difficulty)
  : create(+(q.get("side") === "1"), {
      tier: large ? 3 : 1,
      large,
      ore: large ? 700 : 300,
      difficulty,
      ai: q.has("watch") ? "both" : true,
    });
s.spectator = s.ai === "both";
const banner = ["Pandavas", "Kauravas"][s.player],
  p = "PK"[s.player],
  mine = (u) => u.side === s.player;
const army = s.armies[s.player],
  canvas = $("field"),
  modal = $("modal"),
  map = $("map");
const view = battlefield(s, canvas, $("signs")),
  look = view.look,
  sound = battleAudio(s);
const selected = new Set(),
  keys = new Set(),
  groups = new Map(),
  colors = ["#68d6ff", "#ff572d"];
const targets = ["move", "attack", "assault", "skill", "ultimate", "build", "gather"];
const name = (code) => catalog[code]?.name ?? (code === "research" ? "Research" : code);
const divine = p + "16",
  ult = p + "17",
  tier = ["", "I", "II", "III"];
const own = () => s.units.filter(mine),
  members = () => [...selected].map((id) => find(s, id)).filter(Boolean);
const clock = (n) => Math.floor(n / 60) + ":" + String(Math.floor(n % 60)).padStart(2, "0");
let pointer,
  hover,
  aim,
  at,
  notice,
  paused = false,
  rate = 1,
  lastHud = "",
  lastMsg = "",
  lastCast = "",
  autoDivine = "",
  lastNow = 0,
  acc = 0,
  wholeArmy = false,
  autoReport,
  ended = false;
let audible = localStorage.getItem("astra.sound") !== "off";
document.documentElement.style.setProperty("--faction", colors[s.player]);
$("army").textContent =
  (day
    ? "Day " + day + " · " + days[day - 1].name + " / "
    : s.spectator
      ? "Battle theater / "
      : "Skirmish / ") + banner;
$("divine").textContent = name(ult) + " · R";
const switchSound = (enable) => {
  audible = enable;
  mute(!enable);
  $("audio").textContent = enable ? "Sound on" : "Sound off";
  localStorage.setItem("astra.sound", enable ? "on" : "off");
};
switchSound(audible);
const unlock = (e) => {
  sound.set(audible);
  if (e.target !== $("audio") && !day && !large) say(s.player ? "kaurava" : "pandava", s.player);
  window.removeEventListener("pointerdown", unlock, true);
  window.removeEventListener("keydown", unlock, true);
};
window.addEventListener("pointerdown", unlock, true);
window.addEventListener("keydown", unlock, true);
$("audio").onclick = () => {
  switchSound(!audible);
  sound.set(audible);
  if (audible) say("start", s.player);
};
function tell(message, time = 3000) {
  clearTimeout(notice);
  $("tip").textContent = message;
  notice = setTimeout(() => {
    $("tip").textContent = aim ? aim.prompt : "";
  }, time);
}
function aimAt(cmd) {
  aim = cmd;
  canvas.classList.toggle("aim", !!aim);
  tell(aim?.prompt || "");
  lastHud = "";
}
function select(list, add = false, armySelection = false) {
  wholeArmy = armySelection;
  if (!add) selected.clear();
  for (const u of list) if (u) selected.add(u.id);
  aimAt(null);
  hud();
}
function focus(list) {
  if (!list.length) return;
  look.x = list.reduce((a, u) => a + u.x, 0) / list.length;
  look.z = list.reduce((a, u) => a + u.z, 0) / list.length;
}
function issue(cmd) {
  if (s.spectator) return tell("Battle theater · Both armies are under AI command.");
  if (ended) return;
  const error = order(s, [...selected], { ...cmd, army: wholeArmy });
  if (error) {
    tell(error);
    if (/ore/i.test(error)) say("ore", s.player);
    else if (/supply/i.test(error)) say("relay", s.player);
    return;
  }
  aimAt(null);
  sound.cue(cmd.type);
  if (["attack", "assault", "move", "hold"].includes(cmd.type))
    say(cmd.type === "assault" ? "attack" : cmd.type, s.player);
  if (cmd.type === "build") tell("Construction ordered · " + (cmd.code || "Resume"));
  if (cmd.type === "train" || cmd.type === "research")
    tell(name(cmd.code || cmd.type) + " added to the queue.");
  hud();
}
function power(strong = false) {
  const u = strong ? own().find((v) => v.code === divine) : members()[0];
  if (!u || u.structure)
    return tell(
      strong
        ? "Summon " + name(divine) + " at the Sanctum in Tier III."
        : "Select a unit with an ability.",
    );
  if (strong) {
    select([u]);
    focus([u]);
  }
  const status = skillStatus(s, u, strong);
  if (status.error) return tell(status.error);
  const type = strong ? "ultimate" : "skill",
    input = status.ability.target.input;
  if (input === "unit" || input === "direction" || input === "point") {
    aimAt({
      type,
      input,
      prompt:
        status.ability.name +
        " · Choose " +
        (input === "unit"
          ? "a unit"
          : input === "direction"
            ? "a direction"
            : "a point on the field") +
        ". Esc cancels.",
    });
  } else issue({ type });
}
function act(cmd, code) {
  const us = own(),
    picked = members();
  if (cmd === "auto") {
    if (s.spectator) return;
    s.autoSkills = !s.autoSkills;
    if (!aim) tell(s.autoSkills
      ? "Auto on · Heroes use Q and R. Select a hero or group for manual control."
      : "Auto off · Select heroes to use Q and R.");
    hud();
  } else if (cmd === "all") select(us.filter((u) => !u.structure && !u.worker), false, true);
  else if (cmd === "heroes") {
    const group = us.filter((u) => u.hero);
    select(group);
    focus(group);
  } else if (cmd === "commander") {
    const hero = us.find((u) => u.code === divine);
    if (!hero) return tell("Summon " + name(divine) + " at the Sanctum in Tier III.");
    select([hero]);
    focus([hero]);
    look.distance = 12;
  } else if (cmd === "base") {
    select([find(s, army.base)]);
    focus(members());
  } else if (cmd === "builder") {
    const workers = us.filter((u) => u.worker);
    if (!workers.length) return tell("Train a builder at the Citadel.");
    const next = workers[(workers.indexOf(picked[0]) + 1) % workers.length];
    select([next]);
    focus([next]);
  } else if (cmd === "focus") {
    focus(picked);
    look.distance = clamp(look.distance, 6, 16);
  } else if (cmd === "skill" || cmd === "divine") power(cmd === "divine");
  else if (cmd === "build") {
    const err = quote(s, code).error;
    if (err) return tell(err);
    aimAt({ type: cmd, code, prompt: "Place the " + code + " on open ground. Esc cancels." });
  } else if (targets.includes(cmd))
    aimAt({
      type: cmd,
      prompt: {
        assault: "Fight on the way to a destination.",
        move: "Select a destination.",
        gather: "Select an ore seam.",
        attack: "Select an enemy.",
      }[cmd],
    });
  else issue({ type: cmd, code });
  if (["heroes", "all"].includes(cmd) && !selected.size)
    tell(
      cmd === "heroes" ? "Train champions at the Sanctum." : "Train troops at a Forge or Stable.",
    );
}
for (const root of [$("quick"), $("actions")])
  root.onclick = (e) => {
    const b = e.target.closest("button");
    if (b) act(b.dataset.cmd, b.dataset.code);
  };
const keyLabel = {
  assault: "A",
  move: "M",
  hold: "H",
  stop: "S",
  skill: "Q",
  divine: "R",
  gather: "G",
};
const tooltips = {
  Relay: "Raise the supply cap.",
  Forge: "Train infantry and archers.",
  Stable: "Train cavalry and elephants.",
  Foundry: "Build air defenses and artillery.",
  Dock: "Build aircraft and airships.",
  Sanctum: "Summon your champions.",
};
function hud() {
  const supplies = supply(s),
    picked = members(),
    u = picked[0];
  for (const id of selected) if (!find(s, id)) selected.delete(id);
  const label = objective(s);
  if (label !== lastMsg) {
    $("objective").textContent = lastMsg = label;
  }
  $("supply").innerHTML =
    "<span>" +
    clock(s.time) +
    "</span>" +
    Math.floor(army.ore) +
    " <span>ore</span>" +
    supplies.used +
    "/" +
    supplies.cap +
    " <span>supply</span>Tier " +
    tier[army.tier];
  $("divine").style.opacity =
    army.charge && army.ore >= 300 && own().some((a) => a.code === divine) ? "1" : ".62";
  $("auto").hidden = s.spectator;
  $("auto").textContent = s.autoSkills ? "Auto on" : "Auto off";
  $("auto").setAttribute("aria-pressed", String(s.autoSkills));
  const buttons = [];
  const button = (cmd, title, sub = "", code = "", tip = "", dim = false) => {
    buttons.push(
      `<button data-cmd="${cmd}" data-code="${code}" title="${tip.replaceAll('"', "&quot;")}" class="${dim ? "costly" : ""} ${aim?.type === cmd && (!code || aim.code === code) ? "chosen" : ""}">${title}<small>${sub || keyLabel[cmd] || ""}</small></button>`,
    );
  };
  const offer = (cmd, code, title) => {
    const info = quote(s, code);
    button(
      cmd,
      title || name(code),
      info.cost + " ore · " + info.time + "s",
      code,
      info.error || catalog[code]?.tactic || tooltips[code] || "",
      !!info.error,
    );
  };
  let panel = "<div><b>Field command</b><span>Click a unit or drag a selection.</span></div>";
  if (u) {
    const count = picked.length,
      job = u.building || u.queue[0];
    const status = job
      ? (u.building ? "Building" : name(job.code)) +
        " · " +
        Math.ceil(job.remaining) +
        "s" +
        (u.queue.length > 1 ? " +" + (u.queue.length - 1) : "")
      : u.worker
        ? "Carrying " + Math.floor(u.cargo || 0) + " ore"
        : u.hero && !wholeArmy && s.autoSkills
          ? "Manual control"
          : catalog[u.code]?.role || "";
    const group = count > 1 ? count + " units" : name(u.form || u.code);
    panel =
      (u.structure ? "" : '<img src="art/' + (u.form || u.code) + '-thumb.webp" alt="">') +
      `<div><b>${group}</b><span>${count > 1 ? "Lead · " + name(u.code) : Math.ceil(u.hp) + " / " + u.max + " HP"}</span><em>${status}</em></div>`;
    if (u.structure) {
      if (!u.building) {
        for (const entry of Object.values(catalog))
          if (entry.id.startsWith(p) && entry.base?.building === u.code) offer("train", entry.id);
        if (u.code === "Citadel" && army.tier < 3)
          offer("research", "research", "Tier " + tier[army.tier + 1]);
        if (u.queue.length) button("cancel", "Cancel last", "Refund");
        if (u.code === "Relay")
          panel = "<div><b>Relay</b><span>Expands your supply capacity.</span></div>";
      }
    } else {
      if (u.worker) {
        button("gather", "Mine");
        for (const code of Object.keys(rules.economy.buildings))
          if (code !== "Citadel") offer("build", code);
      } else {
        button("assault", "Attack move");
        button("attack", "Target");
        button("hold", "Hold");
      }
      button("move", "Move");
      button("stop", "Stop");
      const status = skillStatus(s, u);
      if (u.ultimate || status.active) button("cancelSkill", "End power");
      else if (status.ability?.kind !== "passive")
        button(
          "skill",
          status.ability.name,
          status.remaining > 0 ? Math.ceil(status.remaining) + "s" : "Q",
          "",
          status.ability.card_text || "",
          !!status.error,
        );
    }
  }
  if (s.spectator) {
    panel = "<div><b>Battle theater</b><span>Follow the two armies.</span></div>";
    buttons.length = 0;
  }
  const signature = panel + buttons.join("");
  if (signature !== lastHud) {
    $("selection").innerHTML = panel;
    $("actions").innerHTML = buttons.join("");
    lastHud = signature;
  }
}
function target(pos, u, right = false, append = false) {
  if (aim) {
    const { type, code, input } = aim;
    if (type === "attack" || type === "gather" || input === "unit") {
      if (!u) return tell("Choose a target.");
      issue({ type, target: u.id, append });
    } else issue({ type, code, ...pos, append });
    return;
  }
  if (right) {
    if (u?.ore) return issue({ type: "gather", target: u.id });
    if (u && !mine(u)) return issue({ type: "attack", target: u.id });
    if (u?.building && members().some((a) => a.worker))
      return issue({ type: "build", target: u.id });
    issue({ type: "move", ...pos, append });
  } else if (u && !u.ore && mine(u)) select([u], append);
  else if (u?.ore) tell("Select a builder and right-click this seam, or tap Mine.");
  else if (u) tell(name(u.code) + " · " + Math.ceil(u.hp) + " HP");
  else select([]);
}
canvas.oncontextmenu = (e) => e.preventDefault();
canvas.onpointerdown = (e) => {
  canvas.setPointerCapture(e.pointerId);
  pointer = {
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    button: e.button,
    pan:
      e.button === 1 ||
      e.altKey ||
      (e.pointerType === "touch" && !aim && !view.pick(e.clientX, e.clientY)),
  };
};
canvas.onpointermove = (e) => {
  at = view.map(e.clientX, e.clientY);
  hover = view.pick(e.clientX, e.clientY);
  if (pointer) {
    if (pointer.pan) {
      const start = view.map(e.clientX - e.movementX, e.clientY - e.movementY);
      look.x = clamp(look.x + start.x - at.x, 0, 64);
      look.z = clamp(look.z + start.z - at.z, 0, 64);
    }
    pointer.endX = e.clientX;
    pointer.endY = e.clientY;
    pointer.drag = Math.hypot(e.clientX - pointer.x, e.clientY - pointer.y) > 6;
    pointer.box = pointer.drag && !pointer.pan && !pointer.button && !aim;
  }
};
canvas.onpointercancel = () => (pointer = null);
canvas.onpointerup = (e) => {
  if (!pointer) return;
  const a = pointer;
  pointer = null;
  if (a.box) {
    const list = view.shown
      .filter(
        (v) => mine(v.u) && (v.x - a.x) * (v.x - a.endX) <= 0 && (v.y - a.y) * (v.y - a.endY) <= 0,
      )
      .map((v) => v.u);
    const troops = list.filter((u) => !u.structure && !u.worker),
      mobile = list.filter((u) => !u.structure);
    select(troops.length ? troops : mobile.length ? mobile : list, e.shiftKey);
  } else if (!a.pan || !a.drag) {
    if (a.button === 2 && aim) return aimAt(null);
    const picked = view.pick(e.clientX, e.clientY);
    const touchOrder = e.pointerType === "touch" && picked && !mine(picked) && selected.size;
    target(view.map(e.clientX, e.clientY), picked, a.button === 2 || touchOrder, e.shiftKey);
  }
};
canvas.ondblclick = (e) => {
  const u = view.pick(e.clientX, e.clientY);
  if (u && mine(u)) select(own().filter((v) => v.code === u.code));
};
canvas.onwheel = (e) => {
  e.preventDefault();
  if (e.shiftKey) look.tilt = clamp(look.tilt + e.deltaY * 0.002, 0.4, 1.36);
  else look.distance = clamp(look.distance * Math.exp(e.deltaY * 0.0015), 3, 63);
};
map.oncontextmenu = (e) => e.preventDefault();
function mapOrder(e) {
  const b = map.getBoundingClientRect(),
    x = clamp((e.clientX - b.x) / b.width) * 64,
    z = clamp((e.clientY - b.y) / b.height) * 64;
  if (aim || e.button === 2) return target({ x, z }, null, true, e.shiftKey);
  Object.assign(look, { x, z });
}
map.onpointerdown = mapOrder;
map.onpointermove = (e) => {
  if (e.buttons === 1 && !aim) mapOrder(e);
};
function drawMap() {
  const g = map.getContext("2d");
  g.setTransform(4.5, 0, 0, 4.5, 0, 0);
  g.fillStyle = "#1f1717";
  g.fillRect(0, 0, 64, 64);
  const dot = (x, z, r, col) => {
    g.fillStyle = col;
    g.beginPath();
    g.arc(x, z, r, 0, Math.PI * 2);
    g.fill();
  };
  for (const u of own()) dot(u.x, u.z, u.structure ? 10 : 9, "#524236");
  for (const n of s.nodes) dot(n.x, n.z, 0.85, "#ffe086");
  for (const a of s.armies) {
    const u = find(s, a.base);
    if (u) {
      g.strokeStyle = colors[u.side];
      g.lineWidth = 0.5;
      g.strokeRect(u.x - 1.8, u.z - 1.8, 3.6, 3.6);
    }
  }
  for (const u of s.units)
    if (view.always(u))
      dot(
        u.x,
        u.z,
        u.hero || u.structure ? 1.2 : 0.73,
        selected.has(u.id) ? "#fff" : colors[u.side],
      );
  for (const m of s.campaign?.markers ?? [])
    if (!m.done) {
      g.strokeStyle = "#ffe286";
      g.beginPath();
      g.arc(m.x, m.z, m.radius, 0, Math.PI * 2);
      g.stroke();
    }
  for (const fx of s.skillFX)
    if (fx.phase === "zone" && fx.code === "K17") {
      g.strokeStyle = "#ffdf67";
      g.lineWidth = 0.65;
      for (const r of [fx.innerRadius, fx.radius]) {
        g.beginPath();
        g.arc(fx.x, fx.z, r, 0, Math.PI * 2);
        g.stroke();
      }
    }
  g.strokeStyle = "#faf7e7";
  g.lineWidth = 0.4;
  g.beginPath();
  for (const [x, y] of [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ]) {
    const p = view.map(innerWidth * x, innerHeight * y);
    g.lineTo(p.x, p.z);
  }
  g.closePath();
  g.stroke();
}
function pause(flag) {
  paused = flag;
  $("pause").textContent = flag ? "Resume" : "Pause";
}
$("pause").onclick = () => pause(!paused);
$("pace").onclick = () => {
  rate = rate === 1 ? 2 : rate === 2 ? 0.5 : 1;
  $("pace").textContent = rate + "×";
};
const menu = () => {
  const cleared = ended && day && s.winner === s.player;
  const final = cleared && day === 18;
  $("heading").textContent = $("army").textContent;
  $("title").textContent = ended
    ? final
      ? "The war is over"
      : s.winner === -1
        ? "Stalemate"
        : s.winner === s.player
          ? "Victory"
          : "Defeat"
    : "Field orders";
  $("story").textContent = ended
    ? (final
        ? "For the first time, no conch sounded. A few soldiers from both armies are coming home. Now we have to build them a city."
        : s.campaign?.result || "The Citadel has fallen.") +
      "  ·  " +
      clock(s.time) +
      "  ·  " +
      army.kills +
      (army.kills === 1 ? " kill" : " kills")
    : "Drag to select. Right-click to move, mine or attack. A advances while fighting. Auto lets heroes use Q and R, including the 300 ore divine weapon. P toggles Auto. Select a hero or group for manual control. X selects the army and releases individual control. Arrow keys and the minimap pan. Scroll to zoom, Shift-scroll to tilt. Ctrl + number saves a group.";
  $("links").innerHTML =
    (!ended ? '<button class="gold" id="resume">Resume</button>' : "") +
    (cleared && !final
      ? '<a class="gold" href="./?day=' + (day + 1) + '">Day ' + (day + 1) + " ›</a>"
      : "") +
    '<button id="retry">Restart</button>' +
    (day ? '<a href="./?day=' + day + '">Campaign</a>' : "") +
    '<a href="./">War room</a>';
  $("retry").onclick = () => location.reload();
  if (!ended) $("resume").onclick = () => modal.close();
  if (!modal.open) modal.showModal();
};
$("menu").onclick = menu;
modal.oncancel = (e) => {
  if (ended) e.preventDefault();
};
window.onkeydown = (e) => {
  const key = e.key.toLowerCase();
  if (modal.open || e.metaKey || e.repeat) return;
  keys.add(key);
  if (key === "escape") {
    if (aim) aimAt(null);
    else menu();
    return;
  }
  if (key === " ") {
    e.preventDefault();
    pause(!paused);
    return;
  }
  if (/^[0-9]$/.test(key)) {
    if (e.ctrlKey) {
      e.preventDefault();
      groups.set(key, [...selected]);
    } else if (groups.has(key)) select(groups.get(key).map((id) => find(s, id)));
    return;
  }
  const cmd = {
    a: "assault",
    m: "move",
    h: "hold",
    s: "stop",
    q: "skill",
    p: "auto",
    r: "divine",
    e: "commander",
    g: "gather",
    b: "base",
    f: "focus",
    x: "all",
  }[key];
  if (cmd && !e.ctrlKey) act(cmd);
};
window.onkeyup = (e) => keys.delete(e.key.toLowerCase());
window.onblur = () => {
  keys.clear();
  pointer = null;
};
function tick() {
  step(s, {
    selected: wholeArmy && !aim ? null : selected,
    placing: aim?.type === "build" ? aim.code : null,
  });
  advance(s);
  view.tick();
  sound.tick(s, view.camera);
  for (const event of s.events) {
    if (event.type === "wave") tell("Enemy force approaching · " + event.count + " troops");
    if (event.side !== s.player) continue;
    if (event.type === "autoCast") {
      if (event.ability === ult) autoDivine = ult + s.time;
      else autoReport = {
        text: "Auto · " + name(event.code) + " · " + catalog[event.ability].ability.name,
        until: s.time + 1.75,
      };
    }
    if (event.type === "tier") say("tier" + event.tier, s.player);
    if (event.type === "underAttack")
      say(event.code === "Citadel" ? "citadel" : "danger", s.player);
    if (event.type === "spawn" && catalog[event.code]?.base?.tag === "X") say("hero", s.player);
  }
  const fx =
    s.skillFX.find((a) => a.phase === "zone" && a.code === "K17") ||
    s.skillFX.find((a) => a.phase === "zone" && a.code === "P17");
  if (fx) {
    const key = fx.code + fx.start;
    if (lastCast !== key) {
      if (fx.code !== "K17" || fx.side !== s.player)
        say(fx.code === "K17" ? "warning" : "vishva", s.player);
      lastCast = key;
    }
    $("cast").textContent =
      (autoDivine === key ? "Auto · " : "") + name(fx.code) + " · " +
      Math.max(0, fx.end - s.time).toFixed(1) + "s";
  } else $("cast").textContent = autoReport?.until > s.time ? autoReport.text : "";
  if (s.winner != null) {
    ended = true;
    silence();
    if (day && s.winner === s.player) {
      localStorage.setItem("astra.day." + day, "won");
      localStorage.setItem(
        "astra.cleared",
        String(Math.max(day, Number(localStorage.getItem("astra.cleared") || 0))),
      );
    }
    say(s.winner === s.player ? (day === 18 ? "ending" : "victory") : "defeat", s.player);
    hud();
    menu();
  }
}
let nextUI = 0;
function frame(ms) {
  const dt = clamp((ms - lastNow) / 1000, 0, 0.18);
  lastNow = ms;
  const active = !ended && !modal.open && !paused && !document.hidden;
  if (active) {
    acc += dt * rate;
    while (acc >= DT && !ended) {
      tick();
      acc -= DT;
    }
  }
  const stride = dt * look.distance * 0.68;
  look.x = clamp(look.x + stride * (keys.has("arrowright") - keys.has("arrowleft")), 0, 64);
  look.z = clamp(look.z + stride * (keys.has("arrowdown") - keys.has("arrowup")), 0, 64);
  const ghost =
    aim && at && aim.type === "build"
      ? {
          ...at,
          r: aim.code === "Relay" ? 0.82 : 1.15,
          error: placement(s, aim.code, at.x, at.z),
          name: aim.code,
        }
      : aim?.type === "ultimate" && at
        ? { ...at, r: 6, name: "Brahmastra" }
        : null;
  view.frame(
    Math.max(0, s.time + acc - DT),
    Math.min(1, acc / DT),
    selected,
    pointer,
    hover,
    ghost,
  );
  sound.frame(s, view.camera, active, rate);
  if (ms >= nextUI) {
    hud();
    drawMap();
    nextUI = ms + 120;
  }
  requestAnimationFrame(frame);
}
if (day) Object.assign(look, { x: 14, z: 47, distance: 25 });
if (large && !day) Object.assign(look, { x: 15, z: 49, distance: 24 });
if (day || large) act("all");
else select([find(s, army.base)]);
tell(
  s.spectator
    ? "Battle theater · AI versus AI"
    : day
      ? days[day - 1].objective
      : large
        ? matchMedia("(pointer:coarse)").matches
          ? "Choose Army, tap Attack move, then tap the map."
          : "Right-click to march. Press A, then click to fight along the way."
        : "Select a builder and place a Forge to train soldiers.",
  5200,
);
frame(performance.now());
$("loading").remove();
