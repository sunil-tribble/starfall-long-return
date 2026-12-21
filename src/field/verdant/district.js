import { loadModel } from '../cargo.js';
import { randomSequence } from './layout.js';

const T = globalThis.THREE;
const vertexShader = `
  attribute vec3 color;
  varying vec3 coating,point,n;
  varying vec2 panel;
  varying float seed;
  void main(){
    coating=color;
    n=normalize(mat3(instanceMatrix)*normal);
    point=(instanceMatrix*vec4(position,1.)).xyz;
    seed=instanceMatrix[3].x*1.39;
    panel=vec2(uv.x,1.-uv.y);
    gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
  }`;
const fragmentShader = `
  uniform float dark;
  uniform vec3 haze;
  varying vec3 coating,point,n;
  varying vec2 panel;
  varying float seed;
  float hash(vec2 p){
    vec3 q=fract(p.xyx*vec3(.1031,.1097,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
  }
  void main(){
    vec3 view=point-cameraPosition;
    float range=length(view);
    vec3 normal=normalize(n), sun=normalize(vec3(-34.,22.,-14.));
    vec3 r=reflect(normalize(view),normal);
    float solar=max(0.,dot(normal,sun));
    float spec=pow(max(dot(r,sun),0.),36.);
    vec2 coord=panel*vec2(4.75,3.85);
    vec2 cell=floor(coord); vec2 jitter=fract(coord);
    float strip=hash(vec2(seed,floor(coord.y/5.)));
    float variation=hash(vec2(seed,floor(coord.x*.5)));
    float light=hash(cell+floor(seed*21.))+.24*strip;
    vec2 borders = abs(jitter-.5);
    float window = 1.-smoothstep(.21,.39,max(borders.x*.83,borders.y));
    float lit=step(.995,light);
    vec3 glazing=vec3(.018,.037,.065)+vec3(.23,.356,.42)*smoothstep(-.38,.33,r.y);
    glazing*=.47+.24*variation+.41*light;
    vec3 base=coating*(.25+vec3(2.,1.51,1.04)*solar)*(.79+.21*strip);
    float array=step(0.,panel.x);
    vec3 albedo=mix(base,glazing,window*array*.86);
    albedo+=vec3(1.,.68,.41)*spec*(.27+.65*variation);
    albedo*=mix(vec3(1.),vec3(.1,.205,.31),dark);
    vec3 tint=mix(vec3(.27,.87,.96),vec3(1.,.501,.127),step(.49,variation));
    float horizontal=(1.-smoothstep(.0,.16,abs(jitter.y-.52)))*step(.96,strip);
    albedo+=tint*array*(window*lit+horizontal*.61)*(.34+dark*1.38);
    float falloff=smoothstep(-.75,14.,point.y);
    albedo*=.59+.45*falloff;
    float fog=min(.935,1.-exp(-.000094*range*range)+(.195-.19*falloff));
    vec3 horizon=haze*mix(vec3(.62,.793,.948),vec3(1.18,.95,.8),pow(max(0.,dot(sun,normalize(view))),3.));
    gl_FragColor=vec4(mix(albedo,horizon,fog),1.);
    #include <encodings_fragment>
  }`;

export async function district({ scene, field, size, weather, mission, low }) {
  const model = await loadModel(new URL('./district.glb', import.meta.url).href);
  const shapes = Array.from({ length: 9 }, (_, i) => model.scene.getObjectByName('Spire_' + i).geometry);
  const random = randomSequence(671513 + mission);
  const material = new T.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: {
      dark: { value: 0 },
      haze: { value: field.scene.fog.color },
    },
  });
  const center = size * 0.5;
  const dummy = new T.Object3D();
  const tau = Math.PI * 2;
  // Each arc is culled separately. The crest runs north–west. Lower coastal
  // districts leave windows onto the mountain passes between the towers.
  for (let arc = 0; arc < 8; arc++) {
    const sector = new T.Group();
    scene.add(sector);
    const columns = shapes.map(() => []);
    for (let band = 0; band < (low ? 3 : 5); band++) {
      const radius = center + 18 + band * 5.68;
      const count = Math.floor((tau * radius) / 8 / (band === 0 ? 4.3 : 5.35));
      for (let i = 0; i < count; i++) {
        const a = (tau / 8) * (arc + (i + random() * 0.36) / count);
        const d = radius + 1.06 * random();
        const x = center + d * Math.sin(a),
          z = center + d * Math.cos(a);
        const mask = 0.48 + 0.31 * Math.sin(a * 3.35 + 0.48) + 0.21 * Math.cos(a * 8.21 - 0.37);
        let design =
          band === 0 || random() < 0.23
            ? 8
            : Math.min(7, Math.floor(1.3 * mask + (6.5 * mask + 0.72) * random() + (band - 2) * 0.5));
        design = Math.max(0, design);
        if (mask < 0.175 && random() < 0.28) continue;
        dummy.rotation.y = (Math.round((a * 4) / Math.PI) * Math.PI) / 4;
        const w = 0.88 + 0.21 * random();
        dummy.scale.set(w, (0.7 + 0.44 * random()) * (0.72 + 0.34 * mask), w);
        dummy.position.set(x, -0.23 + random() * 0.71, z);
        dummy.updateMatrix();
        columns[design].push(dummy.matrix.clone());
      }
    }
    columns.forEach((items, i) => {
      if (!items.length) return;
      const mesh = new T.InstancedMesh(shapes[i], material, items.length);
      items.forEach((m, j) => mesh.setMatrixAt(j, m));
      mesh.frustumCulled = false;
      sector.add(mesh);
    });
    sector.userData.bounds = new T.Sphere(
      new T.Vector3(
        center + 60 * Math.sin(((arc + 0.5) * tau) / 8),
        14,
        center + 60 * Math.cos(((arc + 0.5) * tau) / 8),
      ),
      39,
    );
  }
  const view = new T.Frustum(),
    vp = new T.Matrix4();
  function downtown({ vista, towers }) {
    const clusters = shapes.map(() => []);
    for (const [i, tower] of towers.entries()) {
      const { x, y, z, tall, scale, yaw } = tower;
      function add(variant, x, z, rotation, span, altitude) {
        const source = model.scene.getObjectByName('Spire_' + variant);
        dummy.position.set(x, y - 0.028, z);
        dummy.rotation.y = rotation;
        dummy.scale.set(
          span / source.userData.width,
          altitude / source.userData.height,
          span / source.userData.width,
        );
        dummy.updateMatrix();
        clusters[variant].push(dummy.matrix.clone());
      }
      add(i % 8, x, z, yaw, 2.27 * scale, tall);
      if (i % 3 !== 2) {
        const azimuth = yaw + Math.PI * 0.5;
        const r = scale * 1.4;
        add((i + 3) % 8, x + Math.sin(azimuth) * r, z + Math.cos(azimuth) * r, yaw, scale * 1.25, 0.5 * tall);
      }
      for (let k = 0; k < 3; k++) {
        const theta = (k * tau) / 3 + yaw;
        add(
          8,
          x + Math.cos(theta) * scale * 1.22,
          z + Math.sin(theta) * scale * 1.22,
          yaw,
          1.62 * scale,
          0.136 * tall + 0.3,
        );
      }
    }
    clusters.forEach((items, i) => {
      if (!items.length) return;
      const b = new T.InstancedMesh(shapes[i], material, items.length);
      items.forEach((m, j) => b.setMatrixAt(j, m));
      b.castShadow = true;
      b.frustumCulled = false;
      vista.add(b);
    });
  }
  return {
    downtown,
    update(time, camera, mode) {
      scene.visible = mode !== 'battle' || field.pitch < 0.52;
      if (!scene.visible) return;
      material.uniforms.dark.value = weather.darkness;

      view.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      for (const arc of scene.children) arc.visible = view.intersectsSphere(arc.userData.bounds);
    },
  };
}
