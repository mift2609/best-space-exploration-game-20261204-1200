// Waypoint steering: how the ship flies itself toward a clicked point on the
// chart. The pilot (human or autopilot) hands this module a target and gets
// back the thrust and turn a careful helm would use, so the ship drifts in on
// a curve instead of snapping to the marker.
import { SHIP } from './config.js';

function angleDifference(target, current) {
  let d = target - current;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/**
 * Steer `ship` toward `waypoint` ({x, y}). Returns { thrust, turn } in the
 * same -1..1 ranges the world step takes. Thrust eases off as the ship closes
 * in, so it arrives slow enough to survey instead of overshooting the site.
 */
export function steerToWaypoint(ship, waypoint) {
  const dx = waypoint.x - ship.x;
  const dy = waypoint.y - ship.y;
  const distance = Math.hypot(dx, dy);
  if (distance < 26) return { thrust: 0, turn: 0 };
  const wanted = Math.atan2(dy, dx);
  const diff = angleDifference(wanted, ship.angle);
  const turn = Math.max(-1, Math.min(1, diff * 2.2));
  const speed = Math.hypot(ship.vx, ship.vy);
  const closing = (ship.vx * dx + ship.vy * dy) / (distance || 1);
  const thrust = Math.abs(diff) < 0.9 && closing < 150 + distance * 0.25 ? 1 : 0.25;
  void speed;
  return { thrust, turn };
}

/** True when the ship is close enough to its waypoint to drop the marker. */
export function reachedWaypoint(ship, waypoint) {
  return Math.hypot(waypoint.x - ship.x, waypoint.y - ship.y) < 30;
}

export { SHIP };
