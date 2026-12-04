// The charted sector: its stars, its planets, its wrecks, and the rules that
// turn flying into surveying. Every site is an original invention of this game:
// Vellora, Kessith, Thalor, Nyxara, Brindle, Ostram, the wreck of the Halcyon,
// and the Whisper Rift. Nothing here is borrowed from another game.
import { MISSION, REWARD_BANDS, SCAN, SHIP, STATION, WORLD } from './config.js';

export const EVENT_SURVEYED = 1;
export const EVENT_SCANNED = 2;
export const EVENT_REFUEL = 4;
export const EVENT_OUT_OF_FUEL = 8;
export const EVENT_COMPLETE = 16;
export const EVENT_TIME_UP = 32;

export const KIND_PLANET = 'planet';
export const KIND_DERELICT = 'derelict';
export const KIND_ANOMALY = 'anomaly';
export const KIND_STATION = 'station';

// The eight surveyable sites, placed by hand so the map reads as a journey:
// a near ring to learn on, a mid ring to plan around, and a far ring that pays
// best and costs the most fuel to reach.
const SITE_DEFS = [
  { id: 'vellora', name: 'Vellora', kind: KIND_PLANET, x: 1420, y: 980, radius: 64, color: '#e07840', ring: true, blurb: 'a rust-red world of basalt dunes and glass storms' },
  { id: 'kessith', name: 'Kessith', kind: KIND_PLANET, x: 2250, y: 1010, radius: 52, color: '#4fb3a9', ring: false, blurb: 'a teal ocean world, its shallows thick with kelp light' },
  { id: 'thalor', name: 'Thalor', kind: KIND_PLANET, x: 1150, y: 1750, radius: 78, color: '#c9a86a', ring: true, blurb: 'a banded giant whose storms sing on the radio' },
  { id: 'nyxara', name: 'Nyxara', kind: KIND_PLANET, x: 2580, y: 1780, radius: 46, color: '#8f7fd6', ring: false, blurb: 'a violet ice world, auroras frozen into its poles' },
  { id: 'brindle', name: 'Brindle', kind: KIND_PLANET, x: 900, y: 640, radius: 40, color: '#7fb069', ring: false, blurb: 'a green garden world, unclaimed and overgrown' },
  { id: 'ostram', name: 'Ostram', kind: KIND_PLANET, x: 3050, y: 620, radius: 58, color: '#d95f6e', ring: true, blurb: 'a crimson desert world, its canyons full of crystal' },
  { id: 'halcyon', name: 'Halcyon Wreck', kind: KIND_DERELICT, x: 2950, y: 2150, radius: 42, color: '#9aa5b1', ring: false, blurb: 'the derelict colony ship Halcyon, dark for forty years' },
  { id: 'rift', name: 'Whisper Rift', kind: KIND_ANOMALY, x: 620, y: 2150, radius: 56, color: '#5fd6ff', ring: false, blurb: 'an anomaly that hums in a language no one has decoded' },
];

function bandFor(distance) {
  for (const band of REWARD_BANDS) {
    if (distance <= band.maxDistance) return band;
  }
  return REWARD_BANDS[REWARD_BANDS.length - 1];
}

function rewardFor(site) {
  const dx = site.x - STATION.x;
  const dy = site.y - STATION.y;
  const band = bandFor(Math.hypot(dx, dy));
  if (site.kind === KIND_DERELICT) return { data: 10, salvage: 14, crystal: 2 };
  if (site.kind === KIND_ANOMALY) return { data: 30, salvage: 0, crystal: 4 };
  return { data: band.data, salvage: band.salvage, crystal: band.crystal };
}

export function createWorld(random) {
  const stars = [];
  for (let i = 0; i < 520; i += 1) {
    stars.push({
      x: random.range(0, WORLD.width),
      y: random.range(0, WORLD.height),
      size: random.range(0.6, 2.4),
      twinkle: random.range(0, Math.PI * 2),
      warm: random.next() < 0.22,
    });
  }
  const nebulae = [];
  const nebulaHues = ['#243a6e', '#4a2a5e', '#1e4a44', '#5e2a35'];
  for (let i = 0; i < 9; i += 1) {
    nebulae.push({
      x: random.range(200, WORLD.width - 200),
      y: random.range(200, WORLD.height - 200),
      radius: random.range(260, 520),
      color: nebulaHues[i % nebulaHues.length],
    });
  }

  const sites = SITE_DEFS.map((def) => ({
    ...def,
    reward: rewardFor(def),
    surveyed: false,
    revealed: false,
    surveyProgress: 0,
  }));

  const state = {
    stars,
    nebulae,
    sites,
    station: { ...STATION },
    ship: {
      x: STATION.x,
      y: STATION.y + STATION.radius + 60,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,
      fuel: SHIP.fuelMax,
      hull: SHIP.hullMax,
    },
    waypoint: null,
    pulses: [],
    salvage: 0,
    crystal: 0,
    data: 0,
    surveyedCount: 0,
    missionTime: 0,
    scanCooldown: 0,
    surveying: null,
    outOfFuel: false,
    complete: false,
    timeUp: false,
  };

  function nearestSiteInRange() {
    let best = null;
    let bestDistance = Infinity;
    for (const site of state.sites) {
      if (site.surveyed) continue;
      const d = Math.hypot(site.x - state.ship.x, site.y - state.ship.y) - site.radius;
      if (d < SCAN.surveyRange && d < bestDistance) {
        best = site;
        bestDistance = d;
      }
    }
    return best;
  }

  function finishSurvey(site) {
    site.surveyed = true;
    site.surveyProgress = 0;
    state.surveying = null;
    state.salvage += site.reward.salvage;
    state.crystal += site.reward.crystal;
    state.data += site.reward.data;
    state.surveyedCount += 1;
    if (state.surveyedCount >= MISSION.targetSites || state.data >= MISSION.targetData) {
      state.complete = true;
      return EVENT_SURVEYED | EVENT_COMPLETE;
    }
    return EVENT_SURVEYED;
  }

  function reset() {
    for (const site of state.sites) {
      site.surveyed = false;
      site.revealed = false;
      site.surveyProgress = 0;
    }
    state.ship.x = STATION.x;
    state.ship.y = STATION.y + STATION.radius + 60;
    state.ship.vx = 0;
    state.ship.vy = 0;
    state.ship.angle = -Math.PI / 2;
    state.ship.fuel = SHIP.fuelMax;
    state.ship.hull = SHIP.hullMax;
    state.waypoint = null;
    state.pulses = [];
    state.salvage = 0;
    state.crystal = 0;
    state.data = 0;
    state.surveyedCount = 0;
    state.missionTime = 0;
    state.scanCooldown = 0;
    state.surveying = null;
    state.outOfFuel = false;
    state.complete = false;
    state.timeUp = false;
  }

  // Advance the world one fixed step. `thrust` is -1..1 along the ship's nose,
  // `turn` is -1..1, `scan` requests a pulse, `survey` holds the survey beam.
  // Returns an event bitmask the loop turns into log lines and sounds.
  function step(dt, input) {
    let events = 0;
    const ship = state.ship;
    state.missionTime += dt;
    if (state.missionTime >= MISSION.timeLimitSeconds && !state.complete) {
      state.timeUp = true;
      return events | EVENT_TIME_UP;
    }
    if (state.scanCooldown > 0) state.scanCooldown -= dt;

    const nearStation = Math.hypot(ship.x - STATION.x, ship.y - STATION.y) < STATION.radius + 40;
    if (nearStation && ship.fuel < SHIP.fuelMax) {
      const before = ship.fuel;
      ship.fuel = Math.min(SHIP.fuelMax, ship.fuel + STATION.refuelPerSecond * dt);
      if (before < SHIP.fuelMax && ship.fuel >= SHIP.fuelMax) events |= EVENT_REFUEL;
      state.outOfFuel = false;
    }

    ship.angle += input.turn * SHIP.turnRate * dt;
    const thrusting = input.thrust > 0 && ship.fuel > 0;
    if (thrusting) {
      ship.vx += Math.cos(ship.angle) * SHIP.thrust * input.thrust * dt;
      ship.vy += Math.sin(ship.angle) * SHIP.thrust * input.thrust * dt;
      ship.fuel = Math.max(0, ship.fuel - SHIP.thrustFuelPerSecond * input.thrust * dt);
      if (ship.fuel <= 0 && !state.outOfFuel) {
        state.outOfFuel = true;
        events |= EVENT_OUT_OF_FUEL;
      }
    }
    const drag = Math.exp(-SHIP.drag * dt);
    ship.vx *= drag;
    ship.vy *= drag;
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > SHIP.maxSpeed) {
      ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
      ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
    }
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
    ship.x = Math.max(20, Math.min(WORLD.width - 20, ship.x));
    ship.y = Math.max(20, Math.min(WORLD.height - 20, ship.y));

    if (input.scan && state.scanCooldown <= 0 && ship.fuel >= SHIP.scanFuelCost) {
      ship.fuel -= SHIP.scanFuelCost;
      state.scanCooldown = 1.2;
      state.pulses.push({ x: ship.x, y: ship.y, radius: 30, age: 0 });
      events |= EVENT_SCANNED;
    }

    for (let i = state.pulses.length - 1; i >= 0; i -= 1) {
      const pulse = state.pulses[i];
      pulse.age += dt;
      pulse.radius += SCAN.pulseSpeed * dt;
      if (pulse.age > SCAN.pulseLife) state.pulses.splice(i, 1);
    }

    // A pulse washes over a site and reveals it on the chart and in the log.
    for (const site of state.sites) {
      if (site.revealed) continue;
      for (const pulse of state.pulses) {
        if (Math.hypot(site.x - pulse.x, site.y - pulse.y) < pulse.radius + site.radius) {
          site.revealed = true;
          break;
        }
      }
    }

    const target = nearestSiteInRange();
    if (input.survey && target && !state.complete) {
      state.surveying = target;
      target.surveyProgress += dt / SCAN.surveySeconds;
      if (target.surveyProgress >= 1) events |= finishSurvey(target);
    } else {
      if (state.surveying) state.surveying.surveyProgress = Math.max(0, state.surveying.surveyProgress - dt * 2);
      state.surveying = null;
    }

    return events;
  }

  return { state, reset, step, nearestSiteInRange };
}
