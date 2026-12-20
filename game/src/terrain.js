// Ember Coast terrain: height field, coast, runway flattening, landmarks.
import { clamp } from "./config.js";

export function terrainHeight(x, z) {
  // Coast falls away to the sea in the west; a ridge rises in the east.
  const coast = clamp((x + 1700) / 900, 0, 1);
  let h = 26
    + 90 * Math.sin(x * 0.00055 + 1.7) * Math.cos(z * 0.00048)
    + 55 * Math.sin(x * 0.0016 - z * 0.0011)
    + 30 * Math.cos(z * 0.0021 + x * 0.0007);
  const ridge = clamp((x - 900) / 1600, 0, 1);
  h += ridge * ridge * (520 + 180 * Math.sin(z * 0.0009 + 2.0));
  h *= coast * coast;
  h -= (1 - coast) * 60;                       // seabed
  // Flatten the airfield bowl around the runway at the origin.
  const d = Math.hypot(x, z * 0.55);
  const flat = clamp((d - 520) / 900, 0, 1);
  return h * flat + 2 * (1 - flat);
}
export const isWater = (x, z) => terrainHeight(x, z) < 1 && x < -1250;

export function patchColour(x, z, h, pal) {
  if (x < -1250 && h < 4) return ((x + z) / 400 | 0) % 2 ? pal.water : pal.waterHi;
  if (h > 430) return "#e8eef4";               // snow caps
  if (h > 300) return "#8a7f74";               // rock
  if (h > 170) return "#5d7d4a";               // high pasture
  const field = ((Math.floor(x / 400) + Math.floor(z / 400)) & 1) === 0;
  if (h < 22) return field ? "#d9c98a" : "#cbb877";   // beach / dry grass
  return field ? "#6fae4e" : "#5c9a42";               // chequered fields
}

// Deterministic scatter so every visit sees the same coast.
export function scatter(seed) {
  let s = seed >>> 0;
  const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  const trees = [], houses = [], boats = [];
  for (let i = 0; i < 900; i++) {
    const x = -2600 + rnd() * 5600, z = -1600 + rnd() * 8200;
    const h = terrainHeight(x, z);
    if (h > 6 && h < 280 && Math.hypot(x, z * 0.55) > 700)
      trees.push({ x, z, h, s: 0.7 + rnd() * 0.9 });
  }
  for (let i = 0; i < 90; i++) {
    const x = -1100 + rnd() * 2400, z = -900 + rnd() * 5200;
    const h = terrainHeight(x, z);
    if (h > 4 && h < 150 && Math.hypot(x, z * 0.55) > 780)
      houses.push({ x, z, h, w: 26 + rnd() * 30, tone: rnd() });
  }
  for (let i = 0; i < 14; i++)
    boats.push({ x: -2100 - rnd() * 900, z: -600 + rnd() * 5600, a: rnd() * 6.28 });
  const clouds = [];
  for (let i = 0; i < 46; i++)
    clouds.push({ x: -4200 + rnd() * 8400, y: 780 + rnd() * 700,
                  z: -2200 + rnd() * 9800, s: 130 + rnd() * 260 });
  return { trees, houses, boats, clouds };
}
export const AIRFIELD = {
  tower: { x: 150, z: -260 }, hangars: [{ x: 190, z: 120 }, { x: 190, z: 300 }],
  windsock: { x: -90, z: -420 },
};
