// The screenshot scenes behind ?shot=title|play|scan|complete. Each one plays
// the real rules forward from a fresh world for a fixed number of steps,
// steered by a simple autopilot (fly toward the nearest unsurveyed site, scan
// when close, hold the survey beam), so the frame is what a short game really
// looks like and the same seed always gives the same frame.
import { STEP } from './config.js';
import { EVENT_COMPLETE, EVENT_SURVEYED } from './world.js';
import { steerToWaypoint } from './ship.js';
import { SCREEN_COMPLETE, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const TITLE_SECONDS = 6;
const PLAY_SECONDS = 24;
const SCAN_SECONDS = 12;
const COMPLETE_LIMIT_SECONDS = 1500;
const SAMPLE = 1 / 30;

/** Fly toward the nearest unsurveyed site; detour to Haven Ring when fuel is
 *  low, scan when close, and hold the survey beam once in range. */
function autopilot(world) {
  const state = world.state;
  const ship = state.ship;
  const stationDistance = Math.hypot(ship.x - world.state.station.x, ship.y - world.state.station.y);
  const nearStation = stationDistance < world.state.station.radius + 40;
  if (ship.fuel < 42 && !nearStation) {
    const steer = steerToWaypoint(ship, { x: world.state.station.x, y: world.state.station.y });
    return { thrust: steer.thrust, turn: steer.turn, scan: false, survey: false };
  }
  if (nearStation && ship.fuel < 96) {
    return { thrust: 0, turn: 0, scan: false, survey: false };
  }
  let target = null;
  let bestDistance = Infinity;
  for (const site of state.sites) {
    if (site.surveyed) continue;
    const d = Math.hypot(site.x - state.ship.x, site.y - state.ship.y);
    if (d < bestDistance) {
      bestDistance = d;
      target = site;
    }
  }
  if (!target) return { thrust: 0, turn: 0, scan: false, survey: false };
  if (world.nearestSiteInRange()) return { thrust: 0, turn: 0, scan: false, survey: true };
  if (bestDistance < 700 && state.scanCooldown <= 0 && state.ship.fuel > 20) {
    return { thrust: 0, turn: 0, scan: true, survey: false };
  }
  const steer = steerToWaypoint(state.ship, { x: target.x, y: target.y });
  return { thrust: steer.thrust, turn: steer.turn, scan: false, survey: false };
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * `onEvent` hears every event the world raises, so the caller can log it.
 */
export function stageShot(name, world, onEvent) {
  world.reset();
  const steps = (seconds) => Math.floor(seconds / STEP);
  if (name !== 'play' && name !== 'scan' && name !== 'complete') {
    for (let i = 0; i < steps(TITLE_SECONDS); i += 1) world.step(STEP, { thrust: 0, turn: 0, scan: false, survey: false });
    return { screen: SCREEN_TITLE };
  }
  if (name === 'scan') {
    for (let i = 0; i < steps(SCAN_SECONDS); i += 1) {
      const input = autopilot(world);
      const events = world.step(STEP, input);
      if (onEvent) onEvent(events, world);
    }
    return { screen: SCREEN_PLAY };
  }
  const limit = name === 'complete' ? COMPLETE_LIMIT_SECONDS : PLAY_SECONDS;
  for (let i = 0; i < steps(limit); i += 1) {
    const input = autopilot(world);
    const events = world.step(STEP, input);
    if (onEvent) onEvent(events, world);
    if (events & EVENT_COMPLETE) break;
    if (world.state.timeUp) break;
  }
  if (world.state.complete) return { screen: SCREEN_COMPLETE };
  if (world.state.timeUp) return { screen: SCREEN_OVER };
  return { screen: SCREEN_PLAY };
}

export { SAMPLE, EVENT_SURVEYED };
