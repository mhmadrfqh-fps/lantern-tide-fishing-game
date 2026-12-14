// ui-panels.js — everything drawn over the water: the slim top HUD (clock, spot,
// counted catch, day value, target), title screen with spot cards, cast-power and
// line-tension meters, the catch card, the log & shop ledger, and the day-end
// summary. Panels stay at the edges so the water stays the picture.

import { drawFish } from './fish-art.js';
import { GEAR, SPOTS, DAY_TARGET_COINS } from './species.js';

export const INK = '#f4ead2';
export const AMBER = '#ffb35c';
export const PANEL = 'rgba(10,26,40,0.82)';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function panel(ctx, x, y, w, h, r = 14) {
  ctx.fillStyle = PANEL;
  roundRect(ctx, x, y, w, h, r);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,179,92,0.45)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

export function label(ctx, text, x, y, size = 20, color = INK, align = 'left', weight = '600') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}

export function clockText(minutes) {
  const h = Math.floor(minutes / 60);
  const m = Math.floor(minutes % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

// Slim top bar: spot + phase + clock on the left, counted catch and the day's
// worth on the right, target progress in the middle.
export function drawHud(ctx, view) {
  panel(ctx, 18, 16, 1244, 58, 16);
  label(ctx, `${view.spot.name}`, 42, 38, 24, AMBER);
  label(ctx, `${view.phase.name} · ${clockText(view.minutes)}`, 42, 62, 16, '#b9d2e0', 'left', '400');
  label(ctx, `Caught ${view.caughtCount}`, 920, 38, 24, INK, 'right');
  label(ctx, `Day value ${view.dayValue}c`, 920, 62, 16, '#ffe1ae', 'right', '400');
  label(ctx, `Coins ${view.coins}c`, 1218, 38, 24, '#ffd35c', 'right');
  label(ctx, view.muted ? 'muted (M)' : 'L log & shop · P pause', 1218, 62, 15, '#9fc0d4', 'right', '400');

  const barX = 420, barW = 230;                               // target progress
  label(ctx, `Target ${DAY_TARGET_COINS}c`, barX + barW / 2, 33, 15, '#b9d2e0', 'center', '400');
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  roundRect(ctx, barX, 46, barW, 13, 6);
  ctx.fill();
  const k = Math.min(1, view.dayValue / DAY_TARGET_COINS);
  ctx.fillStyle = k >= 1 ? '#8fe3a8' : AMBER;
  if (k > 0.01) {
    roundRect(ctx, barX, 46, barW * k, 13, 6);
    ctx.fill();
  }
}

// A vertical meter with a labelled danger zone; used for cast power and tension.
export function drawMeter(ctx, x, y, w, h, value, title, dangerFrom = 0.82) {
  panel(ctx, x - 24, y - 40, w + 48, h + 58, 12);
  label(ctx, title, x + w / 2, y - 20, 16, INK, 'center');
  ctx.fillStyle = 'rgba(255,255,255,0.13)';
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.fillStyle = 'rgba(217,59,46,0.5)';
  const dangerHeight = h * (1 - dangerFrom);                  // top slice of the meter
  ctx.fillRect(x, y, w, dangerHeight);
  const filled = h * Math.min(1, Math.max(0, value));
  const grad = ctx.createLinearGradient(0, y + h, 0, y);
  grad.addColorStop(0, '#57c7a3');
  grad.addColorStop(0.65, '#ffd35c');
  grad.addColorStop(1, '#d93b2e');
  ctx.fillStyle = grad;
  if (filled > 4) {
    roundRect(ctx, x, y + h - filled, w, filled, 8);
    ctx.fill();
  }
}

export function drawBanner(ctx, text, sub = '', color = INK) {
  const w = Math.max(430, text.length * 17 + 70);
  panel(ctx, 640 - w / 2, 96, w, sub ? 86 : 62, 16);
  label(ctx, text, 640, sub ? 128 : 127, 30, color, 'center');
  if (sub) label(ctx, sub, 640, 160, 17, '#cfe3ee', 'center', '400');
}

export function drawTitle(ctx, selectedSpot, t) {
  ctx.fillStyle = 'rgba(6,18,30,0.34)';
  ctx.fillRect(0, 0, 1280, 800);
  label(ctx, 'LANTERN TIDE', 640, 128, 84, '#ffe9bb', 'center', '700');
  label(ctx, 'One day, three waters, a lantern to fish by.', 640, 182, 24, '#e8f2f8', 'center', '400');
  label(ctx, `Sell ${DAY_TARGET_COINS} coins of fish before 21:00. Read the bite, ease the line, land the day.`,
    640, 216, 19, '#cfe3ee', 'center', '400');

  const cardW = 356, cardH = 148, gap = 26, startX = 640 - (cardW * 3 + gap * 2) / 2;
  SPOTS.forEach((spot, i) => {
    const x = startX + i * (cardW + gap);
    const y = 556;
    const selected = i === selectedSpot;
    ctx.fillStyle = selected ? 'rgba(24,52,74,0.94)' : 'rgba(10,26,40,0.82)';
    roundRect(ctx, x, y, cardW, cardH, 16);
    ctx.fill();
    ctx.strokeStyle = selected ? AMBER : 'rgba(255,179,92,0.35)';
    ctx.lineWidth = selected ? 3.4 : 1.6;
    ctx.stroke();
    const swatch = ctx.createLinearGradient(x, y, x, y + 44);
    swatch.addColorStop(0, spot.skyLow);
    swatch.addColorStop(1, spot.waterTop);
    ctx.fillStyle = swatch;
    roundRect(ctx, x + 14, y + 14, cardW - 28, 40, 9);
    ctx.fill();
    label(ctx, `${spot.key} · ${spot.name}`, x + 18, y + 76, 25, selected ? '#ffe1ae' : INK);
    wrapText(ctx, spot.blurb, x + 18, y + 104, cardW - 36, 19, 15, '#b9d2e0');
  });
  const pulse = 0.75 + Math.sin(t * 3.2) * 0.25;
  ctx.globalAlpha = pulse;
  label(ctx, 'Press Enter or click to start fishing', 640, 748, 25, '#ffd35c', 'center');
  ctx.globalAlpha = 1;
}

export function wrapText(ctx, text, x, y, maxWidth, lineHeight, size = 16, color = INK) {
  ctx.font = `400 ${size}px Georgia, serif`;
  const words = text.split(' ');
  let line = '';
  let cy = y;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      label(ctx, line, x, cy, size, color, 'left', '400');
      line = word;
      cy += lineHeight;
    } else line = trial;
  }
  if (line) label(ctx, line, x, cy, size, color, 'left', '400');
  return cy;
}

// The landed fish, big and proud, with its weight and price.
export function drawCatchCard(ctx, entry, t) {
  const w = 520, h = 330, x = 640 - w / 2, y = 210;
  panel(ctx, x, y, w, h, 20);
  label(ctx, entry.species.rare ? '★ RARE CATCH ★' : 'CAUGHT!', 640, y + 44, 30,
    entry.species.rare ? '#ffd35c' : AMBER, 'center', '700');
  const bobY = y + 140 + Math.sin(t * 2.4) * 5;
  drawFish(ctx, entry.species, 640, bobY, Math.min(330, entry.species.look.len * 2.1), 1, t * 3);
  label(ctx, entry.species.name, 640, y + 228, 36, INK, 'center', '700');
  label(ctx, `${entry.kg.toFixed(2)} kg · worth ${entry.price} coins`, 640, y + 268, 23, '#ffe1ae', 'center', '400');
  label(ctx, `${entry.spotName} · ${entry.phaseName} — press Space to cast again`, 640, y + 302, 16, '#9fc0d4', 'center', '400');
}

// Log & shop ledger. Returns clickable button rectangles for the game to hit-test.
export function drawLogShop(ctx, view) {
  const buttons = [];
  ctx.fillStyle = 'rgba(5,14,24,0.55)';
  ctx.fillRect(0, 0, 1280, 800);
  panel(ctx, 120, 92, 1040, 616, 20);
  label(ctx, 'Catch Log & Tackle Shop', 160, 140, 34, '#ffe9bb', 'left', '700');
  label(ctx, `Day value ${view.dayValue}c · Coins ${view.coins}c · Target ${DAY_TARGET_COINS}c`,
    1120, 140, 21, '#ffd35c', 'right');

  label(ctx, `Today's catch (${view.log.length})`, 160, 188, 21, AMBER);
  if (view.log.length === 0) {
    label(ctx, 'Nothing yet. The water is patient; be patient back.', 160, 226, 18, '#b9d2e0', 'left', '400');
  }
  view.log.slice(-9).forEach((entry, i) => {
    const y = 224 + i * 40;
    drawFish(ctx, entry.species, 206, y, 62, 1, i * 1.7);
    label(ctx, entry.species.name, 252, y, 19, entry.species.rare ? '#ffd35c' : INK);
    label(ctx, `${entry.kg.toFixed(2)} kg`, 500, y, 18, '#b9d2e0', 'right', '400');
    label(ctx, `${entry.price}c`, 580, y, 19, '#ffe1ae', 'right');
    label(ctx, entry.sold ? 'sold' : 'in creel', 660, y, 15, entry.sold ? '#8fe3a8' : '#9fc0d4', 'right', '400');
  });
  const creelValue = view.log.filter((e) => !e.sold).reduce((s, e) => s + e.price, 0);
  const sellRect = { x: 160, y: 612, w: 300, h: 56, action: 'sell' };
  ctx.fillStyle = creelValue > 0 ? '#b96a26' : 'rgba(255,255,255,0.12)';
  roundRect(ctx, sellRect.x, sellRect.y, sellRect.w, sellRect.h, 12);
  ctx.fill();
  label(ctx, creelValue > 0 ? `Sell creel · +${creelValue}c (S)` : 'Creel is empty',
    sellRect.x + sellRect.w / 2, sellRect.y + 28, 20, '#fff6e0', 'center');
  buttons.push(sellRect);

  label(ctx, 'Tackle — gear changes the cast', 724, 188, 21, AMBER);
  const rows = [['rod', 'Rod'], ['net', 'Net'], ['bait', 'Bait']];
  rows.forEach(([kind, title], rowIndex) => {
    const tier = view.gear[kind];
    const current = GEAR[kind][tier];
    const next = GEAR[kind][tier + 1];
    const y = 238 + rowIndex * 118;
    label(ctx, `${title}: ${current.name}`, 724, y, 21, INK);
    label(ctx, current.note, 724, y + 28, 16, '#b9d2e0', 'left', '400');
    if (next) {
      const canAfford = view.coins >= next.cost;
      const rect = { x: 724, y: y + 46, w: 396, h: 50, action: `buy-${kind}` };
      ctx.fillStyle = canAfford ? '#256664' : 'rgba(255,255,255,0.1)';
      roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 11);
      ctx.fill();
      ctx.strokeStyle = canAfford ? 'rgba(143,227,168,0.7)' : 'rgba(255,255,255,0.16)';
      ctx.stroke();
      label(ctx, `Buy ${next.name} · ${next.cost}c`, rect.x + 16, rect.y + 25, 19,
        canAfford ? '#eafff0' : '#8aa4b4');
      buttons.push(rect);
    } else {
      label(ctx, 'Best in the shop. The fish tell stories about you.', 724, y + 62, 16, '#8fe3a8', 'left', '400');
    }
  });
  label(ctx, 'Press L or Esc to return to the water', 640, 736, 18, '#9fc0d4', 'center', '400');
  return buttons;
}

export function drawDayEnd(ctx, view, t) {
  ctx.fillStyle = 'rgba(5,14,24,0.6)';
  ctx.fillRect(0, 0, 1280, 800);
  panel(ctx, 330, 150, 620, 500, 22);
  const won = view.dayValue >= DAY_TARGET_COINS;
  label(ctx, won ? 'A Lantern-Lit Fortune' : 'The Day Is Done', 640, 216, 42, '#ffe9bb', 'center', '700');
  label(ctx, won
    ? 'You beat the target. The harbour master owes you a story.'
    : 'The lantern dims, but the water keeps its promises for tomorrow.',
  640, 262, 19, '#cfe3ee', 'center', '400');
  const best = view.log.reduce((a, b) => (!a || b.price > a.price ? b : a), null);
  if (best) {
    drawFish(ctx, best.species, 640, 348 + Math.sin(t * 2) * 4, 240, 1, t * 2.6);
    label(ctx, `Best catch: ${best.species.name} · ${best.kg.toFixed(2)} kg · ${best.price}c`,
      640, 430, 21, '#ffe1ae', 'center');
  }
  label(ctx, `Fish caught ${view.log.length} · Day value ${view.dayValue}c / ${DAY_TARGET_COINS}c · Coins ${view.coins}c`,
    640, 486, 22, INK, 'center');
  const speciesSeen = new Set(view.log.map((e) => e.species.id)).size;
  label(ctx, `Species landed ${speciesSeen} of 10 · Gear: ${GEAR.rod[view.gear.rod].name}, ${GEAR.net[view.gear.net].name}, ${GEAR.bait[view.gear.bait].name}`,
    640, 526, 17, '#b9d2e0', 'center', '400');
  label(ctx, 'Press R or Enter to fish a new day', 640, 592, 23, '#ffd35c', 'center');
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(5,14,24,0.55)';
  ctx.fillRect(0, 0, 1280, 800);
  panel(ctx, 440, 300, 400, 190, 20);
  label(ctx, 'PAUSED', 640, 362, 44, '#ffe9bb', 'center', '700');
  label(ctx, 'P to resume · M mute · R new day', 640, 424, 19, '#cfe3ee', 'center', '400');
}
