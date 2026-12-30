import { say, mute, silence } from "./voice.mjs";
const $ = (id) => document.getElementById(id);
const main = $("screen"),
  q = new URLSearchParams(location.search);
const icon = [
  "M6 35V7h26l-5 6 5 7H6m7-6h10M4 36h6M6 7V4",
  "M7 6l5 1 18 19-4 4L7 12zM22 31l10-10M28 28l7 7M33 6l-5 1-6 7 4 4 7-6zM16 23l-6 4 4 4 5-6M8 21l10 10m-6-3-7 7",
  "M14 34h12V18l-6-8-6 8zM8 34V13l-4 7v10l4 4m24 0V13l4 7v10l-4 4M14 21h12M20 3v5M12 6l2 4M28 6l-2 4",
  "M6 13Q7 5 20 4q13 1 14 9l-2 16-8 6V21l6-4-10 2-10-2 6 4v14l-8-6ZM20 4v9",
];
const names = ["Pandavas", "Kauravas"];
let side = +(q.get("side") === "1"),
  difficulty =
    ["easy", "normal", "hard"].find((k) => k === localStorage.getItem("astra.level")) || "normal",
  muster = "host",
  cinema = 0;
let sound = localStorage.getItem("astra.sound") !== "off";
const refreshSound = () => {
  mute(!sound);
  $("sound").classList.toggle("off", !sound);
  $("sound").setAttribute("aria-pressed", String(sound));
};
refreshSound();
$("sound").onclick = () => {
  sound = !sound;
  localStorage.setItem("astra.sound", sound ? "on" : "off");
  refreshSound();
  if (sound) say("start", side);
};
$("full").onclick = () =>
  document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen?.();
$("help").onclick = () => {
  $("page").innerHTML =
    `<small>Field manual</small><h2>Command the host</h2>
  <p><b>Auto</b> starts on. Heroes use skills and divine weapons on their own. Select a hero to take control, or press <b>P</b> to toggle Auto for everyone. Select <b>Army</b> to release the heroes once their orders finish.</p>
  <p><b>Grand Battle</b> · Charge sends the selected troops forward. Press <b>F</b> for the whole army. Use <b>[ ]</b> to change hero pages. Choose a portrait or press <b>7, 8, 9 or 0</b>. Use <b>Y</b> for the repeatable skill and <b>R</b> for the hero’s one divine cast. Use <b>U</b> to challenge an armed rival. Auto waits during duels. <b>J</b> lets Cinema direct both armies.</p>
  <p><b>Campaign and skirmish</b> · Drag to select or press <b>X</b> for the army. Right-click to move or strike. Press <b>A</b> then click to fight along the way. Tap an action first on touchscreens. Use <b>Q</b> for a skill. The divine weapon costs 300 ore. Auto keeps at least 100 ore for construction.</p>
  <p>Send builders to ore. Build a Forge for foot soldiers and a Relay for supplies. Research tiers in the Citadel. At the Sanctum choose your champion. Tier III unlocks Krishna or Ashwatthama and a single divine weapon.</p>
  <p><b>Arrows</b> pan · <b>Wheel</b> zoom · <b>Space</b> pause · <b>Esc</b> cancel an order. Audio is in Hindi with English captions.</p>`;
  document.querySelector("dialog").showModal();
};
$("home").onclick = () => location.assign("./");
$("rays").innerHTML = Array.from(
  { length: 16 },
  (_, i) => '<use href="#ray" transform="rotate(' + i * 22.5 + ')"/>',
).join("");
const sky = $("cinders"),
  ctx = sky.getContext("2d");
const embers = Array.from({ length: 88 }, () => [
  Math.random(),
  Math.random(),
  Math.random() * 1.5 + 0.33,
]);
function sparks(t) {
  if (document.body.className) return;
  if (sky.width !== innerWidth || sky.height !== innerHeight) {
    sky.width = innerWidth;
    sky.height = innerHeight;
  }
  ctx.clearRect(0, 0, sky.width, sky.height);
  for (const [x, y, r] of embers) {
    const f = (y + t * 0.000044 * r) % 1;
    ctx.fillStyle = "rgba(255,185,95," + 0.82 * Math.sin(Math.PI * f) + ")";
    ctx.fillRect(
      x * sky.width + Math.sin(5 * f + y * 27) * 26,
      (1 - f * 0.63) * sky.height,
      r,
      1.5 * r,
    );
  }
  requestAnimationFrame(sparks);
}
function home() {
  silence();
  document.body.className = "";
  main.innerHTML = `<div class="hero"><div class="eyebrow"><i></i>The Astra War<i></i></div>
  <h1>Kurukshetra</h1></div>
  <section id="modes">${["Campaign", "Skirmish", "Grand Battle", "Armory"]
    .map(
      (name, i) => `
    <button data-mode="${i}"><svg viewBox="0 0 40 40"><path d="${icon[i]}"/></svg><span>${name}<small>${["The eighteen days", "Build & conquer", "150,000 troops", "Explore the units"][i]}</small></span></button>`,
    )
    .join("")}</section>`;
  main
    .querySelectorAll("[data-mode]")
    .forEach(
      (el, i) =>
        (el.onclick = () =>
          [chapters, () => choose(false), () => choose(true), () => location.assign("armory.html")][
            i
          ]()),
    );
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) requestAnimationFrame(sparks);
}
const back = '<button class="back" id="back">‹ &nbsp; War room</button>';
function choose(grand) {
  document.body.className = "choose";
  main.innerHTML = `<section class="panel">${back}<small>${grand ? "Grand Battle &nbsp; / &nbsp; 150,000 troops" : "Skirmish"}</small>
  <h2>Choose your army</h2><div class="sides">${names.map((name, i) => `<button class="side ${i === side ? "selected" : ""}" data-i="${i}" style="background-image:linear-gradient(0deg,#090a0f 1%,transparent 62%),url('./art/${name}.webp')"><span>${name}</span><small>${i ? "Ashwatthama · Brahmastra" : "Krishna · Vishvarupa"}</small></button>`).join("")}</div>
  <div class="switches">${grand ? '<button data-view="0">Command</button><button data-view="1">Cinema</button><button data-view="2">Arjuna vs Karna</button>' : '<button data-host="host">Full armies</button><button data-host="camp">Build from scratch</button><span>·</span>' + ["easy", "normal", "hard"].map((v) => '<button data-level="' + v + '">' + v + "</button>").join("")}</div>
  <p id="desc"></p><button id="play" class="gold">${grand ? "Deploy 75,000 troops" : "Begin skirmish"} &nbsp; ❯</button>${grand ? '<a class="replay" id="watch" href="./grand-battle.mp4">Watch all 24 heroes ▸</a>' : '<a class="replay" id="watch">Watch AI battle</a>'}</section>`;
  $("back").onclick = home;
  function set() {
    for (const el of main.querySelectorAll("[data-i],[data-level],[data-view],[data-host]")) {
      const d = el.dataset;
      el.classList.toggle(
        "selected",
        d.i == side || d.level === difficulty || d.view == Number(cinema) || d.host === muster,
      );
      el.onclick = () => {
        if (d.i != null) {
          side = +d.i;
          silence();
          if (!grand) say(side ? "kaurava" : "pandava", side);
        }
        if (d.level) difficulty = d.level;
        if (d.view) cinema = +d.view;
        if (d.host) muster = d.host;
        set();
      };
    }
    if (!grand)
      $("watch").href =
        "battle.html?watch=1&side=" + side + "&level=" + difficulty + "&host=" + muster;
    if (grand) {
      $("watch").href = cinema === 2 ? "./duel.mp4" : "./grand-battle.mp4";
      $("watch").textContent = cinema === 2 ? "Watch the recorded duel ▸" : "Watch all 24 heroes ▸";
      $("play").textContent = (cinema === 2 ? "Start live duel" : cinema ? "Watch live battle" : "Deploy 75,000 troops") + "  ❯";
    }
    $("desc").textContent = grand
      ? cinema === 2
        ? "The archers meet between two armies. Tap Command or press J to take over."
        : cinema
        ? "Follow 24 heroes as both armies charge. Tap Command or press J to take over."
        : side
          ? "Lead Karna, Drona and ten other heroes. Tap Duel or press U to challenge a rival."
          : "Lead Arjuna, Abhimanyu and ten other heroes. Tap Duel or press U to challenge a rival."
      : muster === "camp"
        ? "Start with six builders and a Citadel."
        : "Start with both bases at Tier III and your champions in the field.";
  }
  set();
  $("play").onclick = () =>
    location.assign(
      grand
        ? "grand/?side=" + side + "&cinema=" + Number(!!cinema) + (cinema === 2 ? "&duel=1" : "")
        : "battle.html?side=" + side + "&level=" + difficulty + "&host=" + muster,
    );
}
async function chapters(
  day = Math.min(18, Number(localStorage.getItem("astra.cleared") || 0) + 1),
  play = true,
) {
  document.body.className = "chapters";
  const { days } = await import("./campaign.mjs");
  const d = days[day - 1];
  side = d.side;
  main.innerHTML = `<div class="cover" style="background-image:url('art/${d.hero}.webp')"></div>
  <section class="campaign">${back}<small>Day ${day} of 18 &nbsp; / &nbsp; ${names[side]}</small><h2>${d.name}</h2>
  <p>${d.brief}</p><strong>${d.objective}</strong>
  <div id="days">${days.map((a, i) => `<button class="${i + 1 === day ? "selected" : ""} ${localStorage.getItem("astra.day." + (i + 1)) ? "won" : ""}" title="${a.name}">${i + 1}</button>`).join("")}</div>
  <div class="levels"><span>Difficulty</span>${["easy", "normal", "hard"].map((v) => '<button data-level="' + v + '" aria-pressed="' + (difficulty === v) + '">' + v + "</button>").join("")}</div>
  <button class="gold" id="play">Enter battle &nbsp; ❯</button> <button class="replay" id="replay">↺ &nbsp; Listen</button></section>`;
  $("back").onclick = home;
  main.querySelectorAll("#days button").forEach((el, i) => (el.onclick = () => chapters(i + 1)));
  main.querySelectorAll("[data-level]").forEach(
    (btn) =>
      (btn.onclick = () => {
        difficulty = btn.dataset.level;
        localStorage.setItem("astra.level", difficulty);
        for (const b of main.querySelectorAll("[data-level]"))
          b.setAttribute("aria-pressed", b === btn);
      }),
  );
  $("play").onclick = () => location.assign("battle.html?day=" + day + "&level=" + difficulty);
  $("replay").onclick = () => say("day" + day, side, true);
  if (play) $("replay").click();
}
if (q.has("day")) chapters(Math.min(18, Math.max(1, +q.get("day") || 1)), false);
else if (q.has("grand")) choose(true);
else if (q.has("skirmish")) choose(false);
else home();
