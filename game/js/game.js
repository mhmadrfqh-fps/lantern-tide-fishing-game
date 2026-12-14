// game.js — Lantern Tide's heart: the day clock, spot travel, the cast-charge and
// bobber flight, nibble-and-plunge bite reading, the tension fight against a fish
// that runs, rests and leaps, landing, selling, buying gear, and the deterministic
// ?shot= scenes used for screenshots. Rendering helpers live in scenery.js,
// fish-art.js, particles.js and ui-panels.js; data in species.js; sound in audio.js.

import {
  SPOTS, SPECIES, GEAR, phaseAt, drawSpecies, rollWeightKg, priceOf,
  DAY_START_MINUTES, DAY_END_MINUTES,
} from './species.js';
import { drawScene, VIEW } from './scenery.js';
import { drawAngler, drawLantern, drawBobber, drawFish } from './fish-art.js';
import { Particles } from './particles.js';
import { TideAudio } from './audio.js';
import {
  drawHud, drawMeter, drawBanner, drawTitle, drawCatchCard,
  drawLogShop, drawDayEnd, drawPaused, label, panel, INK, AMBER,
} from './ui-panels.js';

const canvas = document.getElementById('lake');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shotMode = params.get('shot');

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rng = mulberry32(Number(params.get('seed') || 7));

const audio = new TideAudio();
const particles = new Particles();

const state = {
  mode: 'title',            // title | idle | charging | casting | waiting | bite | fight | caught | dayend
  spotIndex: 0,
  minutes: DAY_START_MINUTES + 40,
  coins: 0,
  log: [],
  gear: { rod: 0, net: 0, bait: 0 },
  power: 0,
  powerDir: 1,
  bobber: { x: 560, y: VIEW.waterY + 6, dip: 0 },
  castFrom: null,
  castTo: 0,
  castT: 0,
  waitTimer: 0,
  nibbleTimer: 0,
  biteTimer: 0,
  hooked: null,             // { species, kg, price }
  fight: null,              // { distance, tension, phase, phaseTimer, snapTimer, leapT }
  lastCatch: null,
  banner: null,             // { text, sub, until }
  shopOpen: false,
  shopButtons: [],
  paused: false,
  holding: false,
  reelClickTimer: 0,
  t: 0,
};

const spot = () => SPOTS[state.spotIndex];
const phase = () => phaseAt(state.minutes);
const dayValue = () => state.log.reduce((sum, entry) => sum + entry.price, 0);
const rodTipBase = () => ({ x: VIEW.anglerX + 60, y: VIEW.pierY - 64 });

function showBanner(text, sub = '', seconds = 2.6) {
  state.banner = { text, sub, until: state.t + seconds };
}

function resetDay() {
  state.mode = 'idle';
  state.minutes = DAY_START_MINUTES + 40;
  state.coins = 0;
  state.log = [];
  state.gear = { rod: 0, net: 0, bait: 0 };
  state.hooked = null;
  state.fight = null;
  state.shopOpen = false;
  state.paused = false;
  showBanner(`${spot().name} — ${phase().name}`, 'Hold Space to charge your cast. Farther water, bigger fish.', 3.4);
}

function travelToSpot(index) {
  if (index === state.spotIndex) return;
  state.spotIndex = index;
  if (state.mode !== 'title') {
    state.minutes += 25;
    audio.uiTap();
    showBanner(spot().name, `${spot().blurb} (25 minutes of walking)`, 3.2);
    checkDayEnd();
  }
}

function zoneOf(x) {
  if (x < 650) return 'near';
  if (x < 930) return 'mid';
  return 'far';
}

function beginCharge() {
  if (state.mode !== 'idle') return;
  state.mode = 'charging';
  state.power = 0;
  state.powerDir = 1;
}

function releaseCast() {
  if (state.mode !== 'charging') return;
  const rod = GEAR.rod[state.gear.rod];
  state.castTo = Math.min(1215, 445 + (state.power / 100) * (545 + rod.castBonus));
  state.castFrom = rodTip();
  state.castT = 0;
  state.mode = 'casting';
  audio.castWhoosh();
}

function landBobber() {
  state.bobber.x = state.castTo;
  state.bobber.y = VIEW.waterY + 6;
  state.mode = 'waiting';
  const bait = GEAR.bait[state.gear.bait];
  state.waitTimer = (2.6 + rng() * 5.2) / bait.biteSpeed;
  state.nibbleTimer = 0.9 + rng() * 1.6;
  particles.splash(state.bobber.x, VIEW.waterY + 8, 16, 0.7);
  audio.bobberPlop();
}

function startBite() {
  state.mode = 'bite';
  state.biteTimer = 0.95;
  state.bobber.dip = 16;
  particles.splash(state.bobber.x, VIEW.waterY + 8, 20, 0.9);
  audio.biteAlarm();
}

function missBite(scared) {
  state.mode = 'idle';
  state.bobber.dip = 0;
  state.minutes += 12;
  showBanner(scared ? 'Too eager — you scared it off.' : 'It slipped the hook…',
    'Wait for the bobber to plunge and the ! to flash.', 2.4);
  checkDayEnd();
}

function hookFish() {
  const species = drawSpecies(rng, spot().id, phase().id, zoneOf(state.bobber.x), state.gear.bait);
  const kg = rollWeightKg(rng, species, state.gear.bait);
  state.hooked = { species, kg, price: priceOf(species, kg) };
  state.fight = {
    distance: Math.max(150, state.bobber.x - 348),
    tension: 34,
    phase: 'rest',
    phaseTimer: 1.1 + rng() * 1.2,
    snapTimer: 0,
    leapT: 0,
  };
  state.mode = 'fight';
  state.bobber.dip = 0;
  particles.splash(state.bobber.x, VIEW.waterY + 10, 30, 1.15);
  audio.hookSet();
  audio.splash();
  showBanner('HOOKED!', 'Reel while it rests. Ease off while it runs.', 2.2);
}

function nextFightPhase() {
  const fight = state.fight;
  const strength = state.hooked.species.strength;
  if (fight.phase === 'rest') {
    fight.phase = 'telegraph';
    fight.phaseTimer = 0.55;
  } else if (fight.phase === 'telegraph') {
    fight.phase = rng() < 0.3 ? 'leap' : 'run';
    fight.phaseTimer = fight.phase === 'leap' ? 0.85 : 1.0 + rng() * 0.9 * strength;
    fight.leapT = 0;
    if (fight.phase === 'leap') audio.splash(true);
  } else {
    fight.phase = 'rest';
    fight.phaseTimer = Math.max(0.8, 2.3 - strength * 0.8) + rng() * 0.9;
  }
}

function landFish() {
  const entry = {
    species: state.hooked.species,
    kg: state.hooked.kg,
    price: state.hooked.price,
    spotName: spot().name,
    phaseName: phase().name,
    sold: false,
  };
  state.log.push(entry);
  state.lastCatch = entry;
  state.mode = 'caught';
  state.minutes += 16;
  particles.splash(392, VIEW.waterY + 16, 38, 1.3);
  if (entry.species.rare) particles.sparkle(640, 330, 34);
  audio.splash(true);
  audio.catchJingle(entry.species.rare);
  state.hooked = null;
  state.fight = null;
}

function snapLine() {
  state.mode = 'idle';
  state.minutes += 14;
  audio.lineSnap();
  particles.splash(fightFishX(), VIEW.waterY + 10, 26, 1.1);
  showBanner('The line snapped!', 'Ease off the reel while a fish runs — watch the tension meter.', 3);
  state.hooked = null;
  state.fight = null;
  checkDayEnd();
}

function checkDayEnd() {
  if (state.minutes >= DAY_END_MINUTES && ['idle', 'caught'].includes(state.mode)) {
    state.minutes = DAY_END_MINUTES;
    state.mode = 'dayend';
    state.shopOpen = false;
    audio.dayEndChime();
  }
}

function sellCreel() {
  const creel = state.log.filter((entry) => !entry.sold);
  if (!creel.length) return;
  const total = creel.reduce((sum, entry) => sum + entry.price, 0);
  creel.forEach((entry) => { entry.sold = true; });
  state.coins += total;
  audio.coinClink();
  showBanner(`Sold for ${total} coins`, 'Spend them on tackle below — gear changes the cast.', 2.4);
}

function buyGear(kind) {
  const next = GEAR[kind][state.gear[kind] + 1];
  if (!next || state.coins < next.cost) return;
  state.coins -= next.cost;
  state.gear[kind] += 1;
  audio.coinClink();
  showBanner(next.name, next.note, 2.6);
}

function pressAction() {
  audio.ensureStarted();
  if (state.shopOpen || state.paused) return;
  if (state.mode === 'title') { resetDay(); return; }
  if (state.mode === 'dayend') { state.spotIndex = state.spotIndex; resetDay(); return; }
  if (state.mode === 'idle') beginCharge();
  else if (state.mode === 'waiting') missBite(true);
  else if (state.mode === 'bite') hookFish();
  else if (state.mode === 'caught') {
    state.mode = 'idle';
    checkDayEnd();
  }
}

function releaseAction() {
  if (state.mode === 'charging') releaseCast();
}

function updateFight(dt) {
  const fight = state.fight;
  const rod = GEAR.rod[state.gear.rod];
  const net = GEAR.net[state.gear.net];
  const strength = state.hooked.species.strength * (0.75 + state.hooked.kg * 0.09);
  fight.phaseTimer -= dt;
  if (fight.phaseTimer <= 0) nextFightPhase();
  if (fight.phase === 'leap') fight.leapT += dt / 0.85;

  const reeling = state.holding;
  if (reeling) {
    state.reelClickTimer -= dt;
    if (state.reelClickTimer <= 0) { audio.reelClick(); state.reelClickTimer = 0.09; }
  }
  const running = fight.phase === 'run' || fight.phase === 'leap';
  if (reeling && running) fight.tension += 58 * strength * dt / rod.lineStrength;
  else if (reeling) fight.tension += 30 * strength * dt / rod.lineStrength;
  else if (running) fight.tension += 11 * strength * dt / rod.lineStrength;
  else fight.tension -= 46 * dt;
  fight.tension = Math.max(0, Math.min(112, fight.tension));

  if (reeling && !running) fight.distance -= 108 * dt;
  else if (reeling && running) fight.distance -= 22 * dt;
  else if (running) fight.distance += 76 * strength * dt;
  else fight.distance += 9 * dt;
  fight.distance = Math.min(880, fight.distance);

  if (fight.tension >= 100) {
    fight.snapTimer += dt * (1 - net.forgive * 0.55);
    if (fight.snapTimer > 0.75) { snapLine(); return; }
  } else fight.snapTimer = Math.max(0, fight.snapTimer - dt * 2);

  if (rng() < dt * 2.2) particles.bubbles(fightFishX(), VIEW.waterY + 30, 4);
  if (fight.distance <= net.landRange) landFish();
}

function update(dt) {
  state.t += dt;
  particles.update(dt);
  if (shotMode || state.paused || state.shopOpen) return;
  if (!['title', 'dayend'].includes(state.mode)) state.minutes += dt / 2.4;

  if (state.mode === 'charging') {
    state.power += state.powerDir * dt * 88;
    if (state.power >= 100) { state.power = 100; state.powerDir = -1; }
    if (state.power <= 0) { state.power = 0; state.powerDir = 1; }
  } else if (state.mode === 'casting') {
    state.castT += dt / 0.85;
    if (state.castT >= 1) landBobber();
  } else if (state.mode === 'waiting') {
    state.bobber.dip = Math.sin(state.t * 2.6) * 2.4;
    state.waitTimer -= dt;
    state.nibbleTimer -= dt;
    if (state.nibbleTimer <= 0 && state.waitTimer > 0.7) {
      state.nibbleTimer = 1.1 + rng() * 2.0;
      state.bobber.dip = 7;
      particles.ripple(state.bobber.x, VIEW.waterY + 8, 22);
      audio.nibbleTick();
    }
    if (state.waitTimer <= 0) startBite();
  } else if (state.mode === 'bite') {
    state.biteTimer -= dt;
    state.bobber.dip = 15 + Math.sin(state.t * 26) * 3;
    if (state.biteTimer <= 0) missBite(false);
  } else if (state.mode === 'fight') {
    updateFight(dt);
  }
  if (state.mode === 'idle') checkDayEnd();
}

function rodTip() {
  const base = rodTipBase();
  const lift = state.mode === 'charging' ? state.power / 160
    : state.mode === 'fight' ? 0.55 + state.fight.tension / 260
    : state.mode === 'casting' ? 0.85 : 0.3;
  return { x: base.x + 148, y: base.y - 118 - lift * 66 };
}

function fightFishX() {
  return 348 + (state.fight ? state.fight.distance : 300);
}

function drawRodAndLine(hand) {
  const tip = rodTip();
  const bend = state.mode === 'fight' ? state.fight.tension / 100 * 34
    : state.mode === 'charging' ? state.power / 100 * 20 : 6;
  ctx.strokeStyle = '#4a3220';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(hand.x - 26, hand.y + 18);
  ctx.quadraticCurveTo((hand.x + tip.x) / 2, (hand.y + tip.y) / 2 - 26 + bend, tip.x, tip.y + bend * 0.7);
  ctx.stroke();
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 2;
  for (const k of [0.35, 0.62, 0.88]) {                       // line guides
    const gx = hand.x + (tip.x - hand.x) * k;
    const gy = hand.y + (tip.y - hand.y) * k - Math.sin(k * Math.PI) * 14 + bend * k * 0.6;
    ctx.beginPath();
    ctx.arc(gx, gy + 5, 4, 0, Math.PI * 2);
    ctx.stroke();
  }
  return { x: tip.x, y: tip.y + bend * 0.7 };
}

function drawLineTo(tip, targetX, targetY, taut) {
  const sag = taut ? 6 : 58;
  ctx.strokeStyle = taut && state.fight && state.fight.tension > 82
    ? 'rgba(255,120,90,0.95)' : 'rgba(240,248,255,0.85)';
  ctx.lineWidth = taut ? 2.2 : 1.7;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + targetX) / 2, Math.max(tip.y, targetY) + sag, targetX, targetY);
  ctx.stroke();
}

function drawFightFish() {
  const fight = state.fight;
  const species = state.hooked.species;
  const x = fightFishX();
  const leap = fight.phase === 'leap' ? Math.sin(Math.min(1, fight.leapT) * Math.PI) : 0;
  const y = VIEW.waterY + 30 - leap * 118 + Math.sin(state.t * 7) * 4;
  const len = Math.min(230, species.look.len * (0.95 + state.hooked.kg * 0.07));
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(leap > 0.05 ? -0.5 + fight.leapT * 1.1 : Math.sin(state.t * 6) * 0.08);
  ctx.translate(-x, -y);
  drawFish(ctx, species, x, y, len, -1, state.t * 9);
  ctx.restore();
  if (leap > 0.02 && rng() < 0.5) particles.splash(x, VIEW.waterY + 12, 3, 0.6);
  return { x: x - len * 0.48, y: y - 4 };
}

function promptText() {
  switch (state.mode) {
    case 'idle': return 'Hold Space / mouse — charge the cast · 1/2/3 change spot · L log & shop';
    case 'charging': return 'Release to cast — far water holds bigger, rarer fish';
    case 'waiting': return 'Watch the bobber… nibbles tease, the plunge is real';
    case 'bite': return 'NOW! Press Space / click to set the hook!';
    case 'fight': return state.fight.phase === 'rest'
      ? 'It rests — hold Space to reel it in'
      : state.fight.phase === 'telegraph'
        ? 'It shakes its head — a run is coming, ease off!'
        : state.fight.phase === 'leap'
          ? 'It leaps — keep the line slack until it lands!'
          : 'IT RUNS — let go of the reel or the line snaps!';
    case 'caught': return 'Space to cast again · L to sell and shop';
    default: return '';
  }
}

function render() {
  const currentPhase = phase();
  const lanternLit = 0.25 + currentPhase.dark * 0.75;
  // Lantern position is needed by the water reflection, so compute before scene.
  const lanternPos = { x: 354 + Math.sin(state.t * 1.3) * 3, y: VIEW.pierY - 92 };
  drawScene(ctx, spot(), currentPhase, state.t, lanternLit > 0.3 ? lanternPos : null);
  drawLantern(ctx, 316, VIEW.pierY - 118, state.t, lanternLit);

  const lean = state.mode === 'charging' ? -state.power / 420
    : state.mode === 'fight' ? 0.1 + state.fight.tension / 620 : 0.02;
  const armLift = state.mode === 'casting' ? 0.9
    : state.mode === 'fight' ? 0.55 : state.mode === 'charging' ? state.power / 130 : 0.3;
  const hand = drawAngler(ctx, VIEW.anglerX, VIEW.pierY - 14, lean, armLift, state.t);
  const tip = drawRodAndLine(hand);

  if (state.mode === 'title') {
    drawLineTo(tip, 690, VIEW.waterY + 6, false);
    drawBobber(ctx, 690, VIEW.waterY + 6, Math.sin(state.t * 2.6) * 2.4);
    particles.ripple(690, VIEW.waterY + 10, 30);
    const koi = { look: { len: 108, depth: 0.38, back: '#f3e3c2', belly: '#fffaf0', fin: '#ffb35c', stripe: '#e2703a', pattern: 'koi' } };
    const leap = Math.abs(Math.sin(state.t * 0.9));
    ctx.save();
    ctx.translate(880, VIEW.waterY - 14 - leap * 92);
    ctx.rotate(-0.55 + leap * 0.9);
    drawFish(ctx, koi, 0, 0, 168, -1, state.t * 8);
    ctx.restore();
  } else if (state.mode === 'casting') {
    const k = state.castT;
    const x = state.castFrom.x + (state.castTo - state.castFrom.x) * k;
    const y = state.castFrom.y + (VIEW.waterY + 6 - state.castFrom.y) * k - Math.sin(k * Math.PI) * 190;
    drawLineTo(tip, x, y, false);
    drawBobber(ctx, x, y, 0);
  } else if (['waiting', 'bite'].includes(state.mode)) {
    drawLineTo(tip, state.bobber.x, VIEW.waterY + 2 + state.bobber.dip, state.mode === 'bite');
    drawBobber(ctx, state.bobber.x, VIEW.waterY + 6, state.bobber.dip);
    if (state.mode === 'bite') {
      const pulse = 1 + Math.sin(state.t * 18) * 0.14;
      ctx.fillStyle = '#d93b2e';
      ctx.beginPath();
      ctx.arc(state.bobber.x, VIEW.waterY - 74, 30 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffe9bb';
      ctx.lineWidth = 3.4;
      ctx.stroke();
      label(ctx, '!', state.bobber.x, VIEW.waterY - 72, 44, '#fff6e0', 'center', '700');
    }
  } else if (state.mode === 'fight') {
    const mouth = drawFightFish();
    drawLineTo(tip, mouth.x, mouth.y, true);
  } else if (state.mode === 'caught' && state.lastCatch) {
    drawFish(ctx, state.lastCatch.species, 430, VIEW.pierY - 86 + Math.sin(state.t * 3) * 4,
      Math.min(190, state.lastCatch.species.look.len * 1.35), -1, state.t * 10);
    drawLineTo(tip, 430 - 60, VIEW.pierY - 92, true);
  } else if (state.mode === 'idle' || state.mode === 'charging') {
    drawLineTo(tip, 560, VIEW.waterY + 6, false);
    drawBobber(ctx, 560, VIEW.waterY + 6, Math.sin(state.t * 2.6) * 2.2);
  }

  particles.draw(ctx);

  if (state.mode === 'title') {
    drawTitle(ctx, state.spotIndex, state.t);
    return;
  }
  drawHud(ctx, {
    spot: spot(), phase: currentPhase, minutes: state.minutes,
    caughtCount: state.log.length, dayValue: dayValue(), coins: state.coins,
    muted: audio.muted,
  });

  if (state.mode === 'charging') drawMeter(ctx, 1168, 300, 34, 300, state.power / 100, 'CAST');
  if (state.mode === 'fight') {
    drawMeter(ctx, 1168, 300, 34, 300, state.fight.tension / 100, 'TENSION');
    const fightLabel = state.fight.phase === 'rest' ? 'TIRED — REEL!'
      : state.fight.phase === 'telegraph' ? 'ABOUT TO RUN…'
      : state.fight.phase === 'leap' ? 'IT LEAPS!' : 'RUNNING — EASE OFF!';
    drawBanner(ctx, fightLabel,
      `${state.hooked.species.name} · ${state.hooked.kg.toFixed(2)} kg on the line`,
      state.fight.phase === 'rest' ? '#8fe3a8' : '#ffb09a');
  } else if (state.banner && state.t < state.banner.until) {
    drawBanner(ctx, state.banner.text, state.banner.sub);
  }

  const prompt = promptText();
  if (prompt && !state.shopOpen) {
    panel(ctx, 18, 742, 830, 42, 12);
    label(ctx, prompt, 38, 763, 18, INK);
  }
  label(ctx, `${GEAR.rod[state.gear.rod].name} · ${GEAR.net[state.gear.net].name} · ${GEAR.bait[state.gear.bait].name}`,
    1262, 763, 16, '#cfe3ee', 'right', '400');

  if (state.mode === 'caught' && state.lastCatch) drawCatchCard(ctx, state.lastCatch, state.t);
  if (state.shopOpen) {
    state.shopButtons = drawLogShop(ctx, {
      log: state.log, coins: state.coins, dayValue: dayValue(), gear: state.gear,
    });
  }
  if (state.mode === 'dayend') {
    drawDayEnd(ctx, { log: state.log, coins: state.coins, dayValue: dayValue(), gear: state.gear }, state.t);
  }
  if (state.paused) drawPaused(ctx);
}

// ---- deterministic screenshot scenes (?shot=start|play|fight|log&seed=1) ----
function seedLog(entries) {
  state.log = entries.map(([speciesIndex, kg, sold]) => {
    const species = SPECIES[speciesIndex];
    return {
      species, kg, price: priceOf(species, kg),
      spotName: spot().name, phaseName: phase().name, sold,
    };
  });
}

function setupShotScene(name) {
  state.t = 4.2;
  if (name === 'start') {
    state.mode = 'title';
    state.spotIndex = 0;
    state.minutes = 6 * 60 + 20;
  } else if (name === 'play') {
    state.spotIndex = 1;
    state.minutes = 10 * 60 + 25;
    state.mode = 'waiting';
    state.bobber.x = 892;
    seedLog([[1, 0.42, true], [3, 1.35, true], [4, 2.1, false]]);
    state.coins = 164;
    showBanner('Coral Bay — Midday', 'Bobber out over the reef. Watch for the plunge…', 99);
  } else if (name === 'fight') {
    state.spotIndex = 2;
    state.minutes = 18 * 60 + 35;
    seedLog([[2, 1.2, true], [5, 2.0, true], [0, 0.25, true], [6, 1.8, false], [5, 1.5, false]]);
    state.coins = 388;
    const species = { id: 'barra', name: 'Dusk Barramundi', rare: false,
      look: { len: 148, depth: 0.36, back: '#7d8fa3', belly: '#f2f4ee', fin: '#a9bccd', stripe: '#54687e', pattern: 'scales' } };
    state.hooked = { species, kg: 5.42, price: 1030 };
    state.fight = { distance: 470, tension: 79, phase: 'leap', phaseTimer: 9, snapTimer: 0, leapT: 0.52 };
    state.mode = 'fight';
    particles.splash(818, VIEW.waterY + 12, 30, 1.2);
  } else if (name === 'log') {
    state.spotIndex = 2;
    state.minutes = 18 * 60 + 50;
    state.mode = 'idle';
    state.gear = { rod: 1, net: 1, bait: 1 };
    seedLog([[1, 0.5, true], [2, 1.2, true], [5, 2.2, true], [4, 2.4, true],
      [6, 1.9, false], [8, 1.1, false], [5, 1.6, false]]);
    state.coins = 612;
    state.shopOpen = true;
  }
}
if (shotMode) setupShotScene(shotMode);

// ---- input: keyboard and mouse share one press/release verb ----
window.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  const key = event.key.toLowerCase();
  if (key === ' ' || key === 'enter') {
    event.preventDefault();
    if (!state.holding) { state.holding = true; pressAction(); }
  } else if (key >= '1' && key <= '3') {
    if (['title', 'idle'].includes(state.mode) && !state.shopOpen) travelToSpot(Number(key) - 1);
  } else if (key === 'l') {
    if (!['title', 'fight', 'bite', 'casting'].includes(state.mode)) {
      state.shopOpen = !state.shopOpen;
      audio.ensureStarted();
      audio.uiTap();
    }
  } else if (key === 'escape') state.shopOpen = false;
  else if (key === 'p') state.paused = !state.paused;
  else if (key === 'm') { audio.ensureStarted(); audio.toggleMute(); }
  else if (key === 's' && state.shopOpen) sellCreel();
  else if (key === 'r') { state.shopOpen = false; resetDay(); }
});
window.addEventListener('keyup', (event) => {
  if (event.key === ' ' || event.key === 'Enter') {
    state.holding = false;
    releaseAction();
  }
});

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) / rect.width * 1280,
    y: (event.clientY - rect.top) / rect.height * 800,
  };
}
canvas.addEventListener('pointerdown', (event) => {
  const point = canvasPoint(event);
  audio.ensureStarted();
  if (state.shopOpen) {
    const hit = state.shopButtons.find((b) =>
      point.x >= b.x && point.x <= b.x + b.w && point.y >= b.y && point.y <= b.y + b.h);
    if (hit) {
      if (hit.action === 'sell') sellCreel();
      else buyGear(hit.action.replace('buy-', ''));
    }
    return;
  }
  if (state.mode === 'title' && point.y > 540 && point.y < 720) {
    const index = Math.min(2, Math.max(0, Math.floor((point.x - 96) / 382)));
    if (index !== state.spotIndex) { travelToSpot(index); return; }
  }
  if (!state.holding) { state.holding = true; pressAction(); }
});
window.addEventListener('pointerup', () => {
  if (state.holding) { state.holding = false; releaseAction(); }
});

let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  update(dt);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
