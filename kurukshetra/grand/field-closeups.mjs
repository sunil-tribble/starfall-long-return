import { cargo, casts, preload, ready, release } from '../models/cast.mjs';

const T = globalThis.THREE;
// A champion's own sheets are too large to keep all twenty-four on the
// graphics card. Fetch them shortly before the camera turns to him, hand
// them over a little every frame, and let go of whoever has waited longest.
const resident = 4;
const handful = 2 ** 21;

// Hands pictures and meshes to the graphics card in pieces that fit into a
// frame. Every yield waits for the next one.
class Courier {
  constructor(renderer) {
    this.renderer = renderer;
    this.gl = renderer.getContext();
    this.scene = new T.Scene();
    this.camera = new T.Camera();
    this.target = new T.WebGLRenderTarget(1, 1);
    this.mesh = new T.Mesh(undefined, new T.MeshBasicMaterial());
    this.mesh.frustumCulled = false;
    this.scene.add(this.mesh);
  }

  // The empty sheet comes first, then its rows, then the smaller copies.
  *picture(source) {
    const { gl, renderer } = this, { image } = source, { width, height, data } = image;
    const sheet = new T.FramebufferTexture(width, height, source.format);
    for (const key of ['type', 'internalFormat', 'encoding', 'anisotropy', 'minFilter', 'magFilter'])
      sheet[key] = source[key];
    renderer.initTexture(sheet);
    const bind = () => renderer.state.bindTexture(gl.TEXTURE_2D, renderer.properties.get(sheet).__webglTexture);
    const rows = Math.ceil(handful / width / (data ? 8 : 4));
    for (let y = 0; y < height; y += rows) {
      yield;
      const room = [gl.TEXTURE_2D, 0, 0, y, width, Math.min(rows, height - y)];
      bind();
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      if (data) gl.texSubImage2D(...room, gl.RGBA_INTEGER, gl.SHORT, data, 4 * width * y);
      else {
        gl.pixelStorei(gl.UNPACK_SKIP_ROWS, y);
        gl.texSubImage2D(...room, gl.RGBA, gl.UNSIGNED_BYTE, image);
        gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
      }
    }
    if (!data) {
      yield;
      bind();
      gl.generateMipmap(gl.TEXTURE_2D);
      image.close();
    }
    renderer.state.unbindTexture();
    return sheet;
  }

  // The renderer takes in a stream of vertices when it first meets it, even
  // in a mesh that shows no triangle.
  *surface({ attributes, index }) {
    const { mesh, renderer } = this, streams = Object.values(attributes);
    for (const stream of [...streams, index]) {
      yield;
      const part = (mesh.geometry = new T.BufferGeometry());
      part.setAttribute('position', stream === index ? streams[0] : stream);
      if (stream === index) part.index = index;
      part.setDrawRange(0, 0);
      const target = renderer.getRenderTarget();
      renderer.setRenderTarget(this.target);
      renderer.render(this.scene, this.camera);
      renderer.setRenderTarget(target);
      // What it took in belongs to the champion and stays.
      part.attributes = {};
      part.index = null;
      part.dispose();
    }
  }
}

export class Closeups {
  constructor(renderer, limit = resident) {
    this.renderer = renderer;
    this.limit = limit;
    this.worn = [];
    this.asked = [];
    this.job = null;
    this.frame = 0;
  }

  // Ask again on every frame that needs him, the most urgent first.
  ask(rig) {
    const { id } = rig.unit;
    if (!rig.full.userData.refine || !(casts.has(id) || casts.has(id + 'H'))) return;
    rig.asked = this.frame;
    if (!this.asked.includes(rig)) this.asked.push(rig);
  }

  async fetch(rig) {
    await preload([rig.unit.id], 'near');
    return ready(rig.unit.id, 'near');
  }

  *deliver(rig) {
    const courier = (this.courier ??= new Courier(this.renderer));
    for (const { textures, geometry } of cargo(rig.unit.id, 'near')) {
      for (const [name, sheet] of Object.entries(textures))
        // All heads share the strands, and Krishna may be here already.
        if (name !== 'strand' && !sheet.isFramebufferTexture)
          textures[name] = yield* courier.picture(sheet);
      yield* courier.surface(geometry);
    }
    this.wear(rig);
  }

  wear(rig) {
    const { id } = rig.unit;
    if (!ready(id, 'near') || !rig.full.userData.refine('near')) return;
    this.worn.push(rig);
    while (this.worn.length > this.limit) {
      const old = this.worn.reduce((a, b) => (b.asked < a.asked ? b : a));
      // Everyone here is still needed. Stay over the limit for a while.
      if (old === rig || old.asked === this.frame) return;
      this.worn.splice(this.worn.indexOf(old), 1);
      old.full.userData.refine('rank');
      old.full.userData.shed('near');
      release(old.unit.id, 'near', this.worn.map((r) => r.unit.id));
    }
  }

  // Before the curtain rises nobody minds the wait.
  async rehearse(rigs) {
    for (const rig of rigs) {
      this.ask(rig);
      if (await this.fetch(rig)) [...this.deliver(rig)];
    }
    this.asked.length = 0;
  }

  step() {
    const { job } = this;
    if (!job) {
      const rig = this.asked.find((r) => !this.worn.includes(r) && !r.coarse);
      if (rig) {
        const next = (this.job = { rig });
        this.fetch(rig).then((arrived) => {
          if (arrived) next.work = this.deliver(rig);
          else {
            // A portrait that failed to load stays as it is.
            rig.coarse = true;
            this.job = null;
          }
        });
      }
    } else if (job.work?.next().done) this.job = null;
    this.asked.length = 0;
    this.frame++;
  }
}
