import { loadModel } from '../cargo.js';
const T = globalThis.THREE;
const up = new T.Vector3(0, 1, 0);
export async function express({ size, scene, env, height }) {
  const data = await loadModel(new URL('./express.glb', import.meta.url).href);
  const cars = [];
  // Keep the western viaduct over the gorge. Long approaches let the cars
  // straighten before passing the two lift stations.
  const curve = new T.CatmullRomCurve3(
    [
      [-3, 11.7, 56],
      [-4.5, 12.3, 39],
      [-4.1, 11.36, 19],
      [-1, 10.7, 6],
      [9, 9.2, -3],
      [33, 9, -4],
      [57, 10, -3],
      [67, 11.8, 8],
      [68, 12.6, 29],
      [67, 12.1, 51],
      [58, 11.3, 65],
      [38, 9.1, 68],
      [15, 8.8, 67],
      [3, 10.5, 64],
    ].map(([x, y, z]) => new T.Vector3(x + size / 2 - 32, y, z + size / 2 - 32)),
    true,
  );
  curve.arcLengthDivisions = 1024;
  const length = curve.getLength();
  const sample = (s) => curve.getPointAt(s / length - Math.floor(s / length));
  function pose(s) {
    const lead = sample(s + 1.44),
      tail = sample(s - 1.44);
    const position = lead.clone().lerp(tail, 0.5);
    const forward = lead.sub(tail).normalize();
    const right = new T.Vector3().crossVectors(forward, up).normalize();
    const bend = sample(s + 3.4)
      .sub(position)
      .dot(right);
    return { position, forward, right, roll: bend * 0.24 };
  }
  const advance = (t) => t * 4.36 + 4.5;
  const focus = (t) => pose(advance(t));
  const count = 370;
  function batch(color, metalness, roughness, n, emissive = 0) {
    const m = new T.MeshStandardMaterial({
      color,
      metalness,
      roughness,
      emissive,
      envMap: env,
      envMapIntensity: 0.71,
    });
    const b = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), m, count * n);
    b.count = 0;
    b.frustumCulled = false;
    b.receiveShadow = true;
    scene.add(b);
    return b;
  }
  const spans = batch(0x182332, 0.69, 0.36, 2),
    strips = batch(0x8b9d9d, 0.88, 0.21, 3),
    lamps = batch(0xf1bb48, 0.45, 0.36, 1, 0xff6c10);
  const dummy = new T.Object3D();
  for (let i = 0; i < count; i++) {
    const point = sample((i * length) / count),
      tangent = curve.getTangentAt(i / count);
    function span(b, x, y, width, h, d) {
      dummy.position.copy(point);
      dummy.lookAt(point.clone().add(tangent));
      dummy.translateX(x);
      dummy.position.y += y;
      dummy.scale.set(width, h, d);
      dummy.updateMatrix();
      b.setMatrixAt(b.count++, dummy.matrix);
    }
    span(spans, 0, -0.19, 1.03, 0.236, (1.064 * length) / count);
    for (const side of [-1, 1]) {
      span(strips, side * 0.305, -0.048, 0.124, 0.131, (1.026 * length) / count);
      if (i % 3 === 0) span(lamps, side * 0.524, -0.142, 0.039, 0.044, 0.39);
    }
    if (i % 10 === 0) {
      const foot = height(point.x, point.z) - 0.28;
      const h = point.y - foot;
      dummy.position.set(point.x, foot + h * 0.5, point.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(0.387, h - 0.22, 0.617);
      dummy.updateMatrix();
      spans.setMatrixAt(spans.count++, dummy.matrix);
      span(spans, 0, -0.38, 0.821, 0.34, 1.53);
      span(strips, 0, -0.644, 0.672, 0.19, 1.08);
    }
  }
  const model = data.scene;
  model.traverse((o) => {
    if (!o.isMesh) return;
    o.material.envMap = env;
    o.material.envMapIntensity = 0.89;
    o.receiveShadow = o.castShadow = true;
  });
  for (let i = 0; i < 6; i++) {
    const car = model.getObjectByName(i === 0 || i === 5 ? 'HarborCab' : 'HarborCoach').clone(true);
    car.position.set(0, 0, 0);
    if (i === 5) car.rotation.y = Math.PI;
    const carrier = new T.Group();
    carrier.add(car);
    scene.add(carrier);
    cars.push(carrier);
  }
  const direction = new T.Vector3();
  return {
    focus,
    update(t, camera, mode) {
      scene.visible = mode !== 'battle' || camera.position.y < 6;
      if (!scene.visible) return;
      for (let i = 0; i < cars.length; i++) {
        const car = cars[i];
        const { position, forward, roll } = pose(advance(t) - i * 4.021);
        car.position.copy(position);
        car.lookAt(direction.copy(position).sub(forward));
        car.rotateZ(roll);
      }
    },
  };
}
