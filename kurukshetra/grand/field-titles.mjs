import { spec, names } from './roster.mjs';
import { powerSpec } from './power-rules.mjs';

// One texture for the opening and eight invocations. No DOM capture or font
// measurement on the frame when a weapon is released.
export function titles() {
  const page = document.createElement('canvas');
  page.width = 768;
  page.height = 9 * 256;
  const ctx = page.getContext('2d');
  function draw(row, army, name, weapon, accent) {
    ctx.save();
    ctx.translate(0, row * 256);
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
    ctx.translate(72, row * 256);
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
    ctx.translate(72, row * 256);
    ctx.shadowColor = '#08050a';
    ctx.shadowBlur = 9;
    ctx.fillStyle = '#fff4de';
    ctx.font = '60px Georgia,serif';
    ctx.letterSpacing = '1px';
    ctx.fillText(name, 0, 150);
    ctx.font = 'bold 19px sans-serif';
    ctx.letterSpacing = '3px';
    ctx.fillStyle = '#ffe0a1';
    ctx.fillText(weapon.toUpperCase(), 2, 192);
    ctx.restore();
  }
  draw(0, 'Grand Battle', 'Kurukshetra', '150,000 warriors', '#ffdda0');
  for (let side = 0; side < 2; side++)
    for (let slot = 0; slot < 4; slot++)
      draw(
        1 + side * 4 + slot,
        names[side],
        spec(side, 0, slot).name,
        powerSpec(side, slot).name,
        side ? '#ffa783' : '#a1e3ff',
      );
  return new globalThis.THREE.CanvasTexture(page);
}
