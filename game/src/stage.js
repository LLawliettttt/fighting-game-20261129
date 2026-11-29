// The stage: a sunset rooftop dojo — gradient sky, low sun, mountain ridges,
// a torii gate, paper lanterns and a wooden floor. Flat, readable shapes so
// the fighters always stand out against it.
import { VIEW, GROUND_Y } from './config.js';

function ridge(ctx, baseY, color, peaks) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, VIEW.height);
  ctx.lineTo(0, baseY);
  for (const [x, y] of peaks) ctx.lineTo(x, y);
  ctx.lineTo(VIEW.width, baseY);
  ctx.lineTo(VIEW.width, VIEW.height);
  ctx.closePath();
  ctx.fill();
}

export function drawStage(ctx, time) {
  // Sunset sky.
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, '#2b1a4e');
  sky.addColorStop(0.45, '#7a2d5e');
  sky.addColorStop(0.75, '#e2603f');
  sky.addColorStop(1, '#ffb347');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, GROUND_Y + 4);

  // Low sun with a soft halo.
  const sunX = 640;
  const sunY = 430;
  const halo = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 220);
  halo.addColorStop(0, 'rgba(255, 214, 130, 0.85)');
  halo.addColorStop(0.5, 'rgba(255, 150, 80, 0.25)');
  halo.addColorStop(1, 'rgba(255, 150, 80, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 230, sunY - 230, 460, 460);
  ctx.fillStyle = '#ffd682';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 62, 0, Math.PI * 2);
  ctx.fill();

  // Mountain ridges, far to near.
  ridge(ctx, 470, '#4a2560', [[180, 400], [360, 448], [560, 392], [780, 452], [1000, 404], [1180, 448]]);
  ridge(ctx, 510, '#33204a', [[120, 452], [330, 496], [620, 446], [900, 500], [1120, 456]]);

  // Torii gate, silhouetted against the sun.
  ctx.fillStyle = '#1d1230';
  ctx.fillRect(556, 396, 168, 14);
  ctx.fillRect(576, 420, 128, 10);
  ctx.fillRect(592, 410, 12, 96);
  ctx.fillRect(676, 410, 12, 96);
  ctx.fillRect(576, 470, 128, 8);

  // Rooftop parapet and wooden floor.
  ctx.fillStyle = '#241a33';
  ctx.fillRect(0, 500, VIEW.width, 16);
  const floor = ctx.createLinearGradient(0, GROUND_Y - 84, 0, VIEW.height);
  floor.addColorStop(0, '#7a5230');
  floor.addColorStop(1, '#4a2f1c');
  ctx.fillStyle = floor;
  ctx.fillRect(0, GROUND_Y - 84, VIEW.width, VIEW.height - GROUND_Y + 84);
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  for (let y = GROUND_Y - 60; y < VIEW.height; y += 30) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(VIEW.width, y);
    ctx.stroke();
  }
  // Floor reflection of the sun.
  ctx.fillStyle = 'rgba(255, 180, 90, 0.12)';
  ctx.fillRect(560, GROUND_Y - 84, 160, VIEW.height - GROUND_Y + 84);

  // Paper lanterns swaying gently, left and right.
  drawLantern(ctx, 92, 470, time, 0);
  drawLantern(ctx, 1188, 470, time, 1.3);
}

function drawLantern(ctx, x, y, time, phase) {
  const sway = Math.sin(time * 0.9 + phase) * 5;
  ctx.save();
  ctx.translate(x + sway, y);
  ctx.strokeStyle = '#1d1230';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, -58);
  ctx.lineTo(0, -26);
  ctx.stroke();
  const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 46);
  glow.addColorStop(0, 'rgba(255, 190, 110, 0.5)');
  glow.addColorStop(1, 'rgba(255, 190, 110, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(-48, -48, 96, 96);
  ctx.fillStyle = '#ff5a3c';
  ctx.beginPath();
  ctx.ellipse(0, 0, 26, 30, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#a32a1c';
  ctx.lineWidth = 2;
  for (const dy of [-16, 0, 16]) {
    ctx.beginPath();
    ctx.ellipse(0, dy, 26, 8, 0, 0, Math.PI);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffd682';
  ctx.fillRect(-8, -34, 16, 6);
  ctx.fillRect(-8, 28, 16, 6);
  ctx.restore();
}
