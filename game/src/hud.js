// HUD, compass tape, lit instrument panel, minimap and mission banners.
import { clamp, deg } from "./config.js";
import { terrainHeight } from "./terrain.js";

const FONT = "Verdana, Geneva, sans-serif";
function panel(ctx, x, y, w, h) {
  ctx.fillStyle = "rgba(6,22,40,0.62)";
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = "rgba(140,220,255,0.5)"; ctx.lineWidth = 1.5; ctx.stroke();
}
export function drawHud(ctx, W, H, p, game) {
  const altFt = Math.round(Math.max(0, p.y - terrainHeight(p.x, p.z)) * 3.28);
  const spdKt = Math.round(p.speed * 1.94), hdg = Math.round(deg(p.heading));
  // Top-left flight data: altitude, speed, heading always readable.
  panel(ctx, 16, 14, 300, 104);
  ctx.fillStyle = "#8fe3ff"; ctx.font = `bold 15px ${FONT}`; ctx.textAlign = "left";
  ctx.fillText("ALT", 32, 44); ctx.fillText("SPD", 132, 44); ctx.fillText("HDG", 232, 44);
  ctx.fillStyle = "#ffffff"; ctx.font = `bold 30px ${FONT}`;
  ctx.fillText(String(altFt), 30, 80);
  ctx.fillText(String(spdKt), 130, 80);
  ctx.fillText(String(hdg).padStart(3, "0") + "°", 228, 80);
  ctx.font = `12px ${FONT}`; ctx.fillStyle = "#bfe6ff";
  ctx.fillText("ft AGL", 32, 100); ctx.fillText("knots", 132, 100);
  ctx.fillText(p.gear ? "GEAR DOWN" : "GEAR UP", 228, 100);
  // Compass tape across the top centre.
  panel(ctx, W / 2 - 210, 14, 420, 44);
  ctx.save(); ctx.beginPath(); ctx.rect(W / 2 - 204, 16, 408, 40); ctx.clip();
  ctx.textAlign = "center";
  for (let bearing = 0; bearing < 360; bearing += 10) {
    let d = bearing - hdg; if (d > 180) d -= 360; if (d < -180) d += 360;
    if (Math.abs(d) > 62) continue;
    const x = W / 2 + d * 3.4;
    ctx.fillStyle = bearing % 90 === 0 ? "#ffd94d" : "#dff3ff";
    ctx.font = `bold ${bearing % 30 === 0 ? 17 : 12}px ${FONT}`;
    const label = { 0: "N", 90: "E", 180: "S", 270: "W" }[bearing]
      ?? (bearing % 30 === 0 ? String(bearing / 10).padStart(2, "0") : "|");
    ctx.fillText(label, x, 44);
  }
  ctx.restore();
  ctx.fillStyle = "#ffd94d"; ctx.beginPath();
  ctx.moveTo(W / 2 - 8, 14); ctx.lineTo(W / 2 + 8, 14); ctx.lineTo(W / 2, 26);
  ctx.closePath(); ctx.fill();
  // Mission card top-right.
  panel(ctx, W - 336, 14, 320, 104);
  ctx.textAlign = "left"; ctx.fillStyle = "#ffd94d";
  ctx.font = `bold 18px ${FONT}`;
  ctx.fillText(`Mission ${game.mission.id}: ${game.mission.name}`, W - 318, 42);
  ctx.fillStyle = "#ffffff"; ctx.font = `15px ${FONT}`;
  const obj = game.nextRing < game.mission.rings.length
    ? `Ring ${game.nextRing + 1} of ${game.mission.rings.length} — follow the gold ring`
    : "All rings clear — land on runway 36";
  ctx.fillText(obj, W - 318, 68);
  ctx.fillStyle = "#bfe6ff"; ctx.font = `14px ${FONT}`;
  ctx.fillText(`Score ${game.score}   Time ${fmtTime(game.time)}   Best ${game.best || "—"}`,
               W - 318, 94);
  // Fuel / hull / throttle bars bottom-right.
  panel(ctx, W - 256, H - 132, 240, 86);
  bar(ctx, W - 238, H - 112, 150, "FUEL", p.fuel, p.fuel < 20 ? "#ff5544" : "#57d977");
  bar(ctx, W - 238, H - 86, 150, "HULL", p.hull, p.hull < 35 ? "#ff5544" : "#57b6ff");
  bar(ctx, W - 238, H - 60, 150, "THR", p.throttle * 100, "#ffd94d");
  if (p.stalled && p.state === "flying") {
    ctx.fillStyle = Math.sin(game.t * 8) > 0 ? "#ff4433" : "#ffcc33";
    ctx.font = `bold 34px ${FONT}`; ctx.textAlign = "center";
    ctx.fillText("⚠ STALL — nose down, add power", W / 2, H * 0.24);
  }
  if (p.fuel < 18 && p.state === "flying") {
    ctx.fillStyle = "#ffaa33"; ctx.font = `bold 20px ${FONT}`; ctx.textAlign = "center";
    ctx.fillText("LOW FUEL", W / 2, H * 0.24 + 34);
  }
  drawMinimap(ctx, W, H, p, game);
  if (game.banner) {
    ctx.fillStyle = "rgba(6,22,40,0.72)";
    ctx.beginPath(); ctx.roundRect(W / 2 - 330, H * 0.30, 660, 92, 14); ctx.fill();
    ctx.strokeStyle = "#ffd94d"; ctx.stroke();
    ctx.fillStyle = "#ffffff"; ctx.font = `bold 30px ${FONT}`; ctx.textAlign = "center";
    ctx.fillText(game.banner, W / 2, H * 0.30 + 42);
    ctx.font = `16px ${FONT}`; ctx.fillStyle = "#bfe6ff";
    ctx.fillText(game.bannerSub || "", W / 2, H * 0.30 + 70);
  }
}
function bar(ctx, x, y, w, label, v, colour) {
  ctx.fillStyle = "#bfe6ff"; ctx.font = `bold 12px ${FONT}`; ctx.textAlign = "left";
  ctx.fillText(label, x, y + 4);
  ctx.fillStyle = "rgba(255,255,255,0.18)"; ctx.fillRect(x + 48, y - 8, w, 13);
  ctx.fillStyle = colour; ctx.fillRect(x + 48, y - 8, w * clamp(v, 0, 100) / 100, 13);
}
function drawMinimap(ctx, W, H, p, game) {
  const mx = 16, my = H - 196, mw = 168, mh = 150;
  panel(ctx, mx, my, mw, mh);
  const toMap = (x, z) => [mx + mw / 2 + x * 0.026, my + mh - 18 - (z + 1400) * 0.02];
  ctx.fillStyle = "#1b6fa8"; ctx.fillRect(mx + 6, my + 6, 34, mh - 12); // sea
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 4;
  const [rx1, ry1] = toMap(0, -650), [rx2, ry2] = toMap(0, 650);
  ctx.beginPath(); ctx.moveTo(rx1, ry1); ctx.lineTo(rx2, ry2); ctx.stroke();
  game.mission.rings.forEach((r, i) => {
    const [x, y] = toMap(r[0], r[2]);
    ctx.fillStyle = i < game.nextRing ? "#57d977" : i === game.nextRing ? "#ffd94d" : "#57d9eb";
    ctx.beginPath(); ctx.arc(x, y, i === game.nextRing ? 6 : 4, 0, 7); ctx.fill();
  });
  const [px, py] = toMap(p.x, p.z);
  ctx.save(); ctx.translate(px, py); ctx.rotate(p.heading);
  ctx.fillStyle = "#ffffff"; ctx.beginPath();
  ctx.moveTo(0, -9); ctx.lineTo(6, 7); ctx.lineTo(-6, 7); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = "#bfe6ff"; ctx.font = `11px ${FONT}`; ctx.textAlign = "left";
  ctx.fillText("EMBER COAST", mx + 44, my + 20);
}
export const fmtTime = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

// Lit cockpit: glareshield, six-pack gauges, yoke and throttle quadrant.
export function drawCockpit(ctx, W, H, p, game) {
  const top = H * 0.66;
  const g = ctx.createLinearGradient(0, top, 0, H);
  g.addColorStop(0, "#2a3542"); g.addColorStop(1, "#10161f");
  ctx.fillStyle = g; ctx.beginPath();
  ctx.moveTo(0, H); ctx.lineTo(0, top + 40);
  ctx.quadraticCurveTo(W / 2, top - 46, W, top + 40);
  ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#54687c"; ctx.lineWidth = 3; ctx.stroke();
  // Windshield pillars
  ctx.fillStyle = "#1a232f";
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W * 0.07, 0);
  ctx.lineTo(W * 0.16, top + 30); ctx.lineTo(0, top + 60); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(W, 0); ctx.lineTo(W * 0.93, 0);
  ctx.lineTo(W * 0.84, top + 30); ctx.lineTo(W, top + 60); ctx.closePath(); ctx.fill();
  const altFt = Math.max(0, p.y - terrainHeight(p.x, p.z)) * 3.28;
  const gauges = [
    ["SPD kt", p.speed * 1.94, 240], ["ALT ft", altFt % 1000, 1000],
    ["HDG", deg(p.heading), 360], ["V/S", p.vspeed * 197, 2000],
    ["FUEL", p.fuel, 100], ["THR %", p.throttle * 100, 100],
  ];
  gauges.forEach(([label, v, max], i) => {
    const x = W / 2 + (i - 2.5) * 118, y = top + 92;
    gauge(ctx, x, y, 50, label, v, max);
  });
  // Artificial horizon centre
  const hx = W / 2, hy = top + 92;
  ctx.save(); ctx.beginPath(); ctx.arc(hx, hy - 118, 44, 0, 7); ctx.clip();
  ctx.translate(hx, hy - 118); ctx.rotate(-p.roll);
  ctx.fillStyle = "#3f8fd2"; ctx.fillRect(-60, -60 + p.pitch * 90, 120, 60);
  ctx.fillStyle = "#8a6238"; ctx.fillRect(-60, p.pitch * 90, 120, 60);
  ctx.restore();
  ctx.strokeStyle = "#ffd94d"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(hx - 34, hy - 118); ctx.lineTo(hx - 10, hy - 118);
  ctx.moveTo(hx + 10, hy - 118); ctx.lineTo(hx + 34, hy - 118); ctx.stroke();
  ctx.beginPath(); ctx.arc(hx, hy - 118, 44, 0, 7);
  ctx.strokeStyle = "#0c1219"; ctx.lineWidth = 6; ctx.stroke();
  // Yoke
  ctx.strokeStyle = "#0c1219"; ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(W / 2, H + 6); ctx.lineTo(W / 2, top + 168); ctx.stroke();
  ctx.save(); ctx.translate(W / 2, top + 164); ctx.rotate(-p.roll * 0.8);
  ctx.beginPath(); ctx.arc(0, 0, 62, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
  ctx.fillStyle = "#c93b32"; ctx.beginPath(); ctx.arc(0, -8, 15, 0, 7); ctx.fill();
  ctx.restore();
  // Warning lamps
  const lamps = [["GEAR", p.gear ? "#57d977" : "#33475e"],
                 ["STALL", p.stalled ? "#ff4433" : "#33475e"],
                 ["FUEL", p.fuel < 18 ? "#ffaa33" : "#33475e"]];
  lamps.forEach(([label, c], i) => {
    const x = W * 0.80 + i * 74, y = top + 66;
    ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(x, y, 64, 26, 5); ctx.fill();
    ctx.fillStyle = "#0c1219"; ctx.font = `bold 13px ${FONT}`; ctx.textAlign = "center";
    ctx.fillText(label, x + 32, y + 18);
  });
}
function gauge(ctx, x, y, r, label, v, max) {
  ctx.fillStyle = "#0c1219"; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  ctx.strokeStyle = "#8fe3ff"; ctx.lineWidth = 2.5; ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + i / 10 * Math.PI * 1.5;
    ctx.strokeStyle = "#dff3ff"; ctx.lineWidth = i % 5 ? 1.5 : 3;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * (r - 9), y + Math.sin(a) * (r - 9));
    ctx.lineTo(x + Math.cos(a) * (r - 3), y + Math.sin(a) * (r - 3)); ctx.stroke();
  }
  const frac = clamp(v / max, -0.05, 1);
  const a = Math.PI * 0.75 + frac * Math.PI * 1.5;
  ctx.strokeStyle = "#ffd94d"; ctx.lineWidth = 4; ctx.beginPath();
  ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * (r - 13), y + Math.sin(a) * (r - 13));
  ctx.stroke();
  ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fill();
  ctx.fillStyle = "#8fe3ff"; ctx.font = `bold 12px ${FONT}`; ctx.textAlign = "center";
  ctx.fillText(label, x, y + r - 12);
  ctx.fillStyle = "#ffffff"; ctx.font = `bold 15px ${FONT}`;
  ctx.fillText(String(Math.round(v)), x, y + 24);
}
