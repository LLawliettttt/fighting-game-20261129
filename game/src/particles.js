// Particles: hit sparks, ember trails, dust puffs and the KO shockwave.
// Everything here is spawned by combat events and drawn by render.js.
export function spawnSparks(particles, x, y, color, count, speed = 320) {
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const v = speed * (0.4 + Math.random() * 0.8);
    particles.push({
      kind: 'spark',
      x, y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v - 60,
      life: 0.28 + Math.random() * 0.22,
      maxLife: 0.5,
      size: 2 + Math.random() * 3,
      color,
    });
  }
}

export function spawnEmberTrail(particles, x, y, color) {
  particles.push({
    kind: 'ember',
    x: x + (Math.random() - 0.5) * 24,
    y: y + (Math.random() - 0.5) * 40,
    vx: (Math.random() - 0.5) * 40,
    vy: -40 - Math.random() * 60,
    life: 0.5,
    maxLife: 0.5,
    size: 3 + Math.random() * 4,
    color,
  });
}

export function spawnDust(particles, x, y, count = 6) {
  for (let i = 0; i < count; i += 1) {
    particles.push({
      kind: 'dust',
      x: x + (Math.random() - 0.5) * 30,
      y: y - Math.random() * 6,
      vx: (Math.random() - 0.5) * 90,
      vy: -20 - Math.random() * 50,
      life: 0.4 + Math.random() * 0.3,
      maxLife: 0.7,
      size: 4 + Math.random() * 6,
      color: '#c9b18c',
    });
  }
}

export function spawnRing(particles, x, y, color) {
  particles.push({
    kind: 'ring', x, y, vx: 0, vy: 0,
    life: 0.45, maxLife: 0.45, size: 10, color,
  });
}

export function updateParticles(particles, dt) {
  for (let i = particles.length - 1; i >= 0; i -= 1) {
    const p = particles[i];
    p.life -= dt;
    if (p.life <= 0) {
      particles.splice(i, 1);
      continue;
    }
    if (p.kind === 'spark' || p.kind === 'ember') p.vy += 500 * dt;
    if (p.kind === 'dust') p.vy -= 30 * dt;
    if (p.kind === 'ring') p.size += 620 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
}

export function drawParticles(ctx, particles) {
  for (const p of particles) {
    const alpha = Math.max(0, p.life / p.maxLife);
    if (p.kind === 'ring') {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      continue;
    }
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    if (p.kind === 'spark') {
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    } else if (p.kind === 'ember') {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.5 + alpha * 0.5), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
