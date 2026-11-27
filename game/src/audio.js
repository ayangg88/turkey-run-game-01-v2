// WebAudio synth: every sound is built from oscillators and noise in code,
// no audio files, nothing loaded over the network.
export function createAudio() {
  let ctx = null;
  let muted = false;
  let musicTimer = null;
  let musicStep = 0;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      ctx = new AudioContext();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
    gain.gain.setValueAtTime(vol || 0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function noise(dur, vol, filterFreq) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const now = ac.currentTime;
    const length = Math.max(1, Math.floor(ac.sampleRate * dur));
    const buffer = ac.createBuffer(1, length, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq || 1200;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(vol || 0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(filter).connect(gain).connect(ac.destination);
    src.start(now);
  }

  // A tiny plucked bassline that runs while the turkey runs; the tempo
  // quickens when the heat meter is high, so the music warns the player.
  const BASSLINE = [110, 0, 130.8, 0, 98, 0, 146.8, 0, 110, 0, 164.8, 0, 98, 0, 130.8, 0];
  function startMusic() {
    if (musicTimer || muted) return;
    ensure();
    musicTimer = window.setInterval(() => {
      if (muted) return;
      const note = BASSLINE[musicStep % BASSLINE.length];
      musicStep += 1;
      if (note) tone(note, 0.16, 'triangle', 0.05);
    }, 190);
  }

  function stopMusic() {
    if (musicTimer) {
      window.clearInterval(musicTimer);
      musicTimer = null;
    }
  }

  return {
    unlock() {
      const ac = ensure();
      if (ac && ac.state === 'suspended') ac.resume();
    },
    toggleMute() {
      muted = !muted;
      if (muted) stopMusic();
      return muted;
    },
    get muted() {
      return muted;
    },
    startMusic,
    stopMusic,
    step() {
      noise(0.05, 0.05, 900);
    },
    jump() {
      tone(320, 0.18, 'sine', 0.1, 720);
      noise(0.12, 0.05, 2400);
    },
    doubleJump() {
      tone(480, 0.16, 'sine', 0.1, 980);
    },
    slide() {
      noise(0.2, 0.07, 700);
    },
    dash() {
      noise(0.22, 0.12, 3200);
      tone(180, 0.2, 'sawtooth', 0.05, 420);
    },
    gobble() {
      tone(420, 0.09, 'square', 0.07, 300);
      window.setTimeout(() => tone(380, 0.09, 'square', 0.07, 260), 90);
      window.setTimeout(() => tone(520, 0.12, 'square', 0.08, 340), 180);
    },
    pickup() {
      tone(660, 0.1, 'sine', 0.1, 990);
    },
    feather() {
      tone(520, 0.3, 'sine', 0.09, 1040);
    },
    knifeSwish() {
      noise(0.16, 0.09, 4200);
    },
    ovenRoar() {
      noise(0.5, 0.14, 500);
      tone(90, 0.5, 'sawtooth', 0.06, 60);
    },
    steam() {
      noise(0.35, 0.1, 2600);
    },
    hit() {
      tone(220, 0.25, 'sawtooth', 0.14, 70);
      noise(0.2, 0.12, 800);
    },
    heatSting() {
      tone(196, 0.22, 'sawtooth', 0.1, 392);
      tone(233, 0.22, 'sawtooth', 0.1, 466);
      tone(311, 0.4, 'sawtooth', 0.1, 622);
    },
    forkDing() {
      tone(880, 0.15, 'sine', 0.08);
      tone(1320, 0.2, 'sine', 0.06);
    },
    victory() {
      const notes = [523, 659, 784, 1047, 784, 1047];
      notes.forEach((n, i) => window.setTimeout(() => tone(n, 0.22, 'triangle', 0.12), i * 130));
    },
    sadTrombone() {
      const notes = [233, 220, 207, 196];
      notes.forEach((n, i) => window.setTimeout(() => tone(n, 0.4, 'sawtooth', 0.08, n * 0.94), i * 320));
    },
  };
}
