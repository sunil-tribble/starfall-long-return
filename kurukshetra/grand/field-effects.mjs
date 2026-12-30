// Reconstruct visual time from the same committed volleys and losses that the
// director sees. A pause, camera cut or speed change never advances the sparks.
const T = globalThis.THREE;
const beams = 4096,
  bursts = 8192;

function streaks(scene, uniforms) {
  const geo = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1, 1));
  const rows = new T.InstancedInterleavedBuffer(new Float32Array(beams * 8), 8).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('from', new T.InterleavedBufferAttribute(rows, 4, 0));
  geo.setAttribute('to', new T.InterleavedBufferAttribute(rows, 4, 4));
  const mesh = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      vertexShader: `
      attribute vec4 from,to;
      uniform vec2 screen;
      varying vec4 glow;
      void main(){
        vec4 a=projectionMatrix*viewMatrix*vec4(from.xyz,1.);
        vec4 b=projectionMatrix*viewMatrix*vec4(to.xyz,1.);
        vec2 axis=(b.xy/b.w-a.xy/a.w)*screen;
        vec2 perp=normalize(vec2(-axis.y,axis.x)+vec2(.00001));
        vec4 clip=mix(a,b,uv.x);
        vec2 scale=perp/screen;
        float width=max(2.2,abs(from.w)*screen.y*projectionMatrix[1][1]/clip.w);
        clip.xy+=clip.w*width*position.y*scale*2.;
        gl_Position=clip;
        glow=vec4(uv.x,2.*position.y,sign(from.w),to.w);
      }`,
      fragmentShader: `
      varying vec4 glow;
      void main(){
        vec3 hue=glow.z>0.?vec3(.05,.57,1.):vec3(1.,.12,.018);
        float edge=1.-abs(glow.y);
        float core=smoothstep(.61,1.,edge);
        float shine=smoothstep(.0,.76,glow.x)*.48+.52;
        if(glow.w<0.) shine=glow.x*glow.x;
        gl_FragColor=vec4(hue+core*.86,abs(glow.w)*edge*shine);
      }`,
    })
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  scene.add(mesh);
  return { mesh, rows };
}

function sparks(scene, uniforms) {
  const geo = new T.BufferGeometry();
  const rows = new T.InterleavedBuffer(new Float32Array(bursts * 6), 6).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position', new T.InterleavedBufferAttribute(rows, 3, 0));
  geo.setAttribute('light', new T.InterleavedBufferAttribute(rows, 3, 3));
  const mesh = new T.Points(
    geo,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
      uniform vec2 screen;
      attribute vec3 light;
      varying vec3 pulse;
      void main(){
        vec4 clip=projectionMatrix*viewMatrix*vec4(position,1.);
        gl_Position=clip;
        gl_PointSize=clamp(light.x*projectionMatrix[1][1]*.5*screen.y/clip.w,2.,360.);
        pulse=light;
      }`,
      fragmentShader: `
      varying vec3 pulse;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        float r=length(p);
        if(r>=1.) discard;
        vec3 color=pulse.y>0.?vec3(.03,.64,1.):vec3(1.,.23,.02);
        float v=max(0.,1.-r);
        float star=pow(max(v,0.),3.);
        float edge=pulse.y==0.?.29*exp(-90.*abs(r-.61)):0.;
        gl_FragColor=vec4(color+star*1.21,(star+edge)*pulse.z);
      }`,
    })
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;
  scene.add(mesh);
  return { mesh, rows };
}

function flight(kind) {
  return kind === 4 || kind === 9 || kind === 7 ? 3.1 : 2.15;
}

export class BattleEffects {
  constructor(scene) {
    this.screen = new T.Vector2();
    const uniforms = { screen: { value: this.screen } };
    this.axis = new T.Matrix4();
    this.angles = new T.Euler();
    this.point = new T.Vector3();
    this.blocks = new Map();
    this.streaks = streaks(scene, uniforms);
    this.sparks = sparks(scene, uniforms);
  }

  begin(feed, tick, actors) {
    this.trace = this.plume = 0;
    if (this.blocks.size) this.blocks.clear();
    if (!feed) return;
    const now = Math.floor(tick);
    if (this.volley === now) return;
    // Index the incoming blows once per simulation step. A paused frame
    // or camera cut reuses exact impact times without a per-actor search.
    const hits = (this.hits ??= new Float32Array(actors.length));
    const source = (this.source ??= new Uint32Array(actors.length));
    if (this.volley > now) hits.fill(0);
    const first = this.volley < now ? Math.max(now - 8, this.volley + 1) : now - 8;
    for (let t = Math.max(1, first); t <= now; t++) {
      const ids = feed.get(t)?.shotIds;
      if (!ids) continue;
      for (let i = 0; i < ids.length; i++) {
        const from = ids[i][0],
          to = ids[i][1];
        if (actors[to].infantry) {
          hits[to] = t + 0.78 * flight(actors[from].unit.kind);
          source[to] = from;
        }
      }
    }
    this.volley = now;
  }

  trail(rig, pose, drives) {
    // Keep three quarters of the buffer free for live shots. Transform
    // the sculpt's nozzle centers with the same YXZ basis as its armor.
    const { axis, angles, point } = this;
    const { x, z, base, yaw, pitch, roll, speed } = pose;
    axis.makeRotationFromEuler(angles.set(pitch, yaw, roll, 'YXZ'));
    const m = axis.elements,
      sign = rig.side ? -1 : 1,
      span = rig.unit.span;
    const rays = this.streaks.rows.array,
      lights = this.sparks.rows.array;
    for (const { socket, radius } of drives) {
      if (this.trace >= rays.length / 4) return;
      point.copy(socket).multiplyScalar(span).applyMatrix4(axis);
      const a = point.x + x,
        b = point.y + base,
        c = point.z + z;
      const r = span * radius,
        len = Math.min(0.63 * span, r * 11) * speed;
      let i = this.trace;
      rays[i++] = a - len * m[8];
      rays[i++] = b - len * m[9];
      rays[i++] = c - len * m[10];
      rays[i++] = sign * r * 1.34;
      rays[i++] = a;
      rays[i++] = b;
      rays[i++] = c;
      rays[i++] = -speed * 0.72;
      this.trace = i;
      i = this.plume;
      lights[i++] = a;
      lights[i++] = b;
      lights[i++] = c;
      lights[i++] = r * 7;
      lights[i++] = sign;
      lights[i++] = speed * 0.93;
      this.plume = i;
    }
  }

  draw(feed, tick, field) {
    field.renderer.getDrawingBufferSize(this.screen);
    const { actors, projection, scene, distance } = field;
    const floor = scene.userData.surfaceHeight;
    const p = projection.elements;
    const lines = this.streaks.rows.array,
      points = this.sparks.rows.array;
    let ray = this.trace,
      light = this.plume;
    const far = 2.6 / scene.fog.density;
    const visible = (x, y, z, pad) => {
      const d = p[3] * x + p[7] * y + p[11] * z + p[15];
      return (
        d > 0 &&
        d < far &&
        Math.abs(p[0] * x + p[4] * y + p[8] * z + p[12]) < d + pad &&
        Math.abs(p[1] * x + p[5] * y + p[9] * z + p[13]) < d + pad
      );
    };
    const flash = (x, y, z, size, hue, intensity) => {
      if (light >= points.length) return;
      points[light++] = x;
      points[light++] = y;
      points[light++] = z;
      points[light++] = size;
      points[light++] = hue;
      points[light++] = intensity;
    };
    for (let t = Math.floor(tick); t > tick - 22 && t >= 1; t--) {
      const sample = feed.get(t);
      if (!sample) continue;
      const age = tick - t;
      for (const [type, id, x, z] of sample.events) {
        if (type !== 1 || !visible(x, 1, z, 12)) continue;
        const { lift, unit } = actors[id];
        const y = floor(x, z) + Math.max(0.04, lift + 0.42 * unit.high - 0.014 * age * age);
        const r = unit.span;
        const glow = 1 - age / 22;
        flash(x, y + 0.015 * age, z, r * (0.58 + 0.09 * age), 0, glow * glow * 2.3);
        if (distance > 125) continue;
        for (let k = 0; k < 5; k++) {
          const a = id * 53.3 + k * 2.4;
          const d = r * age * 0.048 * (1 + 0.45 * Math.cos(a * 1.3));
          const rise = Math.max(0, 0.071 * age - 0.004 * age * age);
          flash(x + Math.cos(a) * d, y + rise, z + Math.sin(a) * d, r * 0.113, -1, glow);
        }
      }
      if (age >= 5.5) continue;
      for (let i = 0; i < sample.shots.length && ray < lines.length; i++) {
        const [from, to] = sample.shotIds[i];
        const a = actors[from],
          b = actors[to];
        const shot = sample.shots[i];
        let x = shot[0] / 100,
          z = shot[1] / 100;
        let tx = shot[2] / 100,
          tz = shot[3] / 100;
        if (!visible(0.5 * (x + tx), 0.5 * (a.lift + b.lift) + 0.45, 0.5 * (z + tz), 24)) continue;
        let y = floor(x, z) + a.lift;
        if (a.muzzle) {
          const yaw = sample.endpoints?.[12 * from + 2] ?? Math.atan2(tx - x, tz - z);
          const c = Math.cos(yaw),
            s = Math.sin(yaw);
          const seed = (Math.imul(from, 0x9e3779b1) >>> 16) / 65536;
          const scale = a.unit.span * (0.956 + 0.088 * seed);
          const muzzle = this.point.copy(a.muzzle);
          // Match the blade length adjustment about the wrist in
          // field-armor. The bow rest and crossbow have no such offset.
          if (a.grip) muzzle.lerp(a.grip, 0.064 - 0.128 * ((seed * 23) % 1));
          x += scale * (c * muzzle.x + s * muzzle.z);
          z += scale * (c * muzzle.z - s * muzzle.x);
          y += scale * muzzle.y;
        } else y += a.unit.high * 0.62;
        let ty = floor(tx, tz) + b.lift + b.unit.high * 0.55;
        // A running guard can move a quarter-body length during flight.
        // Use the current pose slot until the last hot chip cools.
        const block = this.blocks.size && this.blocks.get(to);
        if (block && this.source[to] === from) {
          const size = b.unit.span * (0.956 + 0.088 * ((Math.imul(to, 0x9e3779b1) >>> 16) / 65536));
          const point = this.point.copy(b.full.stop).multiplyScalar(size);
          point.applyEuler(this.angles.set(block.pitch, block.guardYaw, block.roll, 'YXZ'));
          tx += (block.x + point.x - tx) * block.guardWeight;
          tz += (block.z + point.z - tz) * block.guardWeight;
          ty += (block.base + point.y - ty) * block.guardWeight;
        }
        const sign = a.side ? -1 : 1;
        const time = flight(a.unit.kind),
          heavy = time > 3;
        const dx = tx - x,
          dy = ty - y,
          dz = tz - z;
        const len = Math.sqrt(dx * dx + dy * dy + dz * dz);
        const head = Math.min(1, 0.22 + age / time),
          tail = Math.min(1, Math.max(a.muzzle ? 0 : (0.18 * a.unit.span) / (len || 1), head - 0.45));
        const strength = 1 - age / 5.5;
        if (age <= time && head > tail) {
          lines[ray++] = x + dx * tail;
          lines[ray++] = y + dy * tail;
          lines[ray++] = z + dz * tail;
          lines[ray++] = sign * (heavy ? 0.126 : 0.057);
          lines[ray++] = x + dx * head;
          lines[ray++] = y + dy * head;
          lines[ray++] = z + dz * head;
          lines[ray++] = strength;
        }
        if (age < time * 0.78)
          flash(x + dx * head, y + dy * head, z + dz * head, heavy ? 0.42 : 0.21, sign, strength * 1.42);
        else {
          flash(tx, ty, tz, heavy ? 0.72 : 0.38, sign, strength * 1.53);
          // Only a near hit has room to resolve individual hot chips.
          if (distance < 12 && b.infantry && light + 18 <= points.length) {
            const hit = age - time * 0.78;
            const radius = hit * 0.051,
              fade = 1 - hit * 0.278;
            const side = from & 1 ? 1 : -1;
            for (let k = -1; k <= 1; k++) {
              const u = ((0.22 + 0.23 * k) * radius) / (len || 1),
                v = (k + 0.28 * side) * radius;
              flash(
                tx - u * dx + v,
                ty + 0.083 * hit - 0.027 * hit * hit + 0.037 * k * hit,
                tz - u * dz - side * v * 0.64,
                0.097,
                0.0,
                Math.max(0, fade) * 1.8
              );
            }
          }
        }
      }
    }
    this.streaks.mesh.geometry.instanceCount = ray / 8;
    this.sparks.mesh.geometry.setDrawRange(0, light / 6);
    for (const [group, count] of [
      [this.streaks, ray],
      [this.sparks, light],
    ]) {
      group.mesh.visible = count > 0;
      if (count) {
        group.rows.updateRange.count = count;
        group.rows.needsUpdate = true;
      }
    }
  }
}
