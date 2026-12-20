// Skylark Courier — Ring Run over Ember Coast.
// A complete original flight game: three missions, sky-rings, fuel and hull
// decisions, stall behaviour, gear/brake landing discipline and a lit cockpit.
import { MISSIONS, WORLD } from "./config.js";
import { scatter } from "./terrain.js";
import { newPlane, stepFlight } from "./flight.js";
import { makeCamera, drawWorld, drawAircraft } from "./render.js";
import { drawHud, drawCockpit, fmtTime } from "./hud.js";
import { makeInput } from "./input.js";
import { makeAudio } from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const params = new URLSearchParams(location.search);
const shot = params.get("shot");
const world = scatter(20261220);
const audio = makeAudio();

const game = {
  mission: MISSIONS[0], plane: newPlane(), nextRing: 0, score: 0,
  time: 0, t: 0, cockpit: false, paused: false, banner: "", bannerSub: "",
  bannerT: 0, best: null, finished: false,
};
function startMission(i) {
  game.mission = MISSIONS[i]; game.plane = newPlane();
  game.nextRing = 0; game.score = 0; game.time = 0; game.finished = false;
  game.banner = `Mission ${game.mission.id}: ${game.mission.name}`;
  game.bannerSub = game.mission.brief; game.bannerT = 4.5;
}
const input = makeInput(canvas, {
  click: () => audio.start(),
  key(k) {
    audio.start();
    if (k === "c") game.cockpit = !game.cockpit;
    if (k === "g" && game.plane.state === "flying") game.plane.gear = !game.plane.gear;
    if (k === "p") game.paused = !game.paused;
    if (k === "m") audio.toggleMute();
    if (k === "r") startMission(game.mission.id - 1);
    if (["1", "2", "3"].includes(k)) startMission(Number(k) - 1);
  },
});
function checkRings() {
  const p = game.plane;
  if (game.nextRing >= game.mission.rings.length) return;
  const [x, y, z] = game.mission.rings[game.nextRing];
  if (Math.hypot(p.x - x, p.y - y, p.z - z) < WORLD.ringRadius + 14) {
    game.nextRing++; game.score += 250; audio.chime();
    game.banner = game.nextRing >= game.mission.rings.length
      ? "All rings clear!" : `Ring ${game.nextRing} clear  +250`;
    game.bannerSub = game.nextRing >= game.mission.rings.length
      ? "Line up on runway 36 — gear down (G), gentle sink rate."
      : "Next ring is gold. Watch fuel and speed in the turn.";
    game.bannerT = 2.6;
  }
}
function checkFinish() {
  const p = game.plane;
  if (game.finished || p.state === "flying") return;
  game.finished = true;
  if (p.state === "landed" && game.nextRing >= game.mission.rings.length) {
    const bonus = Math.round(p.fuel * 4 + p.hull * 3);
    game.score += 1000 + bonus;
    if (!game.best || game.score > game.best) game.best = game.score;
    game.banner = `Mission complete!  Score ${game.score}`;
    game.bannerSub = `Time ${fmtTime(game.time)} · fuel/hull bonus +${bonus} · R replay, 1/2/3 next mission`;
  } else if (p.state === "landed") {
    game.banner = "Landed early";
    game.bannerSub = `${game.nextRing}/${game.mission.rings.length} rings — R to fly the mission again`;
  } else {
    game.banner = "Skylark down";
    game.bannerSub = p.message;
  }
  game.bannerT = 999;
}
// Deterministic poses for the maker's screenshots (?shot=cover|rings|landing|cockpit).
function poseShot() {
  const p = game.plane;
  if (shot === "cover") {           // chase view, gold ring + runway ahead
    Object.assign(p, { x: -150, y: 285, z: 820, heading: 0.03, pitch: 0.02,
                       roll: 0.10, speed: 66, throttle: 0.68, gear: false });
    game.nextRing = 0; game.score = 500; game.time = 74;
  } else if (shot === "rings") {    // banked turn toward the next ring, mission 2
    game.mission = MISSIONS[1];
    Object.assign(p, { x: -1080, y: 190, z: 1520, heading: -0.18, pitch: 0.05,
                       roll: -0.52, speed: 74, throttle: 0.78, gear: false, fuel: 71 });
    game.nextRing = 1; game.score = 750; game.time = 132;
  } else if (shot === "landing") {  // final approach, gear down, runway ahead
    Object.assign(p, { x: -95, y: 118, z: -1080, heading: -0.01, pitch: -0.05,
                       roll: 0.04, speed: 48, throttle: 0.34, gear: true, fuel: 38 });
    game.nextRing = game.mission.rings.length; game.score = 2750; game.time = 318;
  } else if (shot === "cockpit") {  // lit instruments, dusk rescue mission
    game.mission = MISSIONS[2]; game.cockpit = true;
    Object.assign(p, { x: 260, y: 340, z: 700, heading: 0.30, pitch: 0.03,
                       roll: 0.22, speed: 71, throttle: 0.74, gear: false, fuel: 64 });
    game.nextRing = 0; game.score = 250; game.time = 96;
  }
  game.banner = ""; game.bannerT = 0;
}
startMission(0);
if (shot) poseShot();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!game.paused && !shot) {
    game.t += dt;
    if (game.plane.state === "flying") {
      game.time += dt;
      stepFlight(game.plane, input.read(), dt);
      checkRings();
    }
    checkFinish();
    if (game.bannerT > 0 && game.bannerT < 900) {
      game.bannerT -= dt; if (game.bannerT <= 0) game.banner = "";
    }
    audio.update(game.plane.throttle, game.plane.speed);
  } else {
    game.t += dt; // keep lights/prop alive in shot + pause poses
  }
  const W = canvas.width, H = canvas.height, p = game.plane;
  const cam = makeCamera(p, game.cockpit);
  drawWorld(ctx, W, H, p, cam, world, game.mission, game.nextRing, game.t);
  if (game.cockpit) drawCockpit(ctx, W, H, p, game);
  else drawAircraft(ctx, W, H, p, game.t);
  drawHud(ctx, W, H, p, game);
  if (game.paused) {
    ctx.fillStyle = "rgba(6,22,40,0.55)"; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#ffffff"; ctx.font = "bold 44px Verdana"; ctx.textAlign = "center";
    ctx.fillText("Paused — P to resume", W / 2, H / 2);
  }
  requestAnimationFrame(frame);
}
function resize() {
  canvas.width = Math.min(1600, innerWidth);
  canvas.height = Math.round(canvas.width * innerHeight / innerWidth);
}
addEventListener("resize", resize); resize();
if (shot) { canvas.width = 1280; canvas.height = 720; }
requestAnimationFrame(frame);
