// scenery.js — the painted world behind the fishing: a sky that follows the hour,
// sun or moon, drifting clouds, layered headlands, glittering water with a lantern
// reflection, ambient fish shadows below the surface, and each spot's shoreline
// (pier boards, coral rocks, or mangrove roots).

export const VIEW = { width: 1280, height: 800, waterY: 468, pierY: 524, anglerX: 212 };

function mix(hexA, hexB, k) {
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const r = Math.round(((a >> 16) & 255) + (((b >> 16) & 255) - ((a >> 16) & 255)) * k);
  const g = Math.round(((a >> 8) & 255) + (((b >> 8) & 255) - ((a >> 8) & 255)) * k);
  const bl = Math.round((a & 255) + ((b & 255) - (a & 255)) * k);
  return `rgb(${r},${g},${bl})`;
}

function drawSky(ctx, spot, phase, t) {
  const { width, waterY } = VIEW;
  const sky = ctx.createLinearGradient(0, 0, 0, waterY);
  sky.addColorStop(0, mix(spot.skyTop, phase.skyTop, 0.55));
  sky.addColorStop(0.72, mix(spot.skyLow, phase.skyLow, 0.55));
  sky.addColorStop(1, mix(spot.skyLow, '#ffe3b0', 0.35));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, waterY + 2);

  if (phase.dark > 0.45) {                                    // stars come out
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 90; i++) {
      const sx = (i * 173.3) % width;
      const sy = (i * 97.7) % (waterY * 0.72);
      const twinkle = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.4 + i));
      ctx.globalAlpha = twinkle * (phase.dark - 0.4);
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  const sunX = 980, sunY = waterY - 60 - phase.sun * 300;     // sun, or the moon at night
  if (phase.id === 'night') {
    const moonGlow = ctx.createRadialGradient(980, 118, 8, 980, 118, 130);
    moonGlow.addColorStop(0, 'rgba(220,232,255,0.55)');
    moonGlow.addColorStop(1, 'rgba(220,232,255,0)');
    ctx.fillStyle = moonGlow;
    ctx.fillRect(830, 0, 300, 270);
    ctx.fillStyle = '#eef3ff';
    ctx.beginPath();
    ctx.arc(980, 118, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(180,196,226,0.7)';
    for (const [cx, cy, cr] of [[968, 106, 7], [992, 128, 5], [976, 134, 4]]) {
      ctx.beginPath();
      ctx.arc(cx, cy, cr, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 260);
    glow.addColorStop(0, 'rgba(255,214,140,0.85)');
    glow.addColorStop(0.25, 'rgba(255,178,92,0.4)');
    glow.addColorStop(1, 'rgba(255,178,92,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 280, sunY - 280, 560, 560);
    ctx.fillStyle = '#fff3cf';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 40, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = phase.dark > 0.4 ? 'rgba(40,58,92,0.75)' : 'rgba(255,244,226,0.8)';
  for (let i = 0; i < 6; i++) {                               // slow parallax clouds
    const cx = ((i * 263 + t * (6 + i * 2.2)) % (width + 340)) - 170;
    const cy = 56 + (i % 3) * 58 + Math.sin(t * 0.3 + i) * 4;
    const s = 0.75 + (i % 3) * 0.3;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 86 * s, 20 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 52 * s, cy + 6 * s, 62 * s, 16 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 56 * s, cy + 8 * s, 54 * s, 14 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Two headland layers; the far one hazier, both tinted by the hour.
  const far = mix('#5d7d9e', '#16283f', phase.dark);
  const near = mix('#33506e', '#0d1c2e', phase.dark);
  ctx.fillStyle = far;
  ctx.beginPath();
  ctx.moveTo(0, waterY);
  ctx.quadraticCurveTo(240, waterY - 128, 520, waterY - 62);
  ctx.quadraticCurveTo(820, waterY - 150, 1080, waterY - 70);
  ctx.quadraticCurveTo(1210, waterY - 40, width, waterY - 56);
  ctx.lineTo(width, waterY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = near;
  ctx.beginPath();
  ctx.moveTo(560, waterY);
  ctx.quadraticCurveTo(820, waterY - 84, 1060, waterY - 34);
  ctx.quadraticCurveTo(1180, waterY - 14, width, waterY - 26);
  ctx.lineTo(width, waterY);
  ctx.closePath();
  ctx.fill();

  if (spot.shore === 'mangrove') {                            // distant mangrove fringe
    ctx.fillStyle = mix('#1e3a30', '#08150f', phase.dark);
    for (let i = 0; i < 26; i++) {
      const mx = 620 + i * 26;
      const mh = 34 + ((i * 37) % 30);
      ctx.beginPath();
      ctx.ellipse(mx, waterY - mh, 30, mh * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawWater(ctx, spot, phase, t, lantern) {
  const { width, height, waterY } = VIEW;
  const water = ctx.createLinearGradient(0, waterY, 0, height);
  water.addColorStop(0, mix(spot.waterTop, phase.skyLow, 0.22));
  water.addColorStop(0.35, spot.waterTop);
  water.addColorStop(1, spot.waterDeep);
  ctx.fillStyle = water;
  ctx.fillRect(0, waterY, width, height - waterY);

  // Glitter path under the sun/moon.
  const glitterX = 980;
  for (let i = 0; i < 70; i++) {
    const row = (i * 53.7) % (height - waterY - 16);
    const spread = 26 + row * 0.55;
    const gx = glitterX + Math.sin(i * 12.9 + t * 2.2) * spread;
    const gy = waterY + 8 + row;
    const w = 12 + ((i * 29) % 34) * (0.4 + row / 300);
    ctx.fillStyle = phase.id === 'night'
      ? `rgba(200,222,255,${0.16 + 0.2 * Math.abs(Math.sin(t * 2 + i))})`
      : `rgba(255,214,150,${0.14 + 0.26 * Math.abs(Math.sin(t * 2.4 + i))})`;
    ctx.fillRect(gx - w / 2, gy, w, 2.6);
  }

  // Lantern reflection: a trembling amber column.
  if (lantern && phase.dark > 0.08) {
    for (let i = 0; i < 26; i++) {
      const ry = waterY + 6 + i * 11;
      const wobble = Math.sin(t * 3 + i * 1.4) * (4 + i * 0.8);
      const w = 30 + i * 2.4;
      ctx.fillStyle = `rgba(255,178,92,${0.34 * phase.dark * (1 - i / 30)})`;
      ctx.fillRect(lantern.x + wobble - w / 2, ry, w, 3.4);
    }
  }

  // Rolling surface lines, three depths drifting at three speeds.
  for (let layer = 0; layer < 3; layer++) {
    ctx.strokeStyle = `rgba(235,248,255,${0.28 - layer * 0.07})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    const baseY = waterY + 4 + layer * 34;
    for (let x = 0; x <= width; x += 16) {
      const y = baseY + Math.sin(x * 0.018 + t * (1.6 + layer * 0.5) + layer * 2) * (2.6 + layer);
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Ambient fish shadows cruising below the surface.
  ctx.fillStyle = 'rgba(8,32,48,0.4)';
  for (let i = 0; i < 6; i++) {
    const speed = 14 + (i % 3) * 9;
    const fx = ((i * 331 + t * speed) % (width + 240)) - 120;
    const fy = waterY + 74 + (i % 4) * 52 + Math.sin(t * 1.3 + i * 2) * 7;
    const len = 44 + (i % 3) * 20;
    ctx.save();
    ctx.translate(fx, fy);
    ctx.beginPath();
    ctx.ellipse(0, 0, len / 2, len * 0.13, 0, 0, Math.PI * 2);
    ctx.moveTo(-len / 2, 0);
    ctx.lineTo(-len * 0.72, -len * 0.16 + Math.sin(t * 6 + i) * 3);
    ctx.lineTo(-len * 0.72, len * 0.16 - Math.sin(t * 6 + i) * 3);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawShore(ctx, spot, phase, t) {
  const { waterY, pierY } = VIEW;
  const wood = mix('#7a5a3c', '#2e2118', phase.dark * 0.7);
  const woodDark = mix('#5b4128', '#20160f', phase.dark * 0.7);

  if (spot.shore === 'reef') {                                // coral rocks right of pier
    for (const [rx, ry, rr] of [[1058, 512, 66], [1150, 540, 84], [972, 548, 46]]) {
      ctx.fillStyle = mix('#4e5e66', '#1a262c', phase.dark * 0.7);
      ctx.beginPath();
      ctx.ellipse(rx, ry, rr, rr * 0.52, 0, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,125,107,0.85)';              // coral fans
      for (let i = 0; i < 5; i++) {
        const cx = rx - rr * 0.6 + i * rr * 0.3;
        ctx.beginPath();
        ctx.ellipse(cx, ry - rr * 0.34, 9, 15 + (i % 2) * 7, (i - 2) * 0.24, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  if (spot.shore === 'mangrove') {                            // arching roots
    ctx.strokeStyle = mix('#3d2c1e', '#140d08', phase.dark * 0.7);
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const rx = 1020 + i * 52;
      ctx.beginPath();
      ctx.moveTo(rx, waterY + 92);
      ctx.quadraticCurveTo(rx + 18, waterY + 6, rx + 44, waterY - 66 - (i % 2) * 26);
      ctx.stroke();
    }
    ctx.fillStyle = mix('#24503c', '#0a1f16', phase.dark * 0.7);
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.ellipse(1046 + i * 46, waterY - 96 - (i % 3) * 22, 58, 34, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // The pier itself: planks, posts into the water, a crate and a bucket.
  for (const px of [36, 150, 300]) {
    ctx.fillStyle = woodDark;
    ctx.fillRect(px, pierY, 16, 150);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(px - 8, waterY + 44 + Math.sin(t * 2 + px) * 2, 32, 3);
  }
  ctx.fillStyle = wood;
  ctx.fillRect(0, pierY - 14, 348, 16);
  ctx.strokeStyle = 'rgba(40,24,12,0.5)';
  ctx.lineWidth = 2;
  for (let x = 8; x < 348; x += 42) {
    ctx.beginPath();
    ctx.moveTo(x, pierY - 14);
    ctx.lineTo(x, pierY + 2);
    ctx.stroke();
  }
  ctx.fillStyle = woodDark;
  ctx.fillRect(0, pierY + 2, 348, 9);
  ctx.fillStyle = mix('#8a6a44', '#33241a', phase.dark * 0.7);  // crate
  ctx.fillRect(38, pierY - 58, 52, 44);
  ctx.strokeStyle = 'rgba(40,24,12,0.65)';
  ctx.strokeRect(38, pierY - 58, 52, 44);
  ctx.beginPath();
  ctx.moveTo(38, pierY - 58);
  ctx.lineTo(90, pierY - 14);
  ctx.moveTo(90, pierY - 58);
  ctx.lineTo(38, pierY - 14);
  ctx.stroke();
  ctx.fillStyle = '#9db8c4';                                  // bucket
  ctx.beginPath();
  ctx.moveTo(112, pierY - 40);
  ctx.lineTo(142, pierY - 40);
  ctx.lineTo(138, pierY - 14);
  ctx.lineTo(116, pierY - 14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(90,160,190,0.9)';
  ctx.fillRect(114, pierY - 40, 26, 5);
}

export function drawScene(ctx, spot, phase, t, lantern) {
  drawSky(ctx, spot, phase, t);
  drawWater(ctx, spot, phase, t, lantern);
  drawShore(ctx, spot, phase, t);
}
