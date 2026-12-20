// Pseudo-3D renderer: projected terrain, coast, runway, rings and aircraft.
import { WORLD, PALETTES, clamp } from "./config.js";
import { terrainHeight, patchColour, AIRFIELD } from "./terrain.js";

export function makeCamera(p, cockpit) {
  const back = cockpit ? 0 : 42, up = cockpit ? 4 : 13;
  const fx = Math.sin(p.heading), fz = Math.cos(p.heading);
  return { x: p.x - fx * back, y: p.y + up, z: p.z - fz * back,
           heading: p.heading, pitch: p.pitch * 0.72 - 0.045,
           roll: p.roll * (cockpit ? 0.92 : 0.55) };
}
export function projector(cam, W, H) {
  const sh = Math.sin(cam.heading), ch = Math.cos(cam.heading);
  const sp = Math.sin(cam.pitch), cp = Math.cos(cam.pitch);
  const sr = Math.sin(cam.roll), cr = Math.cos(cam.roll);
  const f = H * 0.92;
  return (x, y, z) => {
    let dx = x - cam.x, dy = y - cam.y, dz = z - cam.z;
    let rx = dx * ch - dz * sh;            // right
    let fwd = dx * sh + dz * ch;           // forward (horizontal)
    let up = dy * cp - fwd * sp;
    let depth = dy * sp + fwd * cp;
    if (depth < 4) return null;
    const sx = rx * cr - up * sr, sy = rx * sr + up * cr;
    return { x: W / 2 + sx / depth * f, y: H / 2 - sy / depth * f,
             depth, s: f / depth };
  };
}
function poly(ctx, pts, fill) {
  ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}
export function drawSky(ctx, W, H, pal, t) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, pal.skyTop); g.addColorStop(0.52, pal.skyMid);
  g.addColorStop(0.72, pal.skyLow); g.addColorStop(1, pal.skyLow);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const sx = W * 0.78, sy = H * 0.16;
  const glow = ctx.createRadialGradient(sx, sy, 8, sx, sy, 190);
  glow.addColorStop(0, pal.sun); glow.addColorStop(0.18, pal.sun + "cc");
  glow.addColorStop(1, "rgba(255,240,190,0)");
  ctx.fillStyle = glow; ctx.fillRect(sx - 200, sy - 200, 400, 400);
  ctx.fillStyle = "#fffbe8"; ctx.beginPath(); ctx.arc(sx, sy, 30, 0, 7); ctx.fill();
}
export function drawWorld(ctx, W, H, p, cam, world, mission, nextRing, t) {
  const pal = PALETTES[mission.time];
  const P = projector(cam, W, H);
  drawSky(ctx, W, H, pal, t);
  // Terrain patches, far to near.
  const step = 220, range = 13;
  const cx = Math.round(p.x / step) * step, cz = Math.round(p.z / step) * step;
  const patches = [];
  for (let i = -range; i < range; i++) for (let j = -range; j < range; j++) {
    const x = cx + i * step, z = cz + j * step;
    patches.push({ x, z, d: Math.hypot(x - cam.x, z - cam.z) });
  }
  patches.sort((a, b) => b.d - a.d);
  for (const q of patches) {
    const corners = [[q.x, q.z], [q.x + step, q.z], [q.x + step, q.z + step], [q.x, q.z + step]];
    const pts = corners.map(([x, z]) => P(x, Math.max(terrainHeight(x, z), -2), z));
    if (pts.some(v => !v)) continue;
    const h = terrainHeight(q.x + step / 2, q.z + step / 2);
    poly(ctx, pts, patchColour(q.x, q.z, h, pal));
    const fogA = clamp((q.d - 1500) / 2600, 0, 0.72);
    if (fogA > 0.02) poly(ctx, pts, pal.fog + fogA + ")");
  }
  drawRunway(ctx, P, t);
  drawBuildings(ctx, P);
  drawScatter(ctx, P, world, cam);
  drawClouds(ctx, P, world, t);
  mission.rings.forEach((r, i) => drawRing(ctx, P, r, i, nextRing, t));
  return P;
}
function drawRunway(ctx, P, t) {
  const hw = WORLD.runwayHalfWidth, hl = WORLD.runwayHalfLength;
  const c = [[-hw, -hl], [hw, -hl], [hw, hl], [-hw, hl]]
    .map(([x, z]) => P(x, 3, z));
  if (c.every(Boolean)) poly(ctx, c, "#33383f");
  // Centreline dashes, threshold bars and edge lights.
  for (let z = -hl + 60; z < hl - 40; z += 110) {
    const a = P(-3, 4, z), b = P(3, 4, z), d = P(3, 4, z + 55), e = P(-3, 4, z + 55);
    if (a && b && d && e) poly(ctx, [a, b, d, e], "#f4f6f8");
  }
  for (const end of [-hl + 26, hl - 26])
    for (let i = -3; i <= 3; i++) {
      const a = P(i * 9 - 3, 4, end - 22), b = P(i * 9 + 3, 4, end - 22);
      const d = P(i * 9 + 3, 4, end + 22), e = P(i * 9 - 3, 4, end + 22);
      if (a && b && d && e) poly(ctx, [a, b, d, e], "#ffffff");
    }
  for (let z = -hl; z <= hl; z += 130) for (const side of [-hw - 7, hw + 7]) {
    const q = P(side, 6, z); if (!q) continue;
    ctx.fillStyle = Math.sin(t * 3 + z) > 0 ? "#ffe98a" : "#ffb84d";
    ctx.beginPath(); ctx.arc(q.x, q.y, Math.max(1.6, q.s * 2.2), 0, 7); ctx.fill();
  }
  // Approach lights leading to the threshold.
  for (let i = 1; i <= 6; i++) {
    const q = P(0, 5, -hl - i * 95); if (!q) continue;
    ctx.fillStyle = "#ffffff"; ctx.beginPath();
    ctx.arc(q.x, q.y, Math.max(1.8, q.s * 3), 0, 7); ctx.fill();
  }
}
function box(ctx, P, x, z, w, d, h, wall, roof) {
  const y0 = terrainHeight(x, z);
  const top = [[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]]
    .map(([a,b]) => P(a, y0 + h, b));
  const bot = [[x-w/2,z+d/2],[x+w/2,z+d/2]].map(([a,b]) => P(a, y0, b));
  if (top.some(v => !v) || bot.some(v => !v)) return;
  poly(ctx, [bot[0], bot[1], top[2], top[3]], wall);
  poly(ctx, top, roof);
}
function drawBuildings(ctx, P) {
  box(ctx, P, AIRFIELD.tower.x, AIRFIELD.tower.z, 34, 34, 95, "#d8dde2", "#44586e");
  const cab = P(AIRFIELD.tower.x, terrainHeight(AIRFIELD.tower.x, AIRFIELD.tower.z) + 108,
                AIRFIELD.tower.z);
  if (cab) { ctx.fillStyle = "#9fe8ff"; ctx.fillRect(cab.x - cab.s*16, cab.y - cab.s*10,
             cab.s * 32, cab.s * 16); }
  for (const hgr of AIRFIELD.hangars)
    box(ctx, P, hgr.x, hgr.z, 110, 80, 34, "#b9c4cc", "#7a4a3a");
}
function drawScatter(ctx, P, world, cam) {
  const near = o => Math.hypot(o.x - cam.x, o.z - cam.z) < 3200;
  for (const b of world.boats) {
    const q = P(b.x, 2, b.z); if (!q) continue;
    ctx.fillStyle = "#ffffff"; ctx.beginPath();
    ctx.ellipse(q.x, q.y, q.s * 22, q.s * 5, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#e8f4ff"; ctx.beginPath();
    ctx.moveTo(q.x, q.y); ctx.lineTo(q.x, q.y - q.s * 30);
    ctx.lineTo(q.x + q.s * 18, q.y); ctx.closePath(); ctx.fill();
  }
  for (const hs of world.houses.filter(near)) {
    const q = P(hs.x, hs.h, hs.z); if (!q || q.s < 0.012) continue;
    ctx.fillStyle = hs.tone > 0.5 ? "#f2e3c8" : "#e6d2b8";
    ctx.fillRect(q.x - q.s*hs.w/2, q.y - q.s*20, q.s*hs.w, q.s*20);
    ctx.fillStyle = "#a34a38"; ctx.beginPath();
    ctx.moveTo(q.x - q.s*hs.w*0.6, q.y - q.s*20);
    ctx.lineTo(q.x, q.y - q.s*36); ctx.lineTo(q.x + q.s*hs.w*0.6, q.y - q.s*20);
    ctx.closePath(); ctx.fill();
  }
  const trees = world.trees.filter(near)
    .sort((a, b) => Math.hypot(b.x-cam.x,b.z-cam.z) - Math.hypot(a.x-cam.x,a.z-cam.z));
  for (const tr of trees) {
    const q = P(tr.x, tr.h, tr.z); if (!q || q.s < 0.01) continue;
    const hgt = q.s * 44 * tr.s, wid = q.s * 15 * tr.s;
    ctx.fillStyle = "#5a4030"; ctx.fillRect(q.x - wid*0.12, q.y - hgt*0.25, wid*0.24, hgt*0.25);
    ctx.fillStyle = "#2e6b34"; ctx.beginPath();
    ctx.moveTo(q.x - wid, q.y - hgt*0.2); ctx.lineTo(q.x, q.y - hgt);
    ctx.lineTo(q.x + wid, q.y - hgt*0.2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#3d8a44"; ctx.beginPath();
    ctx.moveTo(q.x - wid*0.7, q.y - hgt*0.5); ctx.lineTo(q.x, q.y - hgt*1.12);
    ctx.lineTo(q.x + wid*0.7, q.y - hgt*0.5); ctx.closePath(); ctx.fill();
  }
}
function drawClouds(ctx, P, world, t) {
  for (const c of world.clouds) {
    const q = P(c.x + Math.sin(t * 0.01 + c.z) * 30, c.y, c.z);
    if (!q || q.s < 0.02) continue;
    ctx.fillStyle = "rgba(255,255,255,0.82)";
    for (const [ox, oy, r] of [[0,0,1],[-0.55,0.12,0.7],[0.55,0.1,0.75],[0.15,-0.22,0.65]]) {
      ctx.beginPath();
      ctx.ellipse(q.x + ox*q.s*c.s*0.5, q.y + oy*q.s*c.s*0.3,
                  q.s*c.s*0.5*r, q.s*c.s*0.2*r, 0, 0, 7); ctx.fill();
    }
  }
}
function drawRing(ctx, P, r, i, nextRing, t) {
  const [x, y, z] = r, R = WORLD.ringRadius, pts = [];
  for (let a = 0; a < Math.PI * 2; a += Math.PI / 22) {
    const q = P(x + Math.cos(a) * R, y + Math.sin(a) * R, z);
    if (!q) return; pts.push(q);
  }
  const done = i < nextRing, active = i === nextRing;
  ctx.strokeStyle = done ? "rgba(90,220,130,0.55)"
    : active ? (Math.sin(t * 5) > 0 ? "#ffd94d" : "#ffae2e") : "rgba(80,220,235,0.8)";
  ctx.lineWidth = active ? 9 : 5; ctx.beginPath();
  pts.forEach((q, j) => j ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y));
  ctx.closePath(); ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.lineWidth = 2; ctx.stroke();
  if (active) {
    const c = P(x, y, z);
    ctx.fillStyle = "#fff2b0"; ctx.font = "bold 26px Verdana";
    ctx.textAlign = "center"; ctx.fillText("▼", c.x, c.y - R * c.s - 16);
  }
}
// The Skylark in chase view: built-up fuselage, wings, tail, prop blur, lights.
export function drawAircraft(ctx, W, H, p, t) {
  const cx = W / 2, cy = H * 0.63, s = H / 720 * 0.84;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(-p.roll * 0.85); ctx.scale(s, s);
  ctx.fillStyle = "rgba(0,0,0,0.18)";
  ctx.beginPath(); ctx.ellipse(0, 118, 150, 16, 0, 0, 7); ctx.fill();
  // Main wing
  const wing = ctx.createLinearGradient(-260, 0, 260, 0);
  wing.addColorStop(0, "#c93b32"); wing.addColorStop(0.5, "#f2f4f6");
  wing.addColorStop(1, "#c93b32");
  ctx.fillStyle = wing; ctx.beginPath();
  ctx.moveTo(-268, 26); ctx.lineTo(-70, -6); ctx.lineTo(70, -6); ctx.lineTo(268, 26);
  ctx.lineTo(252, 48); ctx.lineTo(-252, 48); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#22384f";
  ctx.fillRect(-268, 24, 42, 22); ctx.fillRect(226, 24, 42, 22);
  // Tailplane + fin
  ctx.fillStyle = "#e8edf1"; ctx.beginPath();
  ctx.moveTo(-96, 74); ctx.lineTo(96, 74); ctx.lineTo(82, 92); ctx.lineTo(-82, 92);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#c93b32"; ctx.beginPath();
  ctx.moveTo(-7, 82); ctx.lineTo(0, 18); ctx.lineTo(9, 82); ctx.closePath(); ctx.fill();
  // Fuselage
  const body = ctx.createLinearGradient(-46, 0, 46, 0);
  body.addColorStop(0, "#b9c6d2"); body.addColorStop(0.45, "#ffffff");
  body.addColorStop(1, "#93a7ba");
  ctx.fillStyle = body; ctx.beginPath();
  ctx.moveTo(0, -86); ctx.bezierCurveTo(38, -70, 46, -10, 34, 52);
  ctx.bezierCurveTo(26, 88, 10, 98, 0, 98);
  ctx.bezierCurveTo(-10, 98, -26, 88, -34, 52);
  ctx.bezierCurveTo(-46, -10, -38, -70, 0, -86); ctx.fill();
  ctx.fillStyle = "#c93b32"; ctx.fillRect(-35, 34, 70, 12);
  // Canopy with pilot silhouette
  const glass = ctx.createLinearGradient(0, -72, 0, -6);
  glass.addColorStop(0, "#bfeaff"); glass.addColorStop(1, "#2b6ea8");
  ctx.fillStyle = glass; ctx.beginPath();
  ctx.ellipse(0, -38, 24, 38, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "rgba(20,40,70,0.75)";
  ctx.beginPath(); ctx.arc(0, -30, 11, 0, 7); ctx.fill();
  ctx.fillRect(-13, -22, 26, 22);
  ctx.strokeStyle = "#22384f"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(0, -38, 24, 38, 0, 0, 7); ctx.stroke();
  // Propeller blur + spinner
  ctx.fillStyle = "rgba(30,40,55,0.20)";
  ctx.beginPath(); ctx.ellipse(0, -88, 92, 13, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = "rgba(30,40,55,0.5)"; ctx.lineWidth = 5;
  const pa = t * 40;
  ctx.beginPath();
  ctx.moveTo(Math.cos(pa) * 88, -88 + Math.sin(pa) * 10);
  ctx.lineTo(-Math.cos(pa) * 88, -88 - Math.sin(pa) * 10); ctx.stroke();
  ctx.fillStyle = "#22384f"; ctx.beginPath(); ctx.arc(0, -88, 10, 0, 7); ctx.fill();
  // Gear + nav lights
  if (p.gear) {
    ctx.strokeStyle = "#33475e"; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-24, 52); ctx.lineTo(-38, 86);
    ctx.moveTo(24, 52); ctx.lineTo(38, 86); ctx.stroke();
    ctx.fillStyle = "#1c2733";
    ctx.beginPath(); ctx.ellipse(-40, 92, 11, 15, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(40, 92, 11, 15, 0, 0, 7); ctx.fill();
  }
  ctx.fillStyle = Math.sin(t * 6) > 0 ? "#ff4444" : "#aa2222";
  ctx.beginPath(); ctx.arc(-262, 34, 7, 0, 7); ctx.fill();
  ctx.fillStyle = Math.sin(t * 6) > 0 ? "#33ff77" : "#1d9e4b";
  ctx.beginPath(); ctx.arc(262, 34, 7, 0, 7); ctx.fill();
  ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(0, 96, 5, 0, 7); ctx.fill();
  ctx.restore();
}
