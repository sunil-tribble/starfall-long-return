import { border, territoryFor } from '../mission/territory.mjs';

export function createTerritory(size, factions, nodes, third) {
  const T = globalThis.THREE;
  const span = size + 2 * border;
  const texture = new T.DataTexture();
  texture.minFilter = texture.magFilter = T.LinearFilter;
  const uniforms = {
    thirdBase: { value: new T.Vector3(third?.[0] ?? 0, third?.[1] ?? 0, factions[2] ?? -1) },
    domainMap: { value: texture },
    domainUV: { value: new T.Vector2(1 / span, border / span) },
    domainTime: { value: 0 },
  };
  // The simulation can run several steps between draws. Upload the latest
  // footprint once, and rebuild the 3D dressing only if the sites changed.
  let map, version, topology;
  function update(state) {
    const next = territoryFor(state, size);
    uniforms.domainTime.value = state.time;
    const rebuild = map !== next || topology !== next.topology;
    if (map !== next || version !== next.version) {
      map = next;
      version = map.version;
      topology = map.topology;
      texture.image = { data: map.data, width: map.width, height: map.width };
      texture.needsUpdate = true;
    }
    return rebuild;
  }
  return {
    factions,
    nodes,
    uniforms,
    update,
    get sites() {
      return map.sites;
    },
    get links() {
      return map.links;
    },
  };
}
