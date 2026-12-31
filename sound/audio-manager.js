(() => {
  const ROOT = '/sound/';
  const FILES = {
    cock: 'freesound_community-cocking-a-revolver-6279.mp3',
    gunshot: 'freesound_community-desert-eagle-gunshot-14622.mp3',
    impact: 'dev_guy-bullet-gunshot-impact-390253.mp3',
    whoosh: 'freesound_community-004173_whooshspace-shipwhizwizflybywooshswipe-51917.mp3',
    reload: 'dragon-studio-gun-reload-511309.mp3',
    holster: 'freesound_community-holster-pistol-7132.mp3',
    ricochet: 'kebabus16-bullet-ricochet-on-a-metal-surface-1-432479.mp3',
    campfire: 'dragon-studio-fire-crackling-sounds-427410.mp3',
    crickets: 'blender_abstract-crickets-395138.mp3',
    wind: 'tanweraman-desert-wind-2-350417.mp3',
    saloonDoor: 'freesound_community-saloon-door-squeak-102485.mp3',
    horse: 'dragon-studio-horse-neigh-515279.mp3',
    footsteps: 'freesound_community-concrete-footsteps-1-6265.mp3',
    ballKick: 'freesound_community-soccer-ball-kick-37625.mp3',
    ballBounce: 'freesound_community-soccer-ball-bouncing-and-rolling-on-ground-34261.mp3',
    ballBounceAlt: 'martinezfabricio612-bouncing-ball-sfx-215265.mp3',
    goalNet: 'forza1903-a-football-hits-the-net-goal-313216.mp3',
    crowdAmbience: 'freesound_community-large-crowd-ambience-35721.mp3',
    crowdCheer: 'storegraphic-crowd-cheers-314919.mp3',
    whistle: 'freesound_community-referee-whistle-blow-gymnasium-6320.mp3',
    mudSplash: 'floraphonic-slime-splat-4-219250.mp3',
    frogCroak: 'dragon-studio-frog-croaking-sound-effect-322956.mp3',
    frogCroakAlt: 'ejah_music-green-frog-single-croak-loud-426273.mp3',
    applause: 'pwlpl-applause-sound-effect-521104.mp3',
    fanfare: 'u_ss015dykrt-brass-fanfare-reverberated-146263.mp3',
    dramatic: 'dragon-studio-dramatic-thud-stinger-631487.mp3',
    gameOver: 'vadim_makes_sound-retro-arcade-game-over-622954.mp3',
    boing: 'universfield-cartoon-spring-boing-140378.mp3',
    landGrass: 'freesound_community-landing-on-grass-40650.mp3',
    running: 'freesound_community-running-sounds-6003.mp3',
  };
  // Many recordings are long (the whoosh file is over 5 minutes) or start with silence.
  // [start, length] in seconds of the part to play; files not listed are short enough as they are.
  const CLIPS = {
    cock: [0.75, 0.5],
    whoosh: [0, 0.8],
    ricochet: [1.05, 0.9],
    saloonDoor: [0, 1.6],
    footsteps: [0.3, 1.6],
    ballBounce: [1.75, 1.5],
    ballBounceAlt: [1.25, 1.2],
    goalNet: [0, 2],
    crowdCheer: [1.3, 3.5],
    whistle: [0, 1.3],
    frogCroak: [0, 0.45],
    frogCroakAlt: [1.45, 0.8],
    applause: [0, 4],
    fanfare: [0, 3.7],
    dramatic: [0, 2.4],
    running: [0, 1.8],
  };
  const FADE_SEC = 0.15;
  let muted = false;
  let masterVol = 1;
  let musicVol = 1;
  let sfxVol = 1;
  const active = new Set();
  const pending = new Set(); // timers of effects that have not started yet
  const loops = new Map();
  let audioContext = null;
  const SFX_MAX = 4; // max concurrent one-shot SFX (stop oldest)
  const PITCH_VAR = 0.05; // ±5% pitch randomisation on repeats
  const MUSIC_DUCK = 0.3; // bgMusic volume while an important SFX plays
  const IMPORTANT_SFX = new Set(['gunshot','impact','ballKick','goalNet','whistle','ricochet','cock']);

  function later(fn, delay) {
    const id = window.setTimeout(() => { pending.delete(id); fn(); }, delay);
    pending.add(id);
  }

  // Called when the game moves to another stage: nothing from the old stage may carry over.
  function stopEffects() {
    pending.forEach((id) => window.clearTimeout(id));
    pending.clear();
    active.forEach((audio) => { try { audio.pause(); } catch (_) {} });
    active.clear();
    loops.forEach((audio) => { try { audio.pause(); audio.currentTime = 0; } catch (_) {} });
    loops.clear();
  }

  function clampVol(v) { return Math.max(0, Math.min(1, v)); }

  function applyVolumes() {
    active.forEach((audio) => {
      const base = audio._base ?? audio.volume;
      audio.volume = clampVol(base * sfxVol * masterVol);
    });
    loops.forEach((audio) => {
      const base = audio._base ?? audio.volume;
      audio.volume = clampVol(base * sfxVol * masterVol);
    });
    applyMusic();
  }

  function applyMusic() {
    const bm = document.getElementById('bgMusic');
    if (!bm) return;
    const base = bm._base ?? bm.volume;
    bm.volume = clampVol(base * musicVol * masterVol);
  }

  function setMasterVolume(v) { masterVol = clampVol(v); applyVolumes(); }
  function setMusicVolume(v) { musicVol = clampVol(v); applyMusic(); }
  function setSfxVolume(v) { sfxVol = clampVol(v); applyVolumes(); }

  function makeAudio(key, volume, loop = false) {
    const file = FILES[key];
    if (!file) return null;
    const audio = new Audio(ROOT + file);
    audio.preload = 'auto';
    const vol = clampVol((volume ?? 0.65) * sfxVol * masterVol);
    audio.volume = vol;
    audio._base = vol;
    audio.loop = loop;
    return audio;
  }

  function play(key, options = {}) {
    if (muted) return null;
    const audio = makeAudio(key, options.volume ?? 0.65, false);
    if (!audio) return null;
    const [from, length] = CLIPS[key] || [0, 0];
    const base = audio.volume;
    const start = () => {
      if (muted) return;
      // Concurrency cap: stop the oldest one-shot if we're at the limit.
      while (active.size >= SFX_MAX) {
        const oldest = active.values().next().value;
        try { oldest.pause(); } catch (_) {}
        active.delete(oldest);
      }
      active.add(audio);
      // Pitch randomisation on repeats so rapid SFX don't "machine-gun".
      try { audio.playbackRate = 1 + (Math.random() - 0.5) * 2 * PITCH_VAR; } catch (_) {}
      const done = () => { audio.pause(); active.delete(audio); };
      audio.addEventListener('ended', () => active.delete(audio), { once: true });
      audio.addEventListener('error', () => active.delete(audio), { once: true });
      if (from) audio.currentTime = from;
      // Duck background music under important gameplay SFX so cues stay readable.
      if (IMPORTANT_SFX.has(key)) {
        const bm = document.getElementById('bgMusic');
        if (bm) {
          const saved = clampVol(bm._base ?? bm.volume);
          bm.volume = clampVol(saved * MUSIC_DUCK);
          const restoreMs = ((CLIPS[key] && CLIPS[key][1]) || 1) * 1000 + 250;
          window.setTimeout(() => { bm.volume = clampVol(saved * musicVol * masterVol); }, restoreMs);
        }
      }
      if (length) {
        // Fade out and stop at the end of the clip
        audio.addEventListener('playing', () => {
          const timer = window.setInterval(() => {
            const left = from + length - audio.currentTime;
            if (left < FADE_SEC) audio.volume = Math.max(0, base * (left / FADE_SEC));
            if (left <= 0) done();
            if (!active.has(audio)) window.clearInterval(timer);
          }, 30);
        }, { once: true });
      }
      audio.play().catch(() => active.delete(audio));
    };
    if (options.delay > 0) later(start, options.delay);
    else start();
    return audio;
  }

  function loop(key, volume = 0.18) {
    if (loops.has(key)) {
      const existing = loops.get(key);
      existing.volume = Math.max(0, Math.min(1, volume));
      if (!muted && existing.paused) existing.play().catch(() => {});
      return existing;
    }
    const audio = makeAudio(key, volume, true);
    if (!audio) return null;
    loops.set(key, audio);
    if (!muted) audio.play().catch(() => {});
    return audio;
  }

  function stopLoop(key) {
    const audio = loops.get(key);
    if (!audio) return;
    audio.pause();
    audio.currentTime = 0;
    loops.delete(key);
  }

  function setMuted(value) {
    muted = Boolean(value);
    for (const audio of active) {
      if (muted) audio.pause();
      else if (!audio.ended) audio.play().catch(() => {});
    }
    for (const audio of loops.values()) {
      if (muted) audio.pause();
      else audio.play().catch(() => {});
    }
    applyVolumes();
  }

  function tone(frequencies, duration = 0.18, type = 'sine', volume = 0.045) {
    if (muted) return;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      if (!audioContext) audioContext = new AudioContextClass();
      if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
      const list = Array.isArray(frequencies) ? frequencies : [frequencies];
      list.forEach((frequency, index) => {
        const osc = audioContext.createOscillator();
        const gain = audioContext.createGain();
        const startAt = audioContext.currentTime + index * 0.075;
        osc.type = type;
        osc.frequency.setValueAtTime(frequency, startAt);
        gain.gain.setValueAtTime(volume, startAt);
        gain.gain.exponentialRampToValueAtTime(0.001, startAt + duration);
        osc.connect(gain);
        gain.connect(audioContext.destination);
        osc.start(startAt);
        osc.stop(startAt + duration + 0.02);
      });
    } catch (_) {}
  }

  // ---------- generated sounds (for cues that have no recorded file) ----------
  // Returns a running AudioContext, or null if the player has not interacted with the page yet.
  function context() {
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return null;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    if (!audioContext) audioContext = new AudioContextClass();
    if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
    return audioContext;
  }

  function fade(ctx, start, duration, volume) {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    gain.connect(ctx.destination);
    return gain;
  }

  // One pitched note; `to` slides the pitch.
  function note(ctx, freq, at, duration, { type = 'sine', volume = 0.08, to } = {}) {
    const start = ctx.currentTime + at;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (to) osc.frequency.exponentialRampToValueAtTime(to, start + duration);
    osc.connect(fade(ctx, start, duration, volume));
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  // A burst of filtered noise (thuds, slaps, swooshes).
  function noise(ctx, at, duration, { volume = 0.1, freq = 1000, type = 'lowpass' } = {}) {
    const start = ctx.currentTime + at;
    const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * duration), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    source.connect(filter);
    filter.connect(fade(ctx, start, duration, volume));
    source.start(start);
  }

  const SYNTH = {
    // whole game
    click: (c) => note(c, 660, 0, 0.06, { type: 'triangle', volume: 0.06, to: 440 }),
    hover: (c) => note(c, 880, 0, 0.035, { volume: 0.018 }),
    gameStart: (c) => [392, 523, 659, 784].forEach((f, i) => note(c, f, i * 0.09, 0.22, { type: 'square', volume: 0.04 })),
    levelComplete: (c) => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => note(c, f, i * 0.12, 0.3, { type: 'triangle', volume: 0.09 })),
    transition: (c) => {
      noise(c, 0, 0.45, { volume: 0.05, freq: 1800, type: 'bandpass' });
      note(c, 220, 0, 0.45, { volume: 0.05, to: 660 });
    },
    countdown: (c) => note(c, 988, 0, 0.14, { type: 'square', volume: 0.05 }),
    tick: (c) => note(c, 1800, 0, 0.025, { type: 'square', volume: 0.03 }),
    heartbeat: (c) => {
      note(c, 70, 0, 0.14, { volume: 0.22, to: 45 });
      note(c, 62, 0.2, 0.14, { volume: 0.16, to: 40 });
    },
    impact: (c) => {
      note(c, 110, 0, 0.8, { type: 'sawtooth', volume: 0.12, to: 35 });
      noise(c, 0, 0.5, { volume: 0.16, freq: 300 });
    },
    success: (c) => {
      note(c, 523.25, 0, 0.14, { type: 'triangle', volume: 0.12 });
      note(c, 659.25, 0.09, 0.14, { type: 'triangle', volume: 0.12 });
      note(c, 783.99, 0.18, 0.32, { type: 'triangle', volume: 0.14 });
    },
    // Falling-pitch fail stinger (rising = good, falling = bad).
    fail: (c) => [261.63, 220, 185, 155.56, 130.81].forEach((f, i) =>
      note(c, f, i * 0.09, 0.22, { type: 'sawtooth', volume: 0.09, to: f * 0.7 })),
    // Soft, non-countable tension drone for the hidden-timer running state.
    tension: (c) => note(c, 145, 0, 2.2, { type: 'sine', volume: 0.018 }),
    // western
    horseHooves: (c) => [0, 0.11, 0.22, 0.45, 0.56, 0.67, 0.9, 1.01, 1.12].forEach((t) => {
      noise(c, t, 0.07, { volume: 0.2, freq: 700 });
      note(c, 140, t, 0.06, { volume: 0.08, to: 80 });
    }),
    // quiet room murmur and a glass clink; no melody, so it does not fight the soundtrack
    saloonAmbience: (c) => {
      noise(c, 0, 2.4, { volume: 0.012, freq: 450 });
      note(c, 2100, 0.6 + Math.random(), 0.12, { volume: 0.012 });
    },
    // football
    keeperDive: (c) => {
      noise(c, 0, 0.3, { volume: 0.09, freq: 900, type: 'bandpass' });
      noise(c, 0.3, 0.16, { volume: 0.2, freq: 350 });
    },
    save: (c) => {
      noise(c, 0, 0.09, { volume: 0.25, freq: 1500 });
      note(c, 180, 0, 0.16, { volume: 0.16, to: 90 });
    },
    crossbar: (c) => [520, 1240, 2210].forEach((f, i) => note(c, f, 0, 0.7 - i * 0.18, { volume: 0.09 - i * 0.025 })),
    laugh: (c) => [0, 1, 2, 3, 4].forEach((i) => note(c, 420 - i * 28, i * 0.13, 0.1, { type: 'sawtooth', volume: 0.035, to: 300 - i * 20 })),
  };

  function synth(name, options = {}) {
    const start = () => {
      if (muted || !SYNTH[name]) return;
      try {
        const ctx = context();
        if (ctx) SYNTH[name](ctx);
      } catch (err) {
        console.warn('Sound failed:', name, err);
      }
    };
    if (options.delay > 0) later(start, options.delay);
    else start();
  }

  const synthLoops = new Map();
  const LOOP_GAP_MS = {
    saloonAmbience: () => 2400,
    // Deliberately irregular, so it cannot be used to count seconds in the blind timer
    heartbeat: () => 650 + Math.random() * 600,
    // Very slow, soft tension drone; cannot be used to count seconds.
    tension: () => 2300 + Math.random() * 700,
  };

  function synthLoop(name, isAudible = () => true) {
    if (synthLoops.has(name)) return;
    const run = () => {
      if (isAudible()) window.GameAudio.synth(name);
      synthLoops.set(name, window.setTimeout(run, LOOP_GAP_MS[name]()));
    };
    run();
  }

  function stopSynthLoop(name) {
    window.clearTimeout(synthLoops.get(name));
    synthLoops.delete(name);
  }

  // Click and hover sounds for every button, including ones created later (ad overlay).
  // confirmStartBtn / stopTimerBtn now also get a click so the critical inputs acknowledge.
  const OWN_CUE = [];
  document.addEventListener('click', (e) => {
    const button = e.target.closest && e.target.closest('button');
    if (button && !OWN_CUE.includes(button.id)) window.GameAudio.synth('click');
  }, true);
  document.addEventListener('pointerover', (e) => {
    if (e.pointerType !== 'mouse') return;
    const button = e.target.closest && e.target.closest('button');
    if (button && !button.disabled && !button.contains(e.relatedTarget)) window.GameAudio.synth('hover');
  });

  window.GameAudio = { play, loop, stopLoop, setMuted, setMasterVolume, setMusicVolume, setSfxVolume, tone, synth, synthLoop, stopSynthLoop, stopEffects, playing: () => active.size, isMuted: () => muted };
})();
