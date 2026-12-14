// particles.js — splash droplets, expanding ripples, rising bubbles, and the
// golden sparkle burst when a rare fish lands. One small pool, updated per frame.

export class Particles {
  constructor() {
    this.drops = [];
    this.rings = [];
    this.sparks = [];
  }

  splash(x, y, count = 22, power = 1) {
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.7;
      const speed = (90 + Math.random() * 230) * power;
      this.drops.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.55 + Math.random() * 0.5,
        age: 0,
        size: 1.6 + Math.random() * 3.2,
      });
    }
    this.ripple(x, y, 26 * power);
  }

  ripple(x, y, radius = 30) {
    this.rings.push({ x, y, radius: radius * 0.35, max: radius * 2.6, age: 0, life: 1.5 });
  }

  sparkle(x, y, count = 26) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 40 + Math.random() * 150;
      this.sparks.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 60,
        age: 0,
        life: 0.7 + Math.random() * 0.7,
        size: 2 + Math.random() * 3.4,
      });
    }
  }

  bubbles(x, y, count = 6) {
    for (let i = 0; i < count; i++) {
      this.drops.push({
        x: x + (Math.random() - 0.5) * 40, y: y + Math.random() * 26,
        vx: (Math.random() - 0.5) * 16, vy: -34 - Math.random() * 40,
        life: 0.9, age: 0, size: 1.4 + Math.random() * 2.4, bubble: true,
      });
    }
  }

  update(dt) {
    for (const drop of this.drops) {
      drop.age += dt;
      if (!drop.bubble) drop.vy += 760 * dt;
      drop.x += drop.vx * dt;
      drop.y += drop.vy * dt;
    }
    this.drops = this.drops.filter((d) => d.age < d.life);
    for (const ring of this.rings) {
      ring.age += dt;
      ring.radius += (ring.max - ring.radius) * dt * 1.9;
    }
    this.rings = this.rings.filter((r) => r.age < r.life);
    for (const spark of this.sparks) {
      spark.age += dt;
      spark.vy += 190 * dt;
      spark.x += spark.vx * dt;
      spark.y += spark.vy * dt;
    }
    this.sparks = this.sparks.filter((s) => s.age < s.life);
  }

  draw(ctx) {
    for (const ring of this.rings) {
      const fade = 1 - ring.age / ring.life;
      ctx.strokeStyle = `rgba(230,246,255,${0.55 * fade})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(ring.x, ring.y, ring.radius, ring.radius * 0.24, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (const drop of this.drops) {
      const fade = 1 - drop.age / drop.life;
      ctx.fillStyle = drop.bubble
        ? `rgba(210,240,255,${0.5 * fade})`
        : `rgba(235,250,255,${0.9 * fade})`;
      ctx.beginPath();
      ctx.arc(drop.x, drop.y, drop.size, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const spark of this.sparks) {
      const fade = 1 - spark.age / spark.life;
      ctx.fillStyle = `rgba(255,211,92,${fade})`;
      ctx.save();
      ctx.translate(spark.x, spark.y);
      ctx.rotate(spark.age * 5);
      ctx.fillRect(-spark.size, -spark.size * 0.32, spark.size * 2, spark.size * 0.64);
      ctx.fillRect(-spark.size * 0.32, -spark.size, spark.size * 0.64, spark.size * 2);
      ctx.restore();
    }
  }
}
