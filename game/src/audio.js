// All sound is synthesised live with WebAudio: no audio files, no network.
// A soft ambient pad hums underneath, the thruster rumbles while you burn,
// a scan pings, a survey chimes, and a discovery lands with a little arpeggio.
export function createAudio() {
  let context = null;
  let master = null;
  let padNodes = null;
  let thrustNodes = null;
  let muted = false;

  function ensure() {
    if (context) return true;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = muted ? 0 : 0.5;
      master.connect(context.destination);
      startPad();
      return true;
    } catch {
      return false;
    }
  }

  function startPad() {
    const gain = context.createGain();
    gain.gain.value = 0.05;
    gain.connect(master);
    const oscillators = [55, 82.4, 110.3].map((freq, i) => {
      const osc = context.createOscillator();
      osc.type = i === 2 ? 'triangle' : 'sine';
      osc.frequency.value = freq;
      osc.detune.value = i === 1 ? 4 : -3;
      osc.connect(gain);
      osc.start();
      return osc;
    });
    const lfo = context.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoGain = context.createGain();
    lfoGain.gain.value = 0.02;
    lfo.connect(lfoGain);
    lfoGain.connect(gain.gain);
    lfo.start();
    padNodes = { gain, oscillators, lfo };
  }

  function tone(freq, seconds, type, volume, when = 0) {
    if (!context || !master) return;
    const start = context.currentTime + when;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    osc.connect(gain);
    gain.connect(master);
    osc.start(start);
    osc.stop(start + seconds + 0.05);
  }

  return {
    unlock() {
      ensure();
      if (context && context.state === 'suspended') context.resume();
    },
    setMuted(value) {
      muted = value;
      if (master) master.gain.value = muted ? 0 : 0.5;
    },
    isMuted() {
      return muted;
    },
    scan() {
      tone(1180, 0.5, 'sine', 0.16);
      tone(1760, 0.4, 'sine', 0.08, 0.08);
    },
    surveyTick() {
      tone(660, 0.12, 'triangle', 0.07);
    },
    discovered() {
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => tone(freq, 0.55, 'triangle', 0.14, i * 0.09));
    },
    refuel() {
      tone(392, 0.3, 'sine', 0.1);
      tone(523.25, 0.4, 'sine', 0.1, 0.12);
    },
    alarm() {
      tone(220, 0.35, 'sawtooth', 0.12);
      tone(185, 0.35, 'sawtooth', 0.12, 0.18);
    },
    complete() {
      [392, 523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((freq, i) => tone(freq, 0.7, 'triangle', 0.13, i * 0.11));
    },
    setThrust(on) {
      if (!ensure()) return;
      if (on && !thrustNodes) {
        const osc = context.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.value = 62;
        const filter = context.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 220;
        const gain = context.createGain();
        gain.gain.value = 0;
        gain.gain.linearRampToValueAtTime(0.09, context.currentTime + 0.15);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(master);
        osc.start();
        thrustNodes = { osc, gain };
      } else if (!on && thrustNodes) {
        const nodes = thrustNodes;
        thrustNodes = null;
        nodes.gain.gain.linearRampToValueAtTime(0, context.currentTime + 0.2);
        nodes.osc.stop(context.currentTime + 0.25);
      }
    },
  };
}
