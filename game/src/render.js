// Rendering: fighters, HUD, banners and particles on the canvas.
// Fighters are drawn as simple posed figures — distinct silhouettes and
// colours, so each reads at a glance when the screenshots shrink.
import { VIEW, GROUND_Y } from './config.js';
import { STATE, fighterBody } from './fighter.js';
import { drawStage } from './stage.js';
import { drawParticles } from './particles.js';

function bar(ctx, x, y, w, h, frac, color, bg = 'rgba(0,0,0,0.55)') {
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  const fw = Math.max(0, Math.min(1, frac)) * (w - 4);
  if (fw > 0) ctx.fillRect(x + 2, y + 2, fw, h - 4);
}

// ---- fighter drawing ----
// A pose is a set of joint offsets; each state picks one, and the attack
// extends the striking limb toward the foe.
function poseFor(f) {
  const attacking = f.state === STATE.attack;
  const move = f.attack;
  const frame = Math.floor(f.stateTime * 60);
  const extend = attacking ? attackExtend(f, frame) : 0;
  const bob = f.state === STATE.walk ? Math.sin(f.walkCycle) * 3 : Math.sin(f.stateTime * 2.2) * 1.5;
  const lean = f.state === STATE.hit ? -0.35 * f.facing : f.state === STATE.block ? -0.12 * f.facing : 0.08 * f.facing;
  const crouch = f.state === STATE.block ? 14 : f.state === STATE.walk ? 4 : 0;
  return { extend, bob, lean, crouch, move, frame };
}

function attackExtend(f, frame) {
  if (f.state !== STATE.attack || !f.attack) return 0;
  const { startup, active, recovery } = {
    jab: { startup: 4, active: 3, recovery: 9 },
    kick: { startup: 8, active: 4, recovery: 15 },
    airKick: { startup: 5, active: 5, recovery: 6 },
    special: { startup: 12, active: 5, recovery: 22 },
  }[f.attack] ?? { startup: 12, active: 5, recovery: 22 };
  if (frame < startup) return (frame / startup) * 0.45;
  if (frame < startup + active) return 1;
  const t = (frame - startup - active) / recovery;
  return Math.max(0, 1 - t);
}

function drawFighter(ctx, f, time) {
  const def = f.def;
  const pose = poseFor(f);
  const dir = f.facing;
  const feetY = f.y;
  const hipY = feetY - 78 - pose.bob + pose.crouch;
  const hipX = f.x;
  const shoulderY = hipY - 52;
  const headY = shoulderY - 26;
  const isKo = f.state === STATE.ko;
  const isWin = f.state === STATE.win;

  ctx.save();
  ctx.translate(f.x, 0);
  ctx.scale(dir, 1);

  // Ground shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, GROUND_Y + 8, 46, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  if (isKo) {
    // Lying flat on the floor, weapon dropped beside them.
    ctx.fillStyle = def.dark;
    ctx.beginPath();
    ctx.roundRect(-84, GROUND_Y - 16, 168, 26, 12);
    ctx.fill();
    ctx.fillStyle = def.cloth;
    ctx.beginPath();
    ctx.roundRect(-60, GROUND_Y - 22, 110, 22, 10);
    ctx.fill();
    ctx.fillStyle = def.skin;
    ctx.beginPath();
    ctx.arc(96, GROUND_Y - 8, 17, 0, Math.PI * 2);
    ctx.fill();
    drawStars(ctx, 96, GROUND_Y - 46, time);
    ctx.restore();
    return;
  }

  const leanShift = pose.lean * 40;
  const hx = leanShift;
  const sx = leanShift * 1.4;

  // Legs: front leg forward, back leg planted.
  ctx.strokeStyle = def.dark;
  ctx.lineCap = 'round';
  ctx.lineWidth = def.width > 60 ? 17 : 13;
  const step = f.state === STATE.walk ? Math.sin(f.walkCycle) * 22 : 14;
  const frontX = 26 + step * 0.4;
  const backX = -24 - step * 0.3;
  ctx.beginPath();
  ctx.moveTo(hx, hipY);
  ctx.lineTo(frontX, feetY - 4);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(hx, hipY);
  ctx.lineTo(backX, feetY - 4);
  ctx.stroke();

  // Torso: gi top with belt.
  ctx.fillStyle = def.cloth;
  ctx.beginPath();
  ctx.roundRect(hx - 24, shoulderY, 48, hipY - shoulderY + 8, 12);
  ctx.fill();
  ctx.fillStyle = def.accent;
  ctx.fillRect(hx - 24, hipY - 12, 48, 9);
  // Gi lapel.
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(sx - 4, shoulderY + 4);
  ctx.lineTo(sx + 12, shoulderY + 30);
  ctx.stroke();

  // Arms. The striking arm extends with the attack; the other guards.
  const guardY = shoulderY + 18;
  const strikeX = 30 + pose.extend * (f.attack === 'kick' || f.attack === 'airKick' ? 20 : 62);
  const strikeY = guardY + (f.attack === 'kick' || f.attack === 'airKick' ? -6 : 2) - pose.extend * 6;
  ctx.strokeStyle = def.skin;
  ctx.lineWidth = 11;
  // Guard arm.
  ctx.beginPath();
  ctx.moveTo(sx + 6, guardY);
  ctx.lineTo(sx + 26, guardY + 16);
  ctx.stroke();
  // Striking arm.
  ctx.beginPath();
  ctx.moveTo(sx + 6, guardY - 4);
  ctx.lineTo(strikeX, strikeY);
  ctx.stroke();

  if (def.weapon === 'katana') {
    // Katana in the striking hand: blade flashes out with the swing.
    const bx = strikeX;
    const by = strikeY;
    const bladeLen = 58 + pose.extend * 34;
    const ang = -0.5 - pose.extend * 0.9;
    ctx.strokeStyle = '#e8ecf4';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + Math.cos(ang) * bladeLen, by + Math.sin(ang) * bladeLen);
    ctx.stroke();
    ctx.strokeStyle = '#ffb347';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + Math.cos(ang) * bladeLen * 0.7, by + Math.sin(ang) * bladeLen * 0.7);
    ctx.stroke();
    if (f.attack === 'special' && pose.extend > 0.6) {
      // Ember arc on the special.
      ctx.strokeStyle = 'rgba(255, 120, 40, 0.85)';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(bx, by, 92, -1.5, 0.4);
      ctx.stroke();
    }
  } else {
    // Bram's big glove on the striking fist; a shockwave ring on the slam.
    ctx.fillStyle = '#7a1f16';
    ctx.beginPath();
    ctx.arc(strikeX + 6, strikeY, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd682';
    ctx.fillRect(strikeX - 4, strikeY - 20, 20, 6);
    if (f.attack === 'special' && pose.extend > 0.6) {
      ctx.strokeStyle = 'rgba(125, 215, 255, 0.8)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(strikeX + 10, feetY - 6, 46, -Math.PI, 0);
      ctx.stroke();
    }
  }

  // Kicking leg replaces the front leg during a kick.
  if (f.attack === 'kick' || f.attack === 'airKick') {
    ctx.strokeStyle = def.dark;
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(hx, hipY);
    ctx.lineTo(30 + pose.extend * 66, feetY - 34 - pose.extend * 26);
    ctx.stroke();
  }

  // Head with hair / headband, and a blocking guard flash.
  ctx.fillStyle = def.skin;
  ctx.beginPath();
  ctx.arc(sx + 2, headY, 17, 0, Math.PI * 2);
  ctx.fill();
  if (def.id === 'kira') {
    ctx.fillStyle = '#1a1a22';
    ctx.beginPath();
    ctx.arc(sx + 2, headY - 4, 17, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = def.color;
    ctx.fillRect(sx - 15, headY - 12, 34, 7);
    ctx.beginPath();
    ctx.moveTo(sx - 14, headY - 9);
    ctx.lineTo(sx - 34 - Math.sin(time * 3) * 4, headY + 6);
    ctx.lineTo(sx - 30, headY + 14);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = '#1a1a22';
    ctx.fillRect(sx - 10, headY - 22, 24, 10);
    ctx.fillRect(sx - 2, headY - 30, 8, 10);
    ctx.fillStyle = def.color;
    ctx.fillRect(sx - 15, headY - 12, 30, 5);
  }
  // Eyes: determined, looking at the foe.
  ctx.fillStyle = '#111';
  ctx.fillRect(sx + 8, headY - 3, 4, 4);
  if (f.state === STATE.block) {
    ctx.strokeStyle = 'rgba(125, 215, 255, 0.9)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(sx + 30, headY + 8, 26, -1.2, 1.2);
    ctx.stroke();
  }
  if (isWin) {
    // Winner's fist raised.
    ctx.strokeStyle = def.skin;
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(sx + 6, guardY - 4);
    ctx.lineTo(sx + 26, guardY - 52);
    ctx.stroke();
  }
  ctx.restore();
}

function drawStars(ctx, x, y, time) {
  ctx.fillStyle = '#ffd682';
  for (let i = 0; i < 3; i += 1) {
    const a = time * 2 + (i * Math.PI * 2) / 3;
    const sx = x + Math.cos(a) * 22;
    const sy = y + Math.sin(a) * 8 - 6;
    ctx.beginPath();
    ctx.arc(sx, sy, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ---- HUD ----
function drawHud(ctx, match) {
  const [a, b] = match.fighters;
  // Health bars, mirrored.
  ctx.textAlign = 'left';
  drawFighterHud(ctx, a, 48, 26, 1);
  drawFighterHud(ctx, b, VIEW.width - 48, 26, -1);

  // Timer in the middle.
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.arc(640, 52, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd682';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(Math.ceil(match.timer)), 640, 54);

  // Round pips under the timer.
  for (let i = 0; i < 2; i += 1) {
    ctx.fillStyle = a.wins > i ? '#ffb347' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(612 - i * 22, 102, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = b.wins > i ? '#ffb347' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(668 + i * 22, 102, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText(`ROUND ${match.round}`, 640, 122);
}

function drawFighterHud(ctx, f, x, y, dir) {
  const w = 460;
  const x0 = dir === 1 ? x : x - w;
  ctx.textAlign = dir === 1 ? 'left' : 'right';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(f.def.name, dir === 1 ? x : x, y + 22);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.fillText(f.def.title, dir === 1 ? x : x, y + 40);
  bar(ctx, x0, y + 48, w, 22, f.hp / 100, f.hp > 30 ? f.def.color : '#ffcf3d');
  // Meter bar under the health bar.
  bar(ctx, x0, y + 74, w, 8, f.meter / 100, '#7dd7ff', 'rgba(0,0,0,0.4)');
  if (f.meter >= 50) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.beginPath();
    ctx.roundRect(x0 + w - 108, y + 86, 108, 16, 8);
    ctx.fill();
    ctx.fillStyle = '#ffd682';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SPECIAL READY', x0 + w - 54, y + 94);
    ctx.textBaseline = 'alphabetic';
  }
}

function drawBanner(ctx, match) {
  if (!match.banner) return;
  const big = match.phase === 'fight' && match.banner === 'FIGHT!';
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const scale = match.phase === 'roundEnd' || match.phase === 'matchEnd' ? 1 : 1;
  ctx.font = `900 ${Math.round(84 * scale)}px system-ui, sans-serif`;
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = match.phase === 'matchEnd' ? '#ffd682' : '#fff';
  ctx.fillText(match.banner, 640, big ? 300 : 280);
  ctx.shadowBlur = 0;
  if (match.bannerSub) {
    ctx.font = '600 24px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fillText(match.bannerSub, 640, 340);
  }
  ctx.restore();
}

function drawTitle(ctx, match, time) {
  ctx.fillStyle = 'rgba(10, 8, 24, 0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd682';
  ctx.font = '900 96px system-ui, sans-serif';
  ctx.shadowColor = 'rgba(255, 90, 40, 0.8)';
  ctx.shadowBlur = 30;
  ctx.fillText('EMBER CLASH', 640, 200);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fff';
  ctx.font = '600 26px system-ui, sans-serif';
  ctx.fillText('Two fighters. One rooftop. No mercy.', 640, 252);
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText('KIRA, the Crimson Ronin  —  versus  —  BRAM, the Azure Brawler', 640, 300);
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 24px system-ui, sans-serif';
  const blink = Math.sin(time * 4) > -0.2;
  if (blink) ctx.fillText('PRESS ENTER TO FIGHT', 640, 380);
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText('P1 — A/D move · W jump · S block · F jab · G kick · H special (50 meter)', 640, 470);
  ctx.fillText('P2 — ←/→ move · ↑ jump · ↓ block · , jab · . kick · / special (50 meter)', 640, 498);
  ctx.fillText('Best of 3 rounds · 60 second timer · M mute · R restart', 640, 526);
  ctx.restore();
}

function drawControlsFooter(ctx) {
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.fillRect(0, VIEW.height - 30, VIEW.width, 30);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('P1: A/D move · W jump · S block · F jab · G kick · H special      P2: ←/→ move · ↑ jump · ↓ block · , jab · . kick · / special', 640, VIEW.height - 15);
}

// ---- main render ----
export function render(ctx, match, time) {
  ctx.save();
  if (match.shake > 0) {
    ctx.translate((Math.random() - 0.5) * match.shake, (Math.random() - 0.5) * match.shake);
  }
  drawStage(ctx, time);
  // Draw the farther fighter first so the nearer one overlaps correctly.
  const [a, b] = match.fighters;
  const order = a.x < b.x ? [a, b] : [b, a];
  for (const f of order) drawFighter(ctx, f, time);
  drawParticles(ctx, match.particles);
  ctx.restore();

  if (match.phase !== 'title') {
    drawHud(ctx, match);
    drawControlsFooter(ctx);
    drawBanner(ctx, match);
  } else {
    drawTitle(ctx, match, time);
  }

  if (match.phase === 'matchEnd') {
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    drawBanner(ctx, match);
  }
}
