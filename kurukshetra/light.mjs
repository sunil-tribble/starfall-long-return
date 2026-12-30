import { skyProbe } from "./src/field/armor.mjs";
import { portraitProbe } from "./models/studio.mjs";
const T = globalThis.THREE;
export function light(canvas, studio = false) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = studio ? .94 : 0.93;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(studio ? 32 : 39, 1, studio ? 0.008 : 0.18, studio ? 55 : 240);
  const resize = () => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(
      Math.min(
        devicePixelRatio,
        studio ? 2 : 1.55,
        Math.sqrt((studio ? 4800000 : 3200000) / w / h),
      ),
    );
    renderer.setSize(w, h, false);
  };
  resize();
  window.addEventListener("resize", resize);
  scene.environment = studio ? portraitProbe(renderer).texture : skyProbe(renderer);
  scene.background = new T.Color(studio ? 0x151922 : 0xf6d3a5);
  scene.fog = new T.FogExp2(studio ? 0x1a1d22 : 0xdeb688, studio ? 0.116 : 0.012);
  const sun = new T.DirectionalLight(studio ? 0xffebd7 : 0xffe0ae, studio ? 2.17 : 2.1);
  sun.castShadow = true;
  sun.target.position.setScalar(0);
  const span = studio ? .92 : 18;
  Object.assign(sun.shadow.camera, {
    left: -span,
    right: span,
    top: span,
    bottom: -span,
    far: studio ? 15 : 134,
    near: 0.1,
  });
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = studio ? 0.00096 : 0.014;
  sun.shadow.bias = studio ? -.000061 : -.00019;
  sun.shadow.radius = studio ? 1280 : 1;
  const follow = (x, z) => {
    sun.position.set(x - (studio ? 2.5 : 1.2) * span, (studio ? 1.61 : 1.85) * span, z + (studio ? 2.02 : -1.26) * span);
    sun.target.position.set(x, 0, z);
  };
  follow(0, 0);
  const rim = new T.DirectionalLight(studio ? 0xa6caff : 0xffe8c6, studio ? 1.43 : 0.45);
  rim.position.set(4, 2, studio ? -4 : 3);
  scene.add(
    sun,
    sun.target,
    rim,
    new T.HemisphereLight(studio ? 0xfff6eb : 0xffeed9, 0xae806b, studio ? 0.24 : 0.89),
  );
  return { renderer, scene, camera, sun, follow };
}
export function shade() {
  const sheet = document.createElement("canvas");
  sheet.width = sheet.height = 128;
  const brush = sheet.getContext("2d"),
    ink = brush.createRadialGradient(64, 64, 0, 64, 64, 64);
  ink.addColorStop(0, "#fff");
  ink.addColorStop(0.5, "#ffffff8c");
  ink.addColorStop(1, "#ffffff00");
  brush.fillStyle = ink;
  brush.fillRect(0, 0, 128, 128);
  return new T.CanvasTexture(sheet);
}
