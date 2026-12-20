// Flight model: throttle, lift, stall, fuel, damage and ground handling.
import { WORLD, clamp, wrapAngle } from "./config.js";
import { terrainHeight } from "./terrain.js";

export function newPlane() {
  return { x: 0, y: 300, z: -1900, heading: 0, pitch: 0.02, roll: 0,
           speed: 62, throttle: 0.62, fuel: 100, hull: 100, gear: true,
           vspeed: 0, state: "flying", message: "", msgT: 0 };
}
export function stepFlight(p, input, dt) {
  if (p.state !== "flying") return;
  p.throttle = clamp(p.throttle + input.throttle * dt * 0.55, 0, 1);
  if (p.fuel <= 0) p.throttle = 0;
  p.fuel = Math.max(0, p.fuel - dt * (0.22 + p.throttle * 0.85));

  const authority = clamp(p.speed / 55, 0.35, 1.25);
  p.roll += ((input.roll * 0.95) - p.roll) * Math.min(1, dt * 3.2);
  p.pitch = clamp(p.pitch + input.pitch * dt * 0.55 * authority, -0.62, 0.55);
  if (!input.pitch) p.pitch += (0.01 - p.pitch) * dt * 0.5;
  p.heading = wrapAngle(p.heading + Math.sin(p.roll) * dt * 0.62 * authority
                        + input.rudder * dt * 0.25);

  const thrust = p.throttle * 34;
  const drag = 0.0026 * p.speed * p.speed + (p.gear ? 1.6 : 0)
             + Math.abs(Math.sin(p.roll)) * 3.2;
  p.speed = clamp(p.speed + (thrust - drag - Math.sin(p.pitch) * 22) * dt,
                  0, WORLD.maxSpeed);

  const stalled = p.speed < WORLD.stallSpeed;
  const liftPitch = stalled ? -0.28 : p.pitch;
  const vx = Math.sin(p.heading) * Math.cos(liftPitch) * p.speed;
  const vz = Math.cos(p.heading) * Math.cos(liftPitch) * p.speed;
  p.vspeed = Math.sin(liftPitch) * p.speed - (stalled ? 9 : 0);
  p.x += vx * dt; p.z += vz * dt; p.y += p.vspeed * dt;
  p.y = Math.min(p.y, WORLD.ceiling);
  p.stalled = stalled;

  const ground = Math.max(terrainHeight(p.x, p.z), 0);
  if (p.y <= ground + 3) {
    const onRunway = Math.abs(p.x) < WORLD.runwayHalfWidth + 6
                  && Math.abs(p.z) < WORLD.runwayHalfLength;
    const gentle = p.vspeed > -7 && Math.abs(p.roll) < 0.35 && p.speed > 26;
    if (onRunway && p.gear && gentle) {
      p.state = "landed"; p.y = ground + 3;
      p.message = "Touchdown! Roll out with B to brake, R to fly again.";
    } else if (!onRunway && p.gear && p.vspeed > -4 && p.speed < 46) {
      p.state = "landed"; p.y = ground + 3; p.hull = Math.max(8, p.hull - 35);
      p.message = "Rough field landing — bent gear, but you walked away. R to retry.";
    } else {
      p.state = "crashed"; p.y = ground + 3; p.hull = 0;
      p.message = p.gear ? "Crash. Watch sink rate and bank on final. R to retry."
                         : "Gear-up crash! Press G before landing. R to retry.";
    }
    p.speed = 0;
  }
}
