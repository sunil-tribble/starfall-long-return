import { spec, names } from './roster.mjs';
import { count } from './champions.mjs';
import { powerSpec } from './power-rules.mjs';

// Repaint one small linear overlay on a cut. A fixed atlas would require
// one row for every possible pairing, victory and invocation.
export function titles() {
  const page = document.createElement('canvas');
  page.width = 768;
  page.height = 256;
  const ctx = page.getContext('2d');
  function draw(army, name, weapon, accent) {
    ctx.save();
    ctx.translate(0, 0);
    ctx.beginPath();
    ctx.rect(0, 0, 768, 256);
    ctx.clip();
    const falloff = ctx.createRadialGradient(0, 201, 0, 0, 201, 698);
    falloff.addColorStop(0, '#090710de');
    falloff.addColorStop(0.48, '#090710a8');
    falloff.addColorStop(1, '#09071000');
    ctx.fillStyle = falloff;
    ctx.fillRect(0, 0, 768, 256);
    ctx.globalCompositeOperation = 'destination-in';
    const fade = ctx.createLinearGradient(0, 0, 0, 153);
    fade.addColorStop(0, '#0000');
    fade.addColorStop(1, '#000');
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, 768, 256);
    ctx.restore();
    ctx.save();
    ctx.translate(72, 0);
    ctx.shadowColor = '#08050ae8';
    ctx.shadowBlur = 6;
    ctx.fillStyle = accent;
    ctx.font = 'bold 18px sans-serif';
    ctx.letterSpacing = '5px';
    ctx.fillText(army.toUpperCase(), 45, 81);
    ctx.translate(13, 74);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-10, -10, 20, 20);
    ctx.fillStyle = '#281c24';
    ctx.fillRect(-6, -6, 12, 12);
    ctx.fillStyle = accent;
    ctx.fillRect(-3, -3, 6, 6);
    ctx.restore();
    ctx.save();
    ctx.translate(72, 0);
    ctx.shadowColor = '#08050a';
    ctx.shadowBlur = 9;
    ctx.fillStyle = '#fff4de';
    ctx.font = '60px Georgia,serif';
    ctx.letterSpacing = '1px';
    ctx.fillText(name, 0, 150, 585);
    ctx.font = 'bold 19px sans-serif';
    ctx.letterSpacing = '3px';
    ctx.fillStyle = '#ffe0a1';
    ctx.fillText(weapon.toUpperCase(), 2, 192, 575);
    ctx.restore();
  }
  const texture = new globalThis.THREE.CanvasTexture(page);
  let last;
  function update(title) {
    if (!title?.alpha) return;
    const key = title.row ?? title.army + title.name + title.caption;
    if (key === last) return;
    last = key;
    ctx.clearRect(0, 0, page.width, page.height);
    const accent = (side) => (side === 1 ? '#ffa783' : side === 0 ? '#a1e3ff' : '#ffdda0');
    if (title.name) draw(title.army, title.name, title.caption, accent(title.side));
    else if (!title.row) draw('Grand Battle', 'Kurukshetra', '150,000 warriors', accent());
    else {
      const side = Math.floor((title.row - 1) / count),
        slot = (title.row - 1) % count;
      draw(names[side], spec(side, 0, slot).name, powerSpec(side, slot).name, accent(side));
    }
    texture.needsUpdate = true;
  }
  return { texture, update };
}
