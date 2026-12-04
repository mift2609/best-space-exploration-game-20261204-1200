// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps, and the renderer paints what is there. The game moves
// between five screens: title, play, paused, mission failed and sector charted.
//
// ?seed=N fixes the starfield. ?shot=title|play|scan|complete (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, MISSION, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_COMPLETE, EVENT_OUT_OF_FUEL, EVENT_REFUEL, EVENT_SCANNED, EVENT_SURVEYED, EVENT_TIME_UP } from './world.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createLog, discoveryLine, revealLine } from './log.js';
import { createRenderer, SCREEN_COMPLETE, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { steerToWaypoint, reachedWaypoint } from './ship.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();
const log = createLog();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

// Turn world events into log lines, sounds and announcements. `loggedSurveys`
// remembers which sites already got their discovery line, so a survey is
// logged exactly once however many frames the event is handled on.
const loggedSurveys = new Set();

function handleEvents(events, state) {
  if (events & EVENT_SCANNED) {
    audio.scan();
    log.add(state.missionTime, 'Scan pulse out — charting what it touches.');
    for (const site of state.sites) {
      if (site.revealed && !site.surveyed) log.add(state.missionTime, revealLine(site));
    }
  }
  if (events & EVENT_SURVEYED) {
    for (const site of state.sites) {
      if (site.surveyed && !loggedSurveys.has(site.id)) {
        loggedSurveys.add(site.id);
        log.add(state.missionTime, discoveryLine(site));
      }
    }
    audio.discovered();
  }
  if (events & EVENT_REFUEL) {
    audio.refuel();
    log.add(state.missionTime, 'Tanks full at Haven Ring. The Reach is open again.');
  }
  if (events & EVENT_OUT_OF_FUEL) {
    audio.alarm();
    log.add(state.missionTime, 'WARNING: fuel empty. Drift to Haven Ring or the mission ends here.');
  }
  if (events & EVENT_COMPLETE) {
    audio.complete();
    log.add(state.missionTime, 'All sites surveyed. The sector is charted — mission complete.');
  }
  if (events & EVENT_TIME_UP) {
    audio.alarm();
    log.add(state.missionTime, 'Mission clock expired.');
  }
}

function runShot(name) {
  loggedSurveys.clear();
  const scene = stageShot(name, world, (events) => handleEvents(events, world.state));
  log.add(world.state.missionTime, 'Cartographer aboard the survey skiff Kestrel. Chart the sector.');
  let painted = 0;
  function paint() {
    const ship = world.state.ship;
    const speed = Math.hypot(ship.vx, ship.vy);
    renderer.draw(world.state, scene.screen, log, readBest(), world.state.missionTime, speed > 120);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let lastSurveyTick = 0;

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    log.clear();
    loggedSurveys.clear();
    log.add(0, 'Cartographer aboard the survey skiff Kestrel. Chart the sector.');
    log.add(0, 'Haven Ring behind you, eight sites ahead. Fly safe.');
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Survey all 8 sites before the clock runs out.');
  }

  function endGame(complete) {
    screen = complete ? SCREEN_COMPLETE : SCREEN_OVER;
    if (world.state.data > best) {
      best = world.state.data;
      saveBest(best);
    }
    announce(complete ? `Sector charted. Data ${world.state.data}.` : `Mission failed. Data ${world.state.data}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      audio.setMuted(!audio.isMuted());
      announce(audio.isMuted() ? 'Sound muted.' : 'Sound on.');
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER || screen === SCREEN_COMPLETE)) {
      audio.unlock();
      startGame();
    } else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
  }

  function handleClick() {
    const click = input.takeClick();
    if (!click) return;
    audio.unlock();
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER || screen === SCREEN_COMPLETE) {
      startGame();
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    // Convert the click from screen pixels to world coordinates through the camera.
    const viewWidth = canvas.clientWidth;
    const viewHeight = canvas.clientHeight;
    const ship = world.state.ship;
    const cameraX = Math.max(0, Math.min(3600 - viewWidth, ship.x - viewWidth / 2));
    const cameraY = Math.max(0, Math.min(2600 - viewHeight, ship.y - viewHeight / 2));
    world.state.waypoint = { x: cameraX + click.x, y: cameraY + click.y };
  }

  function readFlightInput() {
    const waypoint = world.state.waypoint;
    const ship = world.state.ship;
    if (waypoint) {
      if (reachedWaypoint(ship, waypoint)) {
        world.state.waypoint = null;
      } else {
        const steer = steerToWaypoint(ship, waypoint);
        return { thrust: steer.thrust, turn: steer.turn, scan: input.scanPressed(), survey: input.surveyHeld() };
      }
    }
    return { thrust: input.thrust(), turn: input.turn(), scan: input.scanPressed(), survey: input.surveyHeld() };
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      world.step(STEP, { thrust: 0, turn: 0.08, scan: false, survey: false });
      return;
    }
    const flight = readFlightInput();
    const events = world.step(STEP, flight);
    audio.setThrust(flight.thrust > 0 && screen === SCREEN_PLAY);
    if (world.state.surveying && world.state.missionTime - lastSurveyTick > 0.35) {
      lastSurveyTick = world.state.missionTime;
      audio.surveyTick();
    }
    handleEvents(events, world.state);
    if (events & EVENT_COMPLETE) endGame(true);
    else if (events & EVENT_TIME_UP) endGame(false);
    else if (world.state.outOfFuel && world.state.ship.fuel <= 0) {
      const speed = Math.hypot(world.state.ship.vx, world.state.ship.vy);
      const nearStation = Math.hypot(world.state.ship.x - world.state.station.x, world.state.ship.y - world.state.station.y) < world.state.station.radius + 40;
      if (speed < 4 && !nearStation) endGame(false);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    handleClick();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
      audio.setThrust(false);
    }
    const thrusting = screen === SCREEN_PLAY && readFlightInput().thrust > 0;
    renderer.draw(world.state, screen, log, best, world.state.missionTime, thrusting);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Stellar Cartographer. Press Enter or click to launch.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
