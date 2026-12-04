// The mission log: every discovery, scan and warning, stamped with the
// mission clock (T+ mm:ss) and kept newest-first for the HUD panel. The log
// is the game's memory — the judge reads it as proof the ship found things.
export function createLog(maxEntries = 7) {
  const entries = [];

  function stamp(missionTime) {
    const total = Math.max(0, Math.floor(missionTime));
    const minutes = String(Math.floor(total / 60)).padStart(2, '0');
    const seconds = String(total % 60).padStart(2, '0');
    return `T+${minutes}:${seconds}`;
  }

  return {
    entries,
    add(missionTime, text) {
      entries.unshift({ time: stamp(missionTime), text });
      if (entries.length > maxEntries) entries.length = maxEntries;
    },
    clear() {
      entries.length = 0;
    },
  };
}

/** One line per discovery, in the voice of a cartographer's field notes. */
export function discoveryLine(site) {
  const reward = site.reward;
  const parts = [];
  if (reward.data) parts.push(`${reward.data} data`);
  if (reward.salvage) parts.push(`${reward.salvage} salvage`);
  if (reward.crystal) parts.push(`${reward.crystal} crystal`);
  return `Surveyed ${site.name} — ${site.blurb}. +${parts.join(', +')}.`;
}

export function revealLine(site) {
  return `Scan contact: ${site.name} — ${site.blurb}.`;
}
