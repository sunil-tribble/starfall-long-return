import { catalog } from "./data.mjs";
import { model } from "./models/index.mjs";
import { light, shade } from "./light.mjs";
const T = THREE,
  $ = (id) => document.getElementById(id),
  canvas = $("view");
const { scene, renderer, camera } = light(canvas, true);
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
let current,
  id,
  pose = 0,
  ang,
  el,
  dist,
  focus,
  air,
  auto = true,
  prev = 0;
function reset() {
  ang = [3, 4, 13, 15].includes(+id.slice(1)) ? -0.88 : 0.54;
  el = 0.14;
  const v = current.userData.size;
  focus = 0.47 * v.y + air;
  const mobile = innerWidth <= 850 || innerHeight <= 620;
  dist =
    Math.max(v.y * 0.98, (v.x * 0.8 + 0.47 * v.z) / camera.aspect, 0.54) * (mobile ? 3.27 : 2.76);
  if (air) el = 0.36;
  if (+id.slice(1) === 4) dist *= 1.13;
  auto = true;
}
function display(next) {
  id = next;
  const u = catalog[id],
    b = u.base;
  if (current) {
    scene.remove(current);
    current.traverse((o) => {
      if (o.isMesh) o.geometry.dispose();
    });
  }
  air = b?.air || id === "K17" ? 0.24 : 0;
  current = model(id, 2);
  current.position.y = air;
  scene.add(current);
  reset();
  let tris = 0;
  current.traverse((o) => {
    if (o.isMesh) tris += (o.geometry.index || o.geometry.attributes.position).count / 3;
  });
  $("tris").textContent = Math.round(tris).toLocaleString("en-US") + " triangles";
  document.body.style.setProperty("--army", id[0] === "P" ? "#8edcfa" : "#ff9978");
  $("armory").innerHTML = `<small>${u.role}</small><h2>${u.name}</h2>
  ${
    b
      ? `<p>${b.weapon} &nbsp; · &nbsp; ${b.building} &nbsp; · &nbsp; Tier ${b.tier}</p>
  <div id="stats">${["hp", "armor", "speed", "cost"].map((key) => "<span>" + b[key] + "<small>" + key + "</small></span>").join("")}</div>`
      : ""
  }
  <b>${b ? u.ability?.name || u.role : "R · 300 ore · Once per army"}</b><p>${u.ability?.card_text || u.effect || u.tactic}</p><p>${u.counter || ""}</p>`;
  document
    .querySelectorAll(".tabs button")
    .forEach((node, i) => node.classList.toggle("selected", "PK"[i] === id[0]));
  $("units").innerHTML = Object.values(catalog)
    .filter((a) => a.id[0] === id[0])
    .map(
      (a) =>
        `<button data-id="${a.id}" title="${a.name}" aria-label="${a.name}" class="${a.id === id ? "selected" : ""}" style="background-image:url('art/${a.id}-thumb.webp')"></button>`,
    )
    .join("");
  $("units").querySelector(".selected").scrollIntoView({ block: "nearest", inline: "nearest" });
  history.replaceState(null, "", "?unit=" + id);
}
$("units").onclick = (e) => {
  if (e.target.dataset.id) display(e.target.dataset.id);
};
document
  .querySelectorAll(".tabs button")
  .forEach((el, i) => (el.onclick = () => display("PK"[i] + id.slice(1))));
$("pose").onclick = (e) => {
  if (e.target.id === "reset") return reset();
  if (!e.target.dataset.pose) return;
  pose = +e.target.dataset.pose;
  for (const b of document.querySelectorAll("[data-pose]"))
    b.classList.toggle("selected", e.target === b);
};
canvas.onpointerdown = (e) => {
  canvas.setPointerCapture(e.pointerId);
  auto = false;
};
canvas.onpointermove = (e) => {
  if (canvas.hasPointerCapture(e.pointerId)) {
    ang -= e.movementX * 0.009;
    el = Math.max(0.018, Math.min(1.5, el + e.movementY * 0.007));
  }
};
canvas.onwheel = (e) => {
  auto = false;
  dist = Math.min(7, Math.max(0.36, dist * Math.exp(e.deltaY * 0.0014)));
};
window.addEventListener("keydown", (e) => {
  const n = +id.slice(1);
  if (e.key.startsWith("Arrow"))
    display(
      id[0] +
        String(1 + ((n + (e.key === "ArrowLeft" || e.key === "ArrowUp" ? 15 : 17)) % 17)).padStart(
          2,
          "0",
        ),
    );
});
const selected = new URLSearchParams(location.search).get("unit");
display(Object.hasOwn(catalog, selected) ? selected : "P09");
window.addEventListener("resize", reset);
renderer.setAnimationLoop((ms) => {
  const t = ms / 1000;
  if (auto) ang += Math.min(0.06, t - prev) * 0.13;
  prev = t;
  current.userData.animate(
    t,
    pose === 1 ? 1 : 0,
    pose === 2 ? Math.pow(0.5 - 0.5 * Math.cos(t * 5), 2) : 0,
    0,
  );
  current.position.y = air + (air ? Math.sin(2 * t) * 0.023 : 0);
  camera.position.set(
    dist * Math.sin(ang) * Math.cos(el),
    focus + dist * Math.sin(el),
    dist * Math.cos(ang) * Math.cos(el),
  );
  camera.lookAt(0, focus, 0);
  camera.setViewOffset(
    innerWidth,
    innerHeight,
    innerWidth > 850 && innerHeight > 620 ? -0.113 * innerWidth : 0,
    innerHeight * 0.035,
    innerWidth,
    innerHeight,
  );
  renderer.render(scene, camera);
});
