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
  };
  let muted = false;
  const active = new Set();
  const loops = new Map();
  let audioContext = null;

  function makeAudio(key, volume, loop = false) {
    const file = FILES[key];
    if (!file) return null;
    const audio = new Audio(ROOT + file);
    audio.preload = 'auto';
    audio.volume = Math.max(0, Math.min(1, volume));
    audio.loop = loop;
    return audio;
  }

  function play(key, options = {}) {
    if (muted) return null;
    const audio = makeAudio(key, options.volume ?? 0.65, false);
    if (!audio) return null;
    if (options.playbackRate) audio.playbackRate = options.playbackRate;
    const start = () => {
      if (muted) return;
      active.add(audio);
      audio.addEventListener('ended', () => active.delete(audio), { once: true });
      audio.addEventListener('error', () => active.delete(audio), { once: true });
      audio.play().catch(() => active.delete(audio));
    };
    if (options.delay > 0) window.setTimeout(start, options.delay);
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

  window.GameAudio = { play, loop, stopLoop, setMuted, tone, isMuted: () => muted };
})();
