// Everything the eye sees: the starfield and nebulae, the planets and the
// station, the ship with its thrust flame and drift trail, the scan pulses,
// the HUD (fuel, salvage, crystal, data, mission clock, sites surveyed), the
// discovery log, the minimap, and the title / pause / end screens. One
// module owns the canvas so the world never worries about pixels.
import { MISSION, SCAN, SHIP, WORLD } from './config.js';
import { KIND_ANOMALY, KIND_DERELICT, KIND_PLANET, KIND_STATION } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_COMPLETE = 'complete';

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(rect.width * dpr));
    canvas.height = Math.max(1, Math.round(rect.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function viewSize() {
    const rect = canvas.getBoundingClientRect();
    return { width: Math.max(320, rect.width), height: Math.max(240, rect.height) };
  }

  function cameraFor(state) {
    const view = viewSize();
    const ship = state.ship;
    return {
      x: clamp(ship.x - view.width / 2, 0, Math.max(0, WORLD.width - view.width)),
      y: clamp(ship.y - view.height / 2, 0, Math.max(0, WORLD.height - view.height)),
      width: view.width,
      height: view.height,
    };
  }

  function drawBackground(state, camera, time) {
    ctx.fillStyle = '#04060f';
    ctx.fillRect(0, 0, camera.width, camera.height);
    for (const nebula of state.nebulae) {
      const x = nebula.x - camera.x;
      const y = nebula.y - camera.y;
      if (x < -nebula.radius || x > camera.width + nebula.radius || y < -nebula.radius || y > camera.height + nebula.radius) continue;
      const gradient = ctx.createRadialGradient(x, y, 0, x, y, nebula.radius);
      gradient.addColorStop(0, `${nebula.color}55`);
      gradient.addColorStop(1, `${nebula.color}00`);
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(x, y, nebula.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const star of state.stars) {
      const x = star.x - camera.x;
      const y = star.y - camera.y;
      if (x < 0 || x > camera.width || y < 0 || y > camera.height) continue;
      const alpha = 0.45 + 0.4 * Math.sin(time * 1.4 + star.twinkle);
      ctx.fillStyle = star.warm ? `rgba(255, 220, 170, ${alpha})` : `rgba(220, 235, 255, ${alpha})`;
      ctx.fillRect(x, y, star.size, star.size);
    }
  }

  function drawStation(state, camera, time) {
    const station = state.station;
    const x = station.x - camera.x;
    const y = station.y - camera.y;
    if (x < -220 || x > camera.width + 220 || y < -220 || y > camera.height + 220) return;
    ctx.strokeStyle = 'rgba(120, 200, 255, 0.5)';
    ctx.setLineDash([6, 8]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y, station.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(time * 0.12);
    ctx.strokeStyle = '#9fd4ff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, 44, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#0e2a44';
    ctx.fill();
    ctx.strokeStyle = '#cfe9ff';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i += 1) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(44, 0);
      ctx.lineTo(74, 0);
      ctx.stroke();
      ctx.fillStyle = '#2a6ea8';
      ctx.fillRect(74, -9, 26, 18);
    }
    ctx.restore();
    ctx.fillStyle = '#cfe9ff';
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HAVEN RING — refuel here', x, y + station.radius + 22);
  }

  function drawSite(site, camera, time, surveyingSite) {
    const x = site.x - camera.x;
    const y = site.y - camera.y;
    if (x < -200 || x > camera.width + 200 || y < -200 || y > camera.height + 200) return;
    if (site.kind === KIND_PLANET && site.ring) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-0.4);
      ctx.strokeStyle = 'rgba(220, 210, 190, 0.55)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(0, 0, site.radius + 26, (site.radius + 26) * 0.28, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    const gradient = ctx.createRadialGradient(x - site.radius * 0.35, y - site.radius * 0.35, site.radius * 0.1, x, y, site.radius);
    gradient.addColorStop(0, '#ffffff');
    gradient.addColorStop(0.25, site.color);
    gradient.addColorStop(1, '#0a0a14');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(x, y, site.radius, 0, Math.PI * 2);
    ctx.fill();
    if (site.kind === KIND_ANOMALY) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(time * 0.6);
      ctx.strokeStyle = 'rgba(95, 214, 255, 0.9)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i += 1) {
        ctx.rotate((Math.PI * 2) / 3);
        ctx.beginPath();
        ctx.ellipse(0, 0, site.radius + 18, (site.radius + 18) * 0.3, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
    if (site.kind === KIND_DERELICT) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(0.5);
      ctx.fillStyle = '#c8d2dc';
      ctx.fillRect(-26, -7, 52, 14);
      ctx.fillStyle = '#5a6a78';
      ctx.fillRect(8, -14, 22, 10);
      ctx.fillStyle = '#ffb347';
      ctx.fillRect(-26, -7, 4, 14);
      ctx.restore();
    }
    if (site.surveyed) {
      ctx.strokeStyle = '#7dff9e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, site.radius + 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#7dff9e';
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✓', x, y - site.radius - 16);
    }
    const label = site.revealed || site.surveyed ? site.name : '???';
    ctx.fillStyle = site.surveyed ? '#7dff9e' : '#e8f0ff';
    ctx.font = '600 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, x, y + site.radius + 20);
    if (surveyingSite === site) {
      const barWidth = 84;
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(x - barWidth / 2, y + site.radius + 28, barWidth, 8);
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(x - barWidth / 2, y + site.radius + 28, barWidth * site.surveyProgress, 8);
      ctx.fillStyle = '#ffd166';
      ctx.font = '600 12px system-ui, sans-serif';
      ctx.fillText('SURVEYING…', x, y + site.radius + 52);
    }
  }

  function drawShip(state, camera, thrusting, time) {
    const ship = state.ship;
    const x = ship.x - camera.x;
    const y = ship.y - camera.y;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ship.angle);
    if (thrusting) {
      const flame = 16 + Math.sin(time * 42) * 5;
      const gradient = ctx.createLinearGradient(-14, 0, -14 - flame, 0);
      gradient.addColorStop(0, 'rgba(255, 200, 90, 0.95)');
      gradient.addColorStop(1, 'rgba(255, 90, 40, 0)');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.moveTo(-13, -6);
      ctx.lineTo(-14 - flame, 0);
      ctx.lineTo(-13, 6);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#e8f2ff';
    ctx.strokeStyle = '#7fb6e8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(-12, -11);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-12, 11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#37c8ff';
    ctx.beginPath();
    ctx.arc(4, 0, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    if (state.waypoint) {
      const wx = state.waypoint.x - camera.x;
      const wy = state.waypoint.y - camera.y;
      ctx.strokeStyle = 'rgba(255, 209, 102, 0.8)';
      ctx.setLineDash([4, 6]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(wx, wy);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(wx, wy, 9 + Math.sin(time * 4) * 2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(wx - 14, wy);
      ctx.lineTo(wx + 14, wy);
      ctx.moveTo(wx, wy - 14);
      ctx.lineTo(wx, wy + 14);
      ctx.stroke();
    }
    for (const pulse of state.pulses) {
      const px = pulse.x - camera.x;
      const py = pulse.y - camera.y;
      const alpha = Math.max(0, 0.75 * (1 - pulse.age / SCAN.pulseLife));
      ctx.strokeStyle = `rgba(95, 214, 255, ${alpha})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(px, py, pulse.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = `rgba(95, 214, 255, ${alpha * 0.4})`;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(px, py, pulse.radius * 0.92, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function drawHud(state, screen, time) {
    const view = viewSize();
    const ship = state.ship;
    ctx.fillStyle = 'rgba(3, 8, 18, 0.72)';
    ctx.fillRect(0, 0, view.width, 52);
    ctx.fillStyle = '#e8f0ff';
    ctx.font = '700 17px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('STELLAR CARTOGRAPHER', 16, 22);
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillStyle = '#9fb6d8';
    ctx.fillText('chart the sector · survey all 8 sites before the clock runs out', 16, 40);

    const fuelWidth = 150;
    const fuelX = view.width - 640;
    ctx.fillStyle = '#22334d';
    ctx.fillRect(fuelX, 14, fuelWidth, 12);
    ctx.fillStyle = ship.fuel > 25 ? '#37c8ff' : '#ff5d5d';
    ctx.fillRect(fuelX, 14, fuelWidth * (ship.fuel / SHIP.fuelMax), 12);
    ctx.fillStyle = '#e8f0ff';
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.fillText(`FUEL ${Math.round(ship.fuel)}`, fuelX, 40);
    if (ship.fuel <= 25 && Math.sin(time * 6) > 0) {
      ctx.fillStyle = '#ff5d5d';
      ctx.fillText('LOW FUEL — return to Haven Ring', fuelX + 170, 24);
    }

    const stats = [
      { label: 'SALVAGE', value: state.salvage, color: '#ffb347' },
      { label: 'CRYSTAL', value: state.crystal, color: '#c58cff' },
      { label: 'DATA', value: state.data, color: '#7dff9e' },
    ];
    let statX = fuelX + 200;
    for (const stat of stats) {
      ctx.fillStyle = stat.color;
      ctx.font = '700 15px system-ui, sans-serif';
      ctx.fillText(`${stat.label} ${stat.value}`, statX, 24);
      statX += 130;
    }
    const remaining = Math.max(0, MISSION.timeLimitSeconds - state.missionTime);
    const minutes = String(Math.floor(remaining / 60)).padStart(2, '0');
    const seconds = String(Math.floor(remaining % 60)).padStart(2, '0');
    ctx.fillStyle = remaining < 120 ? '#ff5d5d' : '#e8f0ff';
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`T-${minutes}:${seconds}`, view.width - 16, 24);
    ctx.fillStyle = '#9fb6d8';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText(`SITES ${state.surveyedCount}/${MISSION.targetSites}`, view.width - 16, 42);
    ctx.textAlign = 'left';
  }

  function drawLog(log, time) {
    const view = viewSize();
    const width = 330;
    const x = view.width - width - 14;
    const y = 64;
    const rowHeight = 48;
    const height = 30 + log.entries.length * rowHeight + 8;
    ctx.fillStyle = 'rgba(3, 8, 18, 0.66)';
    ctx.fillRect(x, y, width, Math.max(64, height));
    ctx.strokeStyle = 'rgba(120, 180, 255, 0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, width, Math.max(64, height));
    ctx.fillStyle = '#9fd4ff';
    ctx.font = '700 12px system-ui, sans-serif';
    ctx.fillText('MISSION LOG', x + 12, y + 20);
    ctx.font = '12px system-ui, sans-serif';
    log.entries.forEach((entry, i) => {
      const lineY = y + 42 + i * rowHeight;
      ctx.fillStyle = '#7fa8d8';
      ctx.fillText(entry.time, x + 12, lineY);
      ctx.fillStyle = '#dbe8ff';
      wrapText(entry.text, x + 66, lineY, width - 78, 15);
    });
    void time;
  }

  function wrapText(text, x, y, maxWidth, lineHeight) {
    const words = text.split(' ');
    let line = '';
    let lineY = y;
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && line) {
        ctx.fillText(line, x, lineY);
        line = word;
        lineY += lineHeight;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, x, lineY);
  }

  function drawMinimap(state) {
    const view = viewSize();
    const width = 190;
    const height = 138;
    const x = 14;
    const y = view.height - height - 14;
    const scaleX = width / WORLD.width;
    const scaleY = height / WORLD.height;
    ctx.fillStyle = 'rgba(3, 8, 18, 0.66)';
    ctx.fillRect(x, y, width, height);
    ctx.strokeStyle = 'rgba(120, 180, 255, 0.35)';
    ctx.strokeRect(x + 0.5, y + 0.5, width, height);
    ctx.fillStyle = '#9fd4ff';
    ctx.font = '700 11px system-ui, sans-serif';
    ctx.fillText('SECTOR CHART', x + 8, y + 15);
    ctx.fillStyle = '#9fd4ff';
    ctx.beginPath();
    ctx.arc(x + (state.station.x * scaleX), y + 18 + (state.station.y * scaleY), 3, 0, Math.PI * 2);
    ctx.fill();
    for (const site of state.sites) {
      const sx = x + site.x * scaleX;
      const sy = y + 18 + site.y * scaleY;
      ctx.fillStyle = site.surveyed ? '#7dff9e' : site.revealed ? site.color : '#5a6a80';
      ctx.beginPath();
      ctx.arc(sx, sy, site.surveyed ? 4 : 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x + state.ship.x * scaleX, y + 18 + state.ship.y * scaleY, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.strokeRect(x + (cameraFor(state).x * scaleX), y + 18 + (cameraFor(state).y * scaleY), cameraFor(state).width * scaleX, cameraFor(state).height * scaleY);
  }

  function drawHint(state) {
    const view = viewSize();
    const ship = state.ship;
    const nearStation = Math.hypot(ship.x - state.station.x, ship.y - state.station.y) < state.station.radius + 40;
    let hint = 'WASD / arrows to fly · SPACE to scan · hold SPACE near a site to survey · click to set a waypoint';
    if (nearStation && ship.fuel < SHIP.fuelMax) hint = 'Docked at Haven Ring — refuelling…';
    else if (state.surveying) hint = 'Surveying — hold SPACE…';
    ctx.fillStyle = 'rgba(3, 8, 18, 0.66)';
    const textWidth = ctx.measureText(hint).width;
    ctx.fillRect((view.width - textWidth) / 2 - 14, view.height - 34, textWidth + 28, 24);
    ctx.fillStyle = '#cfe0ff';
    ctx.font = '13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(hint, view.width / 2, view.height - 17);
    ctx.textAlign = 'left';
  }

  function overlay(title, lines, accent) {
    const view = viewSize();
    ctx.fillStyle = 'rgba(2, 4, 12, 0.72)';
    ctx.fillRect(0, 0, view.width, view.height);
    ctx.fillStyle = accent;
    ctx.font = '800 44px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, view.width / 2, view.height / 2 - 84);
    ctx.fillStyle = '#dbe8ff';
    ctx.font = '16px system-ui, sans-serif';
    lines.forEach((line, i) => {
      ctx.fillText(line, view.width / 2, view.height / 2 - 40 + i * 26);
    });
    ctx.textAlign = 'left';
  }

  function draw(state, screen, log, best, time, thrusting) {
    resize();
    const camera = cameraFor(state);
    drawBackground(state, camera, time);
    drawStation(state, camera, time);
    for (const site of state.sites) drawSite(site, camera, time, state.surveying);
    drawShip(state, camera, thrusting && screen === SCREEN_PLAY, time);
    drawHud(state, screen, time);
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) {
      drawLog(log, time);
      drawMinimap(state);
      drawHint(state);
    }
    if (screen === SCREEN_TITLE) {
      overlay('STELLAR CARTOGRAPHER', [
        'You are the cartographer of the Kestrel Reach. Chart all 8 sites before the clock runs out.',
        'Fly with WASD or arrows. SPACE scans and surveys. Click the chart to set a waypoint.',
        'Fuel burns when you thrust — refuel at Haven Ring. Far sites pay the richest rewards.',
        '',
        'Press ENTER or click to launch.',
        best > 0 ? `Best survey yet: ${best} data` : 'No sector charted yet — make this the first.',
      ], '#9fd4ff');
    } else if (screen === SCREEN_PAUSED) {
      overlay('PAUSED', ['The chart waits for you.', 'Press P or ENTER to keep flying.'], '#ffd166');
    } else if (screen === SCREEN_OVER) {
      const reason = state.timeUp ? 'The mission clock ran out.' : 'Out of fuel, adrift in the dark.';
      overlay('MISSION FAILED', [
        reason,
        `Sites surveyed: ${state.surveyedCount} of ${MISSION.targetSites} · Data gathered: ${state.data}`,
        'Press ENTER to fly again.',
      ], '#ff5d5d');
    } else if (screen === SCREEN_COMPLETE) {
      overlay('SECTOR CHARTED', [
        `All ${MISSION.targetSites} sites surveyed in ${formatMissionTime(state.missionTime)}.`,
        `Data ${state.data} · Salvage ${state.salvage} · Crystal ${state.crystal} · Fuel left ${Math.round(state.ship.fuel)}`,
        'The Kestrel Reach is on the map because of you. Press ENTER to chart it again.',
      ], '#7dff9e');
    }
  }

  function formatMissionTime(seconds) {
    const minutes = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${minutes}m ${String(secs).padStart(2, '0')}s`;
  }

  return { draw, resize };
}
