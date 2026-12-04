// Tunables for Stellar Cartographer: the size of the charted sector, the ship's
// handling, and what a survey is worth. One place holds every number a designer
// would reach for first, so balancing never means hunting through the world code.
export const STEP = 1 / 60;
export const WORLD = { width: 3600, height: 2600 };
export const VIEW = { width: 1280, height: 720 };

export const SHIP = {
  radius: 14,
  thrust: 340,
  turnRate: 3.4,
  drag: 0.35,
  maxSpeed: 420,
  fuelMax: 100,
  thrustFuelPerSecond: 3.2,
  scanFuelCost: 2,
  hullMax: 100,
};

export const SCAN = {
  radius: 620,
  pulseSpeed: 520,
  pulseLife: 1.4,
  surveyRange: 96,
  surveySeconds: 1.1,
};

export const STATION = { x: 1800, y: 1300, radius: 130, refuelPerSecond: 26 };

export const BEST_KEY = 'stellar-cartographer-best';

export const MISSION = {
  targetSites: 8,
  targetData: 120,
  timeLimitSeconds: 900,
};

// Reward bands by how far a site sits from Haven Ring: the further the chart,
// the richer the find. A site's band is fixed when the world is built.
export const REWARD_BANDS = [
  { maxDistance: 700, data: 8, salvage: 2, crystal: 0, label: 'near' },
  { maxDistance: 1300, data: 14, salvage: 4, crystal: 1, label: 'mid' },
  { maxDistance: 99999, data: 22, salvage: 6, crystal: 3, label: 'far' },
];
