// species.js — the living catalogue of Lantern Tide: three fishing spots, the day's
// four light phases, ten fish species (where they live, when they feed, what they are
// worth, how hard they fight, and how they look), and the shop's three gear ladders.
// Pure data plus the weighted draw that picks which fish takes the bait.

export const SPOTS = [
  {
    id: 'pier', name: 'Dawn Pier', key: '1',
    blurb: 'Weathered boards over calm shallows. Sardines at first light, koi if you are lucky.',
    skyTop: '#2b4a73', skyLow: '#f2b879', waterTop: '#2e6f8e', waterDeep: '#123c55',
    accent: '#ffb35c', shore: 'pier',
  },
  {
    id: 'reef', name: 'Coral Bay', key: '2',
    blurb: 'Warm reef water, bright fish. Snappers and parrotfish cruise the coral heads.',
    skyTop: '#1d6f9e', skyLow: '#bfe8ef', waterTop: '#1b93a8', waterDeep: '#0b4a63',
    accent: '#ff7d6b', shore: 'reef',
  },
  {
    id: 'mouth', name: 'Dusk Mouth', key: '3',
    blurb: 'The river meets the sea under mangroves. Big, moody fish feed as light dies.',
    skyTop: '#3a2c5e', skyLow: '#e2703a', waterTop: '#31536e', waterDeep: '#101f38',
    accent: '#ff9d5c', shore: 'mangrove',
  },
];

// The day runs 05:00–21:00. Each phase repaints the sky and wakes different fish.
export const PHASES = [
  { id: 'dawn',  name: 'Dawn',  from: 5 * 60,  skyTop: '#33507c', skyLow: '#f7c489', sun: 0.16, dark: 0.25 },
  { id: 'noon',  name: 'Midday', from: 9 * 60, skyTop: '#2a7ab5', skyLow: '#cdeef2', sun: 0.85, dark: 0.0 },
  { id: 'dusk',  name: 'Dusk',  from: 16 * 60, skyTop: '#46336e', skyLow: '#f08a4b', sun: 0.12, dark: 0.35 },
  { id: 'night', name: 'Night', from: 19 * 60, skyTop: '#0a1830', skyLow: '#274a6b', sun: -0.4, dark: 0.8 },
];

export function phaseAt(minutes) {
  let current = PHASES[0];
  for (const phase of PHASES) if (minutes >= phase.from) current = phase;
  return current;
}

// body: length/depth proportions; palette drives the painted silhouette in fish-art.js.
export const SPECIES = [
  { id: 'anchovy', name: 'Glass Anchovy', spots: ['pier', 'reef'], times: ['dawn', 'noon'],
    kg: [0.05, 0.3], pricePerKg: 45, strength: 0.25, rarity: 1.0, zone: 'near',
    look: { len: 46, depth: 0.26, back: '#9fc6d8', belly: '#eef7fa', fin: '#cfe6ef', stripe: '#5f93ad', pattern: 'glass' } },
  { id: 'sardine', name: 'Dawn Sardine', spots: ['pier'], times: ['dawn', 'noon', 'dusk'],
    kg: [0.1, 0.6], pricePerKg: 55, strength: 0.35, rarity: 1.0, zone: 'near',
    look: { len: 62, depth: 0.3, back: '#4d7fa8', belly: '#e8f2f6', fin: '#7fa8c4', stripe: '#2e5a7d', pattern: 'bands' } },
  { id: 'mullet', name: 'Tide Mullet', spots: ['pier', 'mouth'], times: ['noon', 'dusk'],
    kg: [0.4, 1.8], pricePerKg: 65, strength: 0.55, rarity: 0.8, zone: 'mid',
    look: { len: 92, depth: 0.32, back: '#5d7d6a', belly: '#eef0dd', fin: '#8aa88f', stripe: '#3d5a49', pattern: 'scales' } },
  { id: 'parrot', name: 'Reef Parrotfish', spots: ['reef'], times: ['noon', 'dawn'],
    kg: [0.5, 2.4], pricePerKg: 105, strength: 0.6, rarity: 0.7, zone: 'mid',
    look: { len: 96, depth: 0.42, back: '#1fa08a', belly: '#bfe8d8', fin: '#e2607a', stripe: '#14665a', pattern: 'spots' } },
  { id: 'snapper', name: 'Coral Snapper', spots: ['reef'], times: ['dawn', 'dusk', 'night'],
    kg: [0.8, 3.6], pricePerKg: 120, strength: 0.8, rarity: 0.65, zone: 'far',
    look: { len: 112, depth: 0.4, back: '#c94f43', belly: '#f6d9c8', fin: '#e88a6b', stripe: '#8f322b', pattern: 'bands' } },
  { id: 'catfish', name: 'Mangrove Catfish', spots: ['mouth'], times: ['dusk', 'night'],
    kg: [1.0, 4.5], pricePerKg: 95, strength: 0.9, rarity: 0.6, zone: 'mid',
    look: { len: 124, depth: 0.34, back: '#4a4238', belly: '#cbbfa8', fin: '#6b5f4e', stripe: '#2e2820', pattern: 'whiskers' } },
  { id: 'grouper', name: 'Ember Grouper', spots: ['reef', 'mouth'], times: ['dusk', 'night'],
    kg: [1.5, 6.0], pricePerKg: 160, strength: 1.15, rarity: 0.4, zone: 'far',
    look: { len: 132, depth: 0.46, back: '#7a3b2e', belly: '#e8b48f', fin: '#a85a3c', stripe: '#4e241b', pattern: 'spots' } },
  { id: 'barra', name: 'Dusk Barramundi', spots: ['mouth'], times: ['dusk', 'dawn'],
    kg: [2.0, 8.0], pricePerKg: 190, strength: 1.3, rarity: 0.35, zone: 'far',
    look: { len: 148, depth: 0.36, back: '#7d8fa3', belly: '#f2f4ee', fin: '#a9bccd', stripe: '#54687e', pattern: 'scales' } },
  { id: 'koi', name: 'Lantern Koi', spots: ['pier'], times: ['dawn', 'night'],
    kg: [0.8, 3.0], pricePerKg: 450, strength: 0.85, rarity: 0.12, zone: 'mid', rare: true,
    look: { len: 108, depth: 0.38, back: '#f3e3c2', belly: '#fffaf0', fin: '#ffb35c', stripe: '#e2703a', pattern: 'koi' } },
  { id: 'eel', name: 'Moon Eel', spots: ['mouth', 'reef'], times: ['night'],
    kg: [0.6, 2.8], pricePerKg: 550, strength: 1.05, rarity: 0.1, zone: 'far', rare: true,
    look: { len: 168, depth: 0.18, back: '#2c3e6e', belly: '#b9c8ee', fin: '#5f7fc4', stripe: '#16264d', pattern: 'glow' } },
];

// Gear ladders. Rod: longer casts + a stronger line. Net: lands fish from farther
// out and forgives a hot line. Bait: faster bites, bigger and rarer fish.
export const GEAR = {
  rod: [
    { name: 'Bamboo Rod', cost: 0, castBonus: 0, lineStrength: 1.0, note: 'Grandfather\u2019s bamboo.' },
    { name: 'Split-Cane Rod', cost: 180, castBonus: 90, lineStrength: 1.25, note: '+cast distance, +line strength.' },
    { name: 'Lanternwood Rod', cost: 520, castBonus: 190, lineStrength: 1.6, note: 'Reaches the deep channel.' },
  ],
  net: [
    { name: 'Bare Hands', cost: 0, landRange: 46, forgive: 0, note: 'Land it at your feet.' },
    { name: 'Landing Net', cost: 150, landRange: 110, forgive: 0.35, note: 'Scoop from farther out.' },
    { name: 'Wide Seine', cost: 450, landRange: 190, forgive: 0.7, note: 'Almost unfair. Almost.' },
  ],
  bait: [
    { name: 'Bread Crumb', cost: 0, biteSpeed: 1.0, sizeBonus: 0, rareBonus: 1.0, note: 'The fish are polite about it.' },
    { name: 'Shrimp Paste', cost: 120, biteSpeed: 1.5, sizeBonus: 0.15, rareBonus: 1.6, note: 'Faster bites, plumper fish.' },
    { name: 'Glow Plankton', cost: 400, biteSpeed: 2.1, sizeBonus: 0.3, rareBonus: 2.8, note: 'It shines. They come.' },
  ],
};

export const DAY_TARGET_COINS = 900;
export const DAY_START_MINUTES = 5 * 60;
export const DAY_END_MINUTES = 21 * 60;

// Weighted draw: spot and phase gate the pool, cast zone and bait tilt the odds.
export function drawSpecies(rng, spotId, phaseId, zone, baitTier) {
  const bait = GEAR.bait[baitTier];
  const pool = [];
  for (const fish of SPECIES) {
    if (!fish.spots.includes(spotId)) continue;
    let weight = fish.rarity;
    if (!fish.times.includes(phaseId)) weight *= 0.08;      // asleep, not absent
    if (fish.zone === zone) weight *= 2.4;                  // cast where it feeds
    else if (zone === 'far' && fish.zone === 'near') weight *= 0.35;
    if (fish.rare) weight *= bait.rareBonus;
    pool.push({ fish, weight });
  }
  let roll = rng() * pool.reduce((sum, entry) => sum + entry.weight, 0);
  for (const entry of pool) {
    roll -= entry.weight;
    if (roll <= 0) return entry.fish;
  }
  return pool[pool.length - 1].fish;
}

export function rollWeightKg(rng, species, baitTier) {
  const [low, high] = species.kg;
  const skew = Math.pow(rng(), 1.6);                        // big ones are rare
  const bonus = 1 + GEAR.bait[baitTier].sizeBonus * rng();
  return Math.round((low + (high - low) * skew) * bonus * 100) / 100;
}

export function priceOf(species, kg) {
  return Math.max(4, Math.round(species.pricePerKg * kg));
}
