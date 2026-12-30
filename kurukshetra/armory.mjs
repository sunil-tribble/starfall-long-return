import { catalog } from "./data.mjs";
import { champions, byId } from "./grand/champions.mjs";
import { powerSpec } from "./grand/power-rules.mjs";
import { model } from "./models/index.mjs";
import { ease } from "./models/armor-casts.mjs";
import { light, shade } from "./light.mjs";
const T = THREE,
  $ = (id) => document.getElementById(id),
  canvas = $("view");
const { scene, renderer, camera } = light(canvas, true);
const fill = new T.DirectionalLight(0xffdfcc, 0);
scene.add(fill, fill.target);
const floor = new T.Mesh(
  new T.PlaneGeometry(70, 70),
  new T.MeshStandardMaterial({ color: 0x202229, roughness: 0.52, metalness: 0.49 }),
);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);
const wells = new T.Mesh(
  new T.PlaneGeometry(1.3, 1.1),
  new T.MeshBasicMaterial({
    map: shade(),
    transparent: true,
    depthWrite: false,
    color: 0x030204,
    opacity: 0.88,
  }),
);
wells.rotation.x = -Math.PI / 2;
wells.position.y = 0.002;
scene.add(wells);
const rings = new T.Group();
const brass = new T.MeshStandardMaterial({ color: 0xc18b4f, roughness: 0.58, metalness: 0.93 });
for (const r of [0.56, 0.575, 0.65, 0.98, 1.02, 1.4, 2.5]) {
  const m = new T.Mesh(new T.RingGeometry(r, r + 0.003, 196), brass);
  m.rotation.x = -Math.PI / 2;
  rings.add(m);
}
for (let i = 0; i < 72; i++) {
  const m = new T.Mesh(new T.PlaneGeometry(0.002, i % 6 ? 0.028 : 0.079), brass),
    a = (i / 72) * 2 * Math.PI;
  m.rotation.order = "YXZ";
  m.rotation.set(-Math.PI / 2, a, 0);
  m.position.set(0.614 * Math.sin(a), 0.001, 0.614 * Math.cos(a));
  rings.add(m);
}
rings.position.y = 0.003;
scene.add(rings);
const query = new URLSearchParams(location.search);
const requested = query.get("unit");
const skirmish = ["P", "K"].map((prefix) =>
  Object.values(catalog).filter((u) => u.id.startsWith(prefix)),
);
const selected = Object.hasOwn(byId, requested) || Object.hasOwn(catalog, requested) ? requested : "P09";
const armies = [...document.querySelectorAll(".tabs button")];
const rosters = [...document.querySelectorAll("[data-roster]")];
const motions = [...document.querySelectorAll("[data-pose]")];
const portraits = $("units");
const center = new T.Vector3(), scale = new T.Vector3();
// Each drawn bow has a different cant. Look past the string on the
// draw-hand side unless a shield or crested pauldron fills that view.
const portraitView = {
  P03: .385, K03: .379, P04: .821, K04: .791, P09: -.999, K09: -.999,
  P13: -.43, K13: -.43, K15: -.88, P18: -.68, P22: -.91, P24: -.57,
  K18: .36, K23: -.86, K25: -.86,
};
let grand = query.get("roster") === "grand" || !catalog[selected];
let side = selected.startsWith("K") ? 1 : 0;
const choices = { grand: byId[selected]?.slot ?? 0, skirmish: catalog[selected] ? +selected.slice(1) - 1 : 8 };
const roster = () => grand ? champions[side] : skirmish[side];
const mode = () => grand ? "grand" : "skirmish";

let current, unit, pose = 0, ang, el, dist, air, auto = true, closeup = query.get("portrait") === "1";
let prev = 0, started = 0;
function pressed(button, active) {
  button.classList.toggle("selected", active);
  button.setAttribute("aria-pressed", active);
}
function perform(next) {
  pose = next;
  started = performance.now() / 1000;
  for (const node of motions) pressed(node, Number(node.dataset.pose) === pose);
}
function details(open) {
  $("armory").classList.toggle("open", open);
  $("details").setAttribute("aria-expanded", open);
  $("details").textContent = open ? "Close" : "Details";
}

function power(unit, regular) {
  const spec = powerSpec(unit.side, unit.slot, regular);
  const timing = regular ? spec.cooldown + "s cooldown" : "Once per battle";
  return `<div class="power"><kbd>${regular ? "Y" : "R"}</kbd><b>${spec.name}</b>
    <small>${timing}</small></div><p>${spec.description}</p>`;
}
function describe(u) {
  $("name").textContent = u.name;
  $("name").classList.toggle("long", u.name.length > 11);
  $("role").textContent = u.role;
  const b = u.base;
  let text = "";
  if (b) {
    const stats = ["hp", "armor", "speed", grand ? "dmg" : "cost"];
    text = `<p>${b.weapon}${grand ? "" : ` &nbsp; · &nbsp; ${b.building} &nbsp; · &nbsp; Tier ${b.tier}`}</p>
      <div id="stats">${stats.map((key) =>
        `<span>${b[key]}<small>${key === "dmg" ? "Damage" : key}</small></span>`).join("")}</div>`;
  }
  $("sheet").innerHTML = text + (grand
    ? power(u, true) + power(u, false)
    : `<b>${b ? u.ability?.name || u.role : "R · 300 ore · Once per army"}</b>
       <p>${u.ability?.card_text || u.effect || u.tactic}</p><p>${u.counter || ""}</p>`);
  $("armory").scrollTop = 0;
}

function frame() {
  const width = innerWidth, height = innerHeight;
  const sidebar = width > 850 && height > 620;
  const left = sidebar ? width * .33 : height <= 485 ? width * .18 : 0;
  const top = !sidebar && height > 485
    ? $("name").getBoundingClientRect().bottom
    : document.querySelector("header").getBoundingClientRect().bottom;
  const bottom = $("bar").getBoundingClientRect().top;
  const focal = .5 * height / Math.tan(T.MathUtils.degToRad(camera.fov) / 2);
  const fit = (w, h) => focal * Math.max(w / (width - left), h / (bottom - top));
  camera.setViewOffset(width, height, -left / 2, (height - top - bottom) / 2, width, height);
  const bow = byId[unit.id]?.weapon === "bow";
  if (closeup) {
    // Weapon reach changes the normalized size of the whole figure. Use the
    // same chin joint and head-length scale as the Grand Battle portraits.
    const head = current.userData.sockets.head;
    dist = fit(1.61, 2.55) * head.getWorldScale(scale).y;
    ang = portraitView[unit.id] ?? -.36;
    el = unit.id.endsWith("04") ? .129 : unit.id.endsWith("09") ? .065 : unit.id.endsWith("03") ? .052 : bow ? .021 : -.095;
  } else {
    const v = current.userData.size;
    ang = bow || [3, 4, 15].includes(+unit.id.slice(1)) ? -.88 : .54;
    el = air ? .36 : .13;
    const span = Math.max(v.x, v.z) * (unit.base?.air ? 1.24 : 1.08);
    dist = fit(span, Math.max(.57, v.y + .16 * v.z) * 1.1);
  }
  auto = !closeup;
  pressed($("portrait"), closeup);
  $("portrait").textContent = closeup ? "Full view" : "Portrait";
  const search = "?unit=" + unit.id + (grand ? "&roster=grand" : "") + (closeup ? "&portrait=1" : "");
  if (location.search !== search) history.replaceState(null, "", search);
}
function inspect(index) {
  choices[mode()] = index;
  unit = roster()[index];
  if (current?.name !== unit.id) {
    if (current) {
      scene.remove(current);
      current.traverse((o) => {
        if (o.isMesh) o.geometry.dispose();
      });
    }
    air = unit.base?.air || unit.id === "K17" ? .24 : 0;
    current = model(unit.id, 2);
    current.position.y = air;
    scene.add(current);
    let tris = 0;
    current.traverse((o) => {
      if (o.isMesh) tris += (o.geometry.index || o.geometry.attributes.position).count / 3;
    });
    $("tris").textContent = Math.round(tris).toLocaleString("en-US") + " triangles";
  }
  const hero = !!byId[unit.id], portrait = !!current.userData.sockets?.head;
  if (!portrait) closeup = false;
  $("cast").hidden = !hero;
  $("portrait").hidden = !portrait;
  perform(pose === 3 && !hero ? 0 : pose);
  describe(unit);
  frame();
  for (const node of portraits.children) pressed(node, node.dataset.id === unit.id);
  portraits.children[index].scrollIntoView({ block: "nearest", inline: "nearest" });
}
function list() {
  armies.forEach((node, i) => pressed(node, i === side));
  rosters.forEach((node) => pressed(node, node.dataset.roster === mode()));
  document.body.style.setProperty("--army", side ? "#ff9978" : "#8edcfa");
  portraits.innerHTML = roster().map((u) =>
    `<button data-id="${u.id}" title="${u.name}" aria-label="${u.name}"
      style="background-image:url('art/${u.id}-thumb.webp')"></button>`).join("");
  inspect(choices[mode()]);
}
armies.forEach((node, i) => node.onclick = () => {
  side = i;
  list();
});
rosters.forEach((node) => node.onclick = () => {
  grand = node.dataset.roster === "grand";
  const common = roster().findIndex((entry) => entry.id === unit.id);
  if (common >= 0) choices[mode()] = common;
  list();
});
portraits.onclick = (e) => {
  if (e.target.dataset.id) inspect([...portraits.children].indexOf(e.target));
};
$("details").onclick = () => details(!$("armory").classList.contains("open"));
$("pose").onclick = (e) => {
  details(false);
  if (e.target.dataset.pose) return perform(+e.target.dataset.pose);
  if (e.target.id === "portrait" || e.target.id === "reset") {
    closeup = e.target.id === "portrait" && !closeup;
    frame();
  }
};
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape") details(false);
  const dir = { ArrowLeft: -1, ArrowUp: -1, ArrowDown: 1, ArrowRight: 1 }[e.key];
  if (!dir || e.altKey || e.metaKey || e.ctrlKey) return;
  e.preventDefault();
  const n = roster().length;
  const index = (choices[mode()] + dir + n) % n;
  inspect(index);
  if (portraits.contains(document.activeElement)) portraits.children[index].focus();
});

const pointers = new Map();
const pinch = () => {
  const [a, b] = pointers.values();
  return Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY));
};
function zoom(factor) {
  auto = false;
  // A deck sentry is much smaller than an infantryman after the entire
  // model is normalized. Keep portrait zoom relative to the head as well.
  const nearest = closeup ? Math.max(.028, scale.y * 2.18) : .3;
  dist = Math.min(9, Math.max(nearest, dist * factor));
}
canvas.onpointerdown = (e) => {
  details(false);
  canvas.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, e);
  auto = false;
};
canvas.onlostpointercapture = (e) => pointers.delete(e.pointerId);
canvas.onpointermove = (e) => {
  const last = pointers.get(e.pointerId);
  if (!last) return;
  const span = pointers.size === 2 && pinch();
  pointers.set(e.pointerId, e);
  if (span) return zoom(span / pinch());
  ang -= (e.clientX - last.clientX) * .009;
  el = T.MathUtils.clamp(el + (e.clientY - last.clientY) * .007, closeup ? -.6 : .018, 1.5);
};
canvas.onwheel = (e) => zoom(Math.exp(e.deltaY * .0014));

list();
window.addEventListener("resize", () => {
  details(false);
  frame();
});
renderer.setAnimationLoop((ms) => {
  const t = ms / 1000;
  if (auto) ang += Math.min(.06, t - prev) * .13;
  prev = t;
  const age = Math.max(0, t - started);
  let attack = 0, motion;
  if (pose === 2) {
    if (!byId[unit.id] && current.userData.sockets?.right) {
      // Give each stroke a visible preparation, then feed the same
      // impact and recoil envelope as the field into the live rig.
      const phase = age % 1.47;
      const stroke = ease(.423, .653, phase);
      motion = { prepare: ease(.013, .425, phase) * (1 - stroke) };
      attack = stroke * ease(1.212, .653, phase);
    } else attack = Math.pow(.5 - .5 * Math.cos(age * 5), 2);
  }
  current.userData.animate(t, pose === 1 ? 1 : 0, attack,
    0, pose === 3 ? Math.min(1, (age % 3.1) / 2.7) : 0, motion);
  current.position.y = air + (air ? Math.sin(2 * t) * .023 : 0);
  if (closeup) current.userData.sockets.head.localToWorld(center.set(0, .28, .12));
  else center.set(0, .5 * current.userData.size.y + air, 0);
  camera.position.set(
    dist * Math.sin(ang) * Math.cos(el),
    dist * Math.sin(el),
    dist * Math.cos(ang) * Math.cos(el),
  ).add(center);
  camera.lookAt(center);
  fill.intensity = closeup ? .55 : 0;
  if (closeup) {
    fill.target.position.copy(center);
    fill.position.copy(camera.position);
  }
  renderer.render(scene, camera);
});
