// Each pane has the same orthographic frustum. Keeping a fixed scale makes
// foreshortened features legible next to their full side elevation.
export function projections(renderer, scene, camera, target, dims, overlay) {
  const narrow = innerWidth < innerHeight;
  const bounds = overlay.getBoundingClientRect();
  const w = bounds.width / (narrow ? 1 : 3);
  const h = bounds.height / (narrow ? 3 : 1);
  const px = Math.max(1, Math.floor(Math.min(w * 0.86, (h - 32) * 0.93)));
  const { x, y, z } = dims;
  const views = [
    ['Front', [0, 0, 1], x, y],
    ['Side', [-1, 0, 0], z, y],
    ['Top', [0, 1, 0], x, z],
  ];
  const half = 0.5;
  Object.assign(camera, { left: -half, right: half, top: half, bottom: -half });
  camera.updateProjectionMatrix();
  renderer.autoClear = false;
  renderer.clear();
  for (const [i, [label, direction, width, height]] of views.entries()) {
    const left = bounds.left + (narrow ? 0 : i * w) + (w - px) / 2;
    const top = bounds.top + (narrow ? i * h : 0) + (h - px - 26) / 2;
    const pane = overlay.children[i];
    Object.assign(pane.style, { left: left + 'px', top: top + 'px', width: px + 'px', height: px + 'px' });
    pane.firstElementChild.textContent =
      label + '   ' + (width * 100).toFixed(1) + ' × ' + (height * 100).toFixed(1);
    camera.position
      .set(...direction)
      .multiplyScalar(4)
      .add(target);
    camera.up.set(0, i === 2 ? 0 : 1, i === 2 ? -1 : 0);
    camera.lookAt(target);
    renderer.setViewport(left, innerHeight - top - px, px, px);
    renderer.render(scene, camera);
  }
  renderer.setViewport(0, 0, innerWidth, innerHeight);
  camera.up.set(0, 1, 0);
  renderer.autoClear = true;
}
