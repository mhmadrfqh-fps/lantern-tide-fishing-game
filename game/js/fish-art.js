// fish-art.js — hand-painted canvas silhouettes: each species drawn from its own
// proportions and palette (bands, spots, scales, whiskers, koi patches, a glowing
// eel), plus the angler on the pier, the paper lantern, and the bobber.

function bodyPath(ctx, len, depth) {
  const h = len * depth;
  ctx.beginPath();
  ctx.moveTo(len * 0.5, 0);                                   // nose
  ctx.bezierCurveTo(len * 0.28, -h * 0.62, -len * 0.18, -h * 0.58, -len * 0.38, -h * 0.16);
  ctx.lineTo(-len * 0.38, h * 0.16);
  ctx.bezierCurveTo(-len * 0.18, h * 0.58, len * 0.28, h * 0.62, len * 0.5, 0);
  ctx.closePath();
}

function tailPath(ctx, len, depth, wag) {
  const h = len * depth;
  ctx.beginPath();
  ctx.moveTo(-len * 0.36, 0);
  ctx.quadraticCurveTo(-len * 0.5, -h * 0.55 + wag, -len * 0.58, -h * 0.72 + wag);
  ctx.quadraticCurveTo(-len * 0.52, wag * 0.4, -len * 0.58, h * 0.72 + wag);
  ctx.quadraticCurveTo(-len * 0.5, h * 0.55 + wag, -len * 0.36, 0);
  ctx.closePath();
}

// Draws one fish centred at (x, y), head toward +x when flip is 1.
export function drawFish(ctx, species, x, y, len, flip = 1, wiggle = 0, alpha = 1) {
  const look = species.look;
  const h = len * look.depth;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip, 1);
  ctx.rotate(Math.sin(wiggle) * 0.05);
  ctx.globalAlpha = alpha;

  if (look.pattern === 'glow') {                              // moon eel halo
    const halo = ctx.createRadialGradient(0, 0, 4, 0, 0, len * 0.62);
    halo.addColorStop(0, 'rgba(150,180,255,0.5)');
    halo.addColorStop(1, 'rgba(150,180,255,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(-len * 0.65, -len * 0.4, len * 1.3, len * 0.8);
  }

  ctx.fillStyle = look.fin;                                   // tail + dorsal fin
  tailPath(ctx, len, look.depth, Math.sin(wiggle * 2.2) * h * 0.22);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(len * 0.12, -h * 0.42);
  ctx.quadraticCurveTo(-len * 0.08, -h * 0.95, -len * 0.3, -h * 0.34);
  ctx.quadraticCurveTo(-len * 0.05, -h * 0.3, len * 0.12, -h * 0.42);
  ctx.fill();

  const gradient = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  gradient.addColorStop(0, look.back);
  gradient.addColorStop(0.55, look.back);
  gradient.addColorStop(1, look.belly);
  bodyPath(ctx, len, look.depth);
  ctx.fillStyle = gradient;
  ctx.fill();

  ctx.save();                                                 // patterns, clipped to body
  bodyPath(ctx, len, look.depth);
  ctx.clip();
  ctx.fillStyle = look.stripe;
  if (look.pattern === 'bands') {
    ctx.globalAlpha = alpha * 0.55;
    for (let i = 0; i < 4; i++) ctx.fillRect(len * (0.22 - i * 0.17), -h * 0.6, len * 0.055, h * 1.2);
  } else if (look.pattern === 'spots') {
    ctx.globalAlpha = alpha * 0.6;
    const spots = [[0.3, -0.18], [0.12, 0.1], [-0.02, -0.24], [-0.16, 0.05], [-0.28, -0.12], [0.2, 0.24], [-0.08, 0.28]];
    for (const [sx, sy] of spots) {
      ctx.beginPath();
      ctx.arc(len * sx, h * sy, len * 0.045, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (look.pattern === 'scales' || look.pattern === 'glass') {
    ctx.globalAlpha = alpha * (look.pattern === 'glass' ? 0.35 : 0.4);
    ctx.strokeStyle = look.stripe;
    ctx.lineWidth = Math.max(1, len * 0.012);
    for (let row = -1; row <= 1; row++) {
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.arc(len * (0.3 - i * 0.13), h * row * 0.3, len * 0.075, 0.3, Math.PI - 0.3);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = alpha * 0.8;                            // lateral line
    ctx.fillRect(-len * 0.38, -1.2, len * 0.82, 2.4);
  } else if (look.pattern === 'koi') {
    const patches = [[0.28, -0.15, 0.13], [0.02, 0.12, 0.16], [-0.24, -0.1, 0.11]];
    for (const [px, py, pr] of patches) {
      ctx.beginPath();
      ctx.ellipse(len * px, h * py, len * pr, h * pr * 1.15, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (look.pattern === 'glow') {
    ctx.fillStyle = '#cfe0ff';
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.arc(len * (0.36 - i * 0.12), Math.sin(i * 1.7) * h * 0.16, len * 0.02, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  ctx.globalAlpha = alpha;

  ctx.fillStyle = look.fin;                                   // pectoral fin, gill, eye
  ctx.beginPath();
  ctx.ellipse(len * 0.14, h * 0.28, len * 0.11, h * 0.2, 0.7 + Math.sin(wiggle * 2.2) * 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,30,40,0.35)';
  ctx.lineWidth = Math.max(1, len * 0.014);
  ctx.beginPath();
  ctx.arc(len * 0.3, 0, h * 0.42, -1.1, 1.1);
  ctx.stroke();
  ctx.fillStyle = '#10202e';
  ctx.beginPath();
  ctx.arc(len * 0.38, -h * 0.14, Math.max(1.6, len * 0.032), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(len * 0.39, -h * 0.17, Math.max(0.7, len * 0.012), 0, Math.PI * 2);
  ctx.fill();

  if (look.pattern === 'whiskers') {                          // catfish barbels
    ctx.strokeStyle = look.stripe;
    ctx.lineWidth = Math.max(1.2, len * 0.016);
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.48, h * 0.08 * side);
      ctx.quadraticCurveTo(len * 0.66, h * 0.3 * side, len * 0.6, h * 0.62 * side);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// The angler: straw hat, teal coat, seated on the pier edge. `lean` bends the
// torso (charging / fighting), `armLift` raises the rod arm.
export function drawAngler(ctx, x, y, lean = 0, armLift = 0, t = 0) {
  ctx.save();
  ctx.translate(x, y);
  const bob = Math.sin(t * 1.6) * 1.5;
  ctx.translate(0, bob);
  ctx.fillStyle = '#243447';                                  // seated legs
  ctx.beginPath();
  ctx.ellipse(14, 6, 30, 11, 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#17303a';
  ctx.fillRect(30, 2, 12, 34);                                // shin over the edge
  ctx.fillStyle = '#0f222b';
  ctx.fillRect(28, 34, 20, 8);                                // boot

  ctx.save();
  ctx.rotate(lean);
  const coat = ctx.createLinearGradient(0, -86, 0, 8);
  coat.addColorStop(0, '#2e7d7b');
  coat.addColorStop(1, '#1c4f52');
  ctx.fillStyle = coat;                                       // coat torso
  ctx.beginPath();
  ctx.moveTo(-20, 8);
  ctx.quadraticCurveTo(-26, -52, -8, -80);
  ctx.quadraticCurveTo(10, -88, 20, -72);
  ctx.quadraticCurveTo(28, -34, 22, 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e8b48f';                                  // head
  ctx.beginPath();
  ctx.arc(6, -92, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9a441';                                  // straw hat
  ctx.beginPath();
  ctx.ellipse(6, -102, 30, 7, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(6, -108, 16, 9, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b23a2e';
  ctx.fillRect(-10, -106, 32, 5);                             // hat band

  const shoulderX = 16, shoulderY = -66;                      // rod arm
  const handX = shoulderX + 44, handY = shoulderY + 16 - armLift * 46;
  ctx.strokeStyle = '#256664';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(shoulderX, shoulderY);
  ctx.quadraticCurveTo(shoulderX + 26, shoulderY + 22 - armLift * 20, handX, handY);
  ctx.stroke();
  ctx.fillStyle = '#e8b48f';
  ctx.beginPath();
  ctx.arc(handX, handY, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1c4f52';                               // resting arm
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(-12, -62);
  ctx.quadraticCurveTo(-24, -30, -6, -8);
  ctx.stroke();
  ctx.restore();
  ctx.restore();
  return { x: x + 60, y: y - 50 - armLift * 46 + bob };
}

// A glowing paper lantern on a post; returns its centre for reflections.
export function drawLantern(ctx, x, y, t, lit = 1) {
  ctx.save();
  ctx.fillStyle = '#3a2c20';
  ctx.fillRect(x - 3, y, 6, 92);
  ctx.fillRect(x - 3, y - 6, 44, 6);
  const sway = Math.sin(t * 1.3) * 3;
  const lx = x + 38 + sway, ly = y + 26;
  ctx.strokeStyle = '#3a2c20';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 38, y);
  ctx.lineTo(lx, ly - 22);
  ctx.stroke();
  if (lit > 0.03) {
    const glow = ctx.createRadialGradient(lx, ly, 4, lx, ly, 120 * lit);
    glow.addColorStop(0, `rgba(255,190,100,${0.5 * lit})`);
    glow.addColorStop(1, 'rgba(255,190,100,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lx - 130, ly - 130, 260, 260);
  }
  const paper = ctx.createRadialGradient(lx - 6, ly - 8, 4, lx, ly, 30);
  paper.addColorStop(0, lit > 0.4 ? '#ffe9bb' : '#e8dcc4');
  paper.addColorStop(1, lit > 0.4 ? '#f29b4a' : '#b8a888');
  ctx.fillStyle = paper;
  ctx.beginPath();
  ctx.ellipse(lx, ly, 21, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(146,84,32,0.55)';
  ctx.lineWidth = 1.4;
  for (const k of [-0.66, -0.33, 0, 0.33, 0.66]) {
    ctx.beginPath();
    ctx.ellipse(lx, ly, Math.max(2, 21 * Math.sqrt(1 - k * k)), 26, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#5e3a1e';
  ctx.fillRect(lx - 9, ly - 30, 18, 6);
  ctx.fillRect(lx - 9, ly + 24, 18, 6);
  ctx.restore();
  return { x: lx, y: ly };
}

export function drawBobber(ctx, x, y, dip = 0) {
  ctx.save();
  ctx.translate(x, y + dip);
  ctx.fillStyle = '#f4f1e6';
  ctx.beginPath();
  ctx.arc(0, 0, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d93b2e';
  ctx.beginPath();
  ctx.arc(0, 0, 9, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-1.6, -17, 3.2, 9);
  ctx.fillStyle = '#ffd35c';
  ctx.beginPath();
  ctx.arc(0, -18, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
