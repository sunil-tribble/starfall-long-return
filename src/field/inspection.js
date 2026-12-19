// Count this faction's submitted hull only. The deck, shadows, particles and
// post-process passes are unrelated to the geometry the player is inspecting.
export function countHull(parts) {
  return parts.reduce((n, { geo }) => n + (geo.index?.count ?? geo.attributes.position.count) / 3, 0);
}

function facetMaterial(source) {
  const mat = source.clone();
  // MeshStandardMaterial.copy resets defines, losing the suit and glaze programs.
  mat.defines = { ...source.defines };
  mat.customProgramCacheKey = () => source.customProgramCacheKey() + '-inspection';
  mat.onBeforeCompile = (sh, renderer) => {
    // Retain all of the original pose transforms, even on optical assemblies.
    source.onBeforeCompile(sh, renderer);
    sh.vertexShader =
      'attribute vec3 corner; varying vec3 bary;\n' +
      sh.vertexShader.replace('#include <project_vertex>', 'bary=corner;\n#include <project_vertex>');
    sh.fragmentShader =
      'varying vec3 bary;\n' +
      sh.fragmentShader.replace(
        '#include <output_fragment>',
        `
        vec3 slope=max(fwidth(bary),vec3(.00001));
        vec3 px=bary/slope;
        float edgePx=min(px.x,min(px.y,px.z));
        float area=1./max(slope.x,max(slope.y,slope.z));
        float ink=(1.-smoothstep(.02,.82,edgePx))*smoothstep(.15,3.5,area);
        vec3 base=outgoingLight*.215+vec3(.002,.009,.019);
        outgoingLight=mix(base,vec3(.094,.80,1.09),ink*.9);
        #include <output_fragment>`,
      );
  };
  return mat;
}

export function inspectionMesh(geo) {
  const T = globalThis.THREE;
  // Indexed vertices can appear at any corner. Expand only vertex data.
  // Pose and damage rows remain shared per instance, irrespective of index.
  const vertices = new T.BufferGeometry();
  vertices.setIndex(geo.index);
  for (const [name, a] of Object.entries(geo.attributes))
    if (!a.isInstancedBufferAttribute) vertices.setAttribute(name, a);
  const flat = geo.index ? vertices.toNonIndexed() : vertices.clone();
  const count = flat.attributes.position.count;
  const corners = new Uint8Array(count * 3);
  for (let i = 0; i < count; i++) corners[i * 3 + (i % 3)] = 255;
  flat.setAttribute('corner', new T.BufferAttribute(corners, 3, true));
  for (const [name, a] of Object.entries(geo.attributes))
    if (a.isInstancedBufferAttribute) flat.setAttribute(name, a);
  return flat;
}

export function inspectHull(slot, parts, batches) {
  const geometry = parts.map(({ geo }) => inspectionMesh(geo));
  batches.forEach((batch, i) => (batch.material = facetMaterial(parts[i].mat)));
  return {
    slot,
    geometry,
    dispose() {
      geometry.forEach((flat, i) => {
        const batch = batches[i];
        batch.material.dispose();
        batch.material = parts[i].mat;
        batch.geometry = parts[i].geo;
        // The battle still owns the instanced arrays when the inspection ends.
        for (const [name, a] of Object.entries(flat.attributes))
          if (a.isInstancedBufferAttribute) flat.deleteAttribute(name);
        flat.dispose();
      });
    },
  };
}
