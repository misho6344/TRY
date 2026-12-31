(() => {
  const missions = window.LEVEL_2_MISSIONS;
  let missionIdx = 0;
  let currentTargetSec = missions[0].initialTargetSec;
  let timerStartPerf = null;
  let lastMissionWon = false;
  let heroGoals = 0;
  let oppGoals = 0;
  let tensionTimers = [];
  let frogCroakVariant = 0;

  // DOM
  const soccerStageCard = document.getElementById('soccerStageCard');
  const bgMusic = document.getElementById('bgMusic');
  const musicToggleBtn = document.getElementById('musicToggleBtn');
  const sceneBgImg = document.getElementById('sceneBgImg');
  const bgBackdropImg = document.getElementById('bgBackdropImg');

  let musicEnabled = true;
  let currentMusicTrack = '/sound/soundtrack.mp3';
  const BASE_MUSIC_VOL = 0.13;
  if (bgMusic) bgMusic.volume = BASE_MUSIC_VOL;

  function switchMusicTrack(trackUrl) {
    if (!bgMusic || currentMusicTrack === trackUrl) return;
    currentMusicTrack = trackUrl;
    bgMusic.src = trackUrl;
    if (musicEnabled) {
      bgMusic.play().catch(() => {});
    }
  }

  function syncMusicState() {
    if (window.GameAudio) window.GameAudio.setMuted(!musicEnabled);
    if (!bgMusic) return;
    if (!musicEnabled) {
      bgMusic.pause();
    } else if (bgMusic.paused) {
      bgMusic.play().catch(() => {});
    }
  }

  syncMusicState();
  document.addEventListener('pointerdown', syncMusicState);
  document.addEventListener('keydown', syncMusicState);

  if (musicToggleBtn) {
    musicToggleBtn.addEventListener('click', () => {
      musicEnabled = !musicEnabled;
      musicToggleBtn.textContent = musicEnabled ? '🔊 Sound: ON' : '🔇 Sound: OFF';
      syncMusicState();
    });
  }
  const sceneVideo = document.getElementById('sceneVideo');
  const fxMission1 = document.getElementById('fxMission1');
  const fxMission2 = document.getElementById('fxMission2');
  const fxMission3 = document.getElementById('fxMission3');
  const fxScene4 = document.getElementById('fxScene4');
  const victoryBubble = document.getElementById('victoryBubble');
  const vsSpeakerName = document.getElementById('vsSpeakerName');
  const vsDialogueText = document.getElementById('vsDialogueText');

  const goalReticleLeft = document.getElementById('goalReticleLeft');
  const goalReticleRight = document.getElementById('goalReticleRight');
  const scoreHero = document.getElementById('scoreHero');
  const scoreOpp = document.getElementById('scoreOpp');
  const flyingBall = document.getElementById('flyingBall');
  const impactFx = document.getElementById('impactFx');
  const hatFx = document.getElementById('hatFx');
  const speakerSpotlight = document.getElementById('speakerSpotlight');
  const soccerBubble = document.getElementById('soccerBubble');
  const sbSpeaker = document.getElementById('sbSpeaker');
  const sbText = document.getElementById('sbText');
  const artStatusText = document.getElementById('artStatusText');
  const soccerCanvas = document.getElementById('soccerCanvas');
  const tensionOverlay = document.getElementById('tensionOverlay');
  const tauntBanner = document.getElementById('tauntBanner');
  const tensionStatus = document.getElementById('tensionStatus');
  const chronoOrbit = document.getElementById('chronoOrbit');

  const missionBadge = document.getElementById('missionBadge');
  const toleranceBadge = document.getElementById('toleranceBadge');
  const missionTitleBanner = document.getElementById('missionTitleBanner');
  const missionDescBanner = document.getElementById('missionDescBanner');
  const ruleChipMemory = document.getElementById('ruleChipMemory');

  const statePrompt = document.getElementById('statePrompt');
  const stateRunning = document.getElementById('stateRunning');
  const stateResult = document.getElementById('stateResult');
  const stateCutscene = document.getElementById('stateCutscene');
  const stateComplete = document.getElementById('stateComplete');
  const stateMatchLost = document.getElementById('stateMatchLost');
  const cutsceneTag = document.getElementById('cutsceneTag');
  const cutsceneTitle = document.getElementById('cutsceneTitle');
  const continueFromCutsceneBtn = document.getElementById('continueFromCutsceneBtn');
  const restartMatchBtn = document.getElementById('restartMatchBtn');

  const targetDisplay = document.getElementById('targetDisplay');
  const runningTargetHint = document.getElementById('runningTargetHint');
  const confirmStartBtn = document.getElementById('confirmStartBtn');
  const stopTimerBtn = document.getElementById('stopTimerBtn');

  const resultIcon = document.getElementById('resultIcon');
  const resultRankPill = document.getElementById('resultRankPill');
  const impactStamp = document.getElementById('impactStamp');
  const resultTitle = document.getElementById('resultTitle');
  const accLimitLabel = document.getElementById('accLimitLabel');
  const accuracyStatusTag = document.getElementById('accuracyStatusTag');
  const accuracyFill = document.getElementById('accuracyFill');
  const resTarget = document.getElementById('resTarget');
  const resActual = document.getElementById('resActual');
  const resDiff = document.getElementById('resDiff');
  const resultMessage = document.getElementById('resultMessage');
  const nextActionBtn = document.getElementById("nextActionBtn");
  const varAdBtn = document.getElementById("varAdBtn");
  const replayLevel2Btn = document.getElementById('replayLevel2Btn');

  const pills = [
    document.getElementById('pillM1'),
    document.getElementById('pillM2'),
    document.getElementById('pillM3'),
  ];

  // Canvas particle system for dust, sparks & victory confetti
  const ctx = soccerCanvas.getContext('2d');
  let particles = [];
  function resizeCanvas() {
    const rect = soccerCanvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    soccerCanvas.width = Math.max(1, Math.round(rect.width * dpr));
    soccerCanvas.height = Math.max(1, Math.round(rect.height * dpr));
  }
  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();

  function spawnParticles(xPct, yPct, count, colors) {
    const w = soccerCanvas.width;
    const h = soccerCanvas.height;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.5 + Math.random() * 4.5;
      particles.push({
        x: xPct * w,
        y: yPct * h,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.5,
        size: 3 + Math.random() * 4,
        color: colors[Math.floor(Math.random() * colors.length)],
        life: 1,
      });
    }
  }

  let dustMotes = Array.from({ length: 34 }, () => ({
    x: Math.random(),
    y: 0.16 + Math.random() * 0.78,
    vx: 0.002 + Math.random() * 0.0032,
    size: 1.4 + Math.random() * 2.4,
    alpha: 0.3 + Math.random() * 0.42,
  }));

  let windStreaks = Array.from({ length: 6 }, (_, i) => ({
    x: i * 0.2 - 0.1,
    y: 0.24 + Math.random() * 0.58,
    len: 0.14 + Math.random() * 0.12,
    speed: 0.0035 + Math.random() * 0.0025,
    alpha: 0.09 + Math.random() * 0.09,
    phase: Math.random() * Math.PI * 2,
  }));

  let victoryMode = false;
  let frame = 0;

  function loopCanvas() {
    frame += 1;
    const w = soccerCanvas.width;
    const h = soccerCanvas.height;
    ctx.clearRect(0, 0, w, h);

    // Dynamic wind streaks across the pitch
    if (!victoryMode) {
      windStreaks.forEach((ws) => {
        ws.x += ws.speed;
        ws.phase += 0.045;
        if (ws.x - ws.len > 1.1) {
          ws.x = -0.15;
          ws.y = 0.24 + Math.random() * 0.58;
        }
        const x1 = (ws.x - ws.len) * w;
        const x2 = ws.x * w;
        const y0 = ws.y * h;
        const grad = ctx.createLinearGradient(x1, y0, x2, y0);
        grad.addColorStop(0, 'rgba(255, 255, 255, 0)');
        grad.addColorStop(0.5, `rgba(254, 243, 199, ${ws.alpha})`);
        grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let s = 0; s <= 10; s++) {
          const t = s / 10;
          const px = x1 + (x2 - x1) * t;
          const py = y0 + Math.sin(t * Math.PI * 2 + ws.phase) * 7;
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      });
    }

    // Continuous Mission-specific ambient bursts (dust clouds in M2, tension sparks in M3)
    if (!victoryMode && frame % 16 === 0) {
      const mId = missions[missionIdx]?.id;
      if (mId === 1) {
        spawnParticles(0.55, 0.68, 2, ['#fde047', '#fef3c7']);
      } else if (mId === 2) {
        spawnParticles(0.28 + Math.random() * 0.35, 0.78, 4, ['#d6d3d1', '#a16207', '#fde047']);
      } else if (mId === 3) {
        spawnParticles(0.5, 0.75, 3, ['#fb923c', '#fde047', '#f87171']);
      }
    }

    // Ambient desert breeze dust motes (or golden celebration sparkles in Scene 4)
    dustMotes.forEach((dm) => {
      dm.x += dm.vx;
      dm.y += Math.sin(frame * 0.045 + dm.x * 8) * 0.0008;
      if (dm.x > 1.05) {
        dm.x = -0.05;
        dm.y = 0.16 + Math.random() * 0.78;
      }
      ctx.fillStyle = victoryMode
        ? `rgba(253, 224, 71, ${dm.alpha * 1.4})`
        : `rgba(254, 243, 199, ${dm.alpha})`;
      ctx.beginPath();
      ctx.arc(dm.x * w, dm.y * h, dm.size * (victoryMode ? 1.4 : 1), 0, Math.PI * 2);
      ctx.fill();
    });

    if (victoryMode && frame % 28 === 0) {
      spawnParticles(0.2 + Math.random() * 0.6, 0.25 + Math.random() * 0.25, 10, [
        '#fde047',
        '#34d399',
        '#60a5fa',
        '#f472b6',
      ]);
    }

    particles = particles.filter((p) => p.life > 0.02);
    particles.forEach((p) => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.12;
      p.life -= 0.022;
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
    requestAnimationFrame(loopCanvas);
  }
  requestAnimationFrame(loopCanvas);

  function showStage(stage) {
    [statePrompt, stateRunning, stateResult, stateCutscene, stateComplete, stateMatchLost].forEach(
      (s) => s.classList.add('hidden')
    );
    stage.classList.remove('hidden');
    document.body.classList.toggle('duel-focus', stage === stateRunning);
  }

  function showImpactStamp(text, kind) {
    if (!impactStamp) return;
    impactStamp.textContent = text;
    impactStamp.className = `impact-stamp ${kind}`;
    void impactStamp.offsetWidth;
    impactStamp.classList.add('pop');
    setTimeout(() => impactStamp.classList.add('hidden'), 1350);
  }

  function getPrecisionRank(diffMs, isHit) {
    if (!isHit) return { label: '🧤 Missed — Keeper / Defender won', cls: 'rank-miss' };
    if (diffMs <= 150) return { label: '⚡ GOLDEN BOOT • World-Class Strike!', cls: 'rank-legend' };
    if (diffMs <= 400) return { label: '🔥 TOP CORNER • Champion Precision!', cls: 'rank-pro' };
    return { label: '⚽ Clinical Goal!', cls: 'rank-good' };
  }

  function clearTensionFx() {
    tensionTimers.forEach((id) => clearTimeout(id));
    tensionTimers = [];
    window.GameAudio?.stopSynthLoop('heartbeat');
    soccerStageCard.classList.remove('running-active');
    if (tensionOverlay) tensionOverlay.classList.remove('intense');
    if (tauntBanner) tauntBanner.classList.add('hidden');
    if (tensionStatus) {
      tensionStatus.classList.remove('critical');
      tensionStatus.textContent = 'Timer running blind...';
    }
    if (chronoOrbit) chronoOrbit.style.animationDuration = '10s';
  }

  function resetVisualFx() {
    clearTensionFx();
    flyingBall.classList.add('hidden');
    flyingBall.style.left = '55%';
    flyingBall.style.top = '63%';
    flyingBall.style.transform = 'translate(-50%, -50%) scale(1) rotate(0deg)';
    impactFx.classList.add('hidden');
    hatFx.classList.add('hidden');
    soccerBubble.classList.add('hidden');
    soccerBubble.classList.remove('miss', 'tail-right');
    if (speakerSpotlight) speakerSpotlight.classList.remove('active', 'miss');
    soccerStageCard.classList.remove('shake');
  }

  function showCharacterBubble({ speaker, text, spotX, spotY, bubbleLeft, bubbleTop, tailRight = false, isMiss = false }) {
    // The frog only croaks when an opponent taunts; dialogue scenes stay quiet under the music
    if (window.GameAudio && isMiss) {
      const croakKey = frogCroakVariant++ % 2 === 0 ? 'frogCroak' : 'frogCroakAlt';
      window.GameAudio.play(croakKey, { volume: 0.3, delay: 700 });
    }
    if (speakerSpotlight) {
      speakerSpotlight.style.left = `${spotX}%`;
      speakerSpotlight.style.top = `${spotY}%`;
      speakerSpotlight.classList.toggle('miss', isMiss);
      speakerSpotlight.classList.add('active');
    }
    soccerBubble.style.left = bubbleLeft;
    soccerBubble.style.top = bubbleTop;
    soccerBubble.classList.toggle('tail-right', tailRight);
    soccerBubble.classList.toggle('miss', isMiss);
    soccerBubble.classList.remove('hidden');
    sbSpeaker.textContent = speaker;
    sbText.textContent = text;
  }

  function pickRandomTarget(min, max, prev) {
    const pool = [];
    for (let i = min; i <= max; i++) {
      if (i !== prev) pool.push(i);
    }
    return pool[Math.floor(Math.random() * pool.length)] || min;
  }

  let victoryTimers = [];
  let onVideoFinishCallback = null;

  function stopSceneVideo() {
    onVideoFinishCallback = null;
    if (sceneVideo) {
      sceneVideo.pause();
      sceneVideo.removeAttribute('src');
      sceneVideo.load();
      sceneVideo.classList.add('hidden');
    }
    if (bgMusic) bgMusic.volume = BASE_MUSIC_VOL;
  }

  function playTransitionVideo(videoSrc, labelTitle, labelSubtitle, onDone) {
    if (window.GameAudio) window.GameAudio.stopLoop('crowdAmbience');
    window.GameAudio?.stopEffects();
    window.GameAudio?.synth('transition');
    stopVictoryCutscene();
    stopSceneVideo();
    resetVisualFx();
    setActiveSceneLayer(0);
    if (bgMusic) {
      bgMusic.volume = 0.03; // Stay out of the way of the video's own sound
      if (musicEnabled && bgMusic.paused) bgMusic.play().catch(() => {});
    }

    onVideoFinishCallback = onDone;
    cutsceneTag.textContent = '🎬 Video Episode';
    cutsceneTitle.textContent = labelTitle;
    if (document.getElementById('cutsceneSubtitle')) {
      document.getElementById('cutsceneSubtitle').textContent = labelSubtitle;
    }
    if (continueFromCutsceneBtn) {
      continueFromCutsceneBtn.querySelector('span').textContent = 'Skip / Continue →';
    }
    artStatusText.textContent = labelTitle;
    showStage(stateCutscene);

    sceneVideo.src = videoSrc;
    sceneVideo.classList.remove('hidden');
    sceneVideo.muted = false;
    sceneVideo.play().catch(() => {
      // Fallback if browser blocks unmuted autoplay (e.g. ?preview= direct load)
      sceneVideo.muted = true;
      sceneVideo.play().catch(() => {});
    });
  }

  if (sceneVideo) {
    sceneVideo.addEventListener('ended', () => {
      const cb = onVideoFinishCallback;
      stopSceneVideo();
      if (cb) cb();
    });
  }

  function stopVictoryCutscene() {
    victoryTimers.forEach((id) => clearTimeout(id));
    victoryTimers = [];
    victoryMode = false;
    soccerStageCard.classList.remove('victory-pan');
    if (victoryBubble) victoryBubble.classList.add('hidden');
  }

  function setActiveSceneLayer(sceneNumber) {
    [fxMission1, fxMission2, fxMission3, fxScene4].forEach((el) => {
      if (el) el.classList.add('hidden');
    });
    if (sceneNumber === 1 && fxMission1) fxMission1.classList.remove('hidden');
    if (sceneNumber === 2 && fxMission2) fxMission2.classList.remove('hidden');
    if (sceneNumber === 3 && fxMission3) fxMission3.classList.remove('hidden');
    if (sceneNumber === 4 && fxScene4) fxScene4.classList.remove('hidden');
  }

  const INTERMISSION_CUTSCENES = {
    1: {
      tag: 'Cutscene • After Mission 1',
      title: 'Goalkeeper Tangled in the Net!',
      image: './cutscene_m1_after.jpg',
      status: '🎬 Episode 1: Keeper is trapped, defender is charging!',
      beats: [
        {
          speaker: '🧤 Dizzy Goalkeeper',
          text: '"Who turned out the lights?! I am stuck in the net seeing stars!"',
          spotX: 28,
          spotY: 48,
          bubbleLeft: '4%',
          bubbleTop: '8%',
          tailRight: false,
          delay: 150,
        },
        {
          speaker: '🛡️ Furious Defender',
          text: '"Out of my way! I will handle that cowboy — slide tackle incoming!"',
          spotX: 68,
          spotY: 48,
          bubbleLeft: '38%',
          bubbleTop: '10%',
          tailRight: true,
          delay: 3500,
        },
      ],
    },
    2: {
      tag: 'Cutscene • After Mission 2',
      title: 'Defender Crashed in the Mud!',
      image: './cutscene_m2_after.jpg',
      status: '🎬 Episode 2: Defender is in the mud — Penalty ahead!',
      beats: [
        {
          speaker: '🛡️ Muddy Defender',
          text: '"Whoa, where did that puddle come from?! My brand-new cowboy boots are ruined!"',
          spotX: 25,
          spotY: 66,
          bubbleLeft: '4%',
          bubbleTop: '24%',
          tailRight: false,
          delay: 150,
        },
        {
          speaker: '🤠 You (Hero)',
          text: '"Nice try with that slide tackle, partner! Now it is penalty time!"',
          spotX: 52,
          spotY: 38,
          bubbleLeft: '24%',
          bubbleTop: '6%',
          tailRight: false,
          delay: 3500,
        },
        {
          speaker: '🧤 Nervous Goalkeeper',
          text: '"Just please not back in the net... Step up for the penalty!"',
          spotX: 84,
          spotY: 44,
          bubbleLeft: '38%',
          bubbleTop: '14%',
          tailRight: true,
          delay: 6900,
        },
      ],
    },
  };

  let pendingNextMissionIdx = 1;

  function playIntermissionCutscene(completedMissionId, nextIdx) {
    window.GameAudio?.stopEffects();
    if (window.GameAudio) window.GameAudio.stopLoop('crowdAmbience');
    stopVictoryCutscene();
    stopSceneVideo();
    resetVisualFx();
    switchMusicTrack('/sound/dialogue_music.mp3');
    const cs = INTERMISSION_CUTSCENES[completedMissionId];
    if (!cs) {
      loadMission(nextIdx);
      return;
    }
    pendingNextMissionIdx = nextIdx;
    sceneBgImg.src = cs.image;
    setActiveSceneLayer(0); // Hide mission-specific overlays during cartoon cutscene
    soccerStageCard.classList.add('victory-pan');
    artStatusText.textContent = cs.status;
    cutsceneTag.textContent = cs.tag;
    cutsceneTitle.textContent = cs.title;
    if (document.getElementById('cutsceneSubtitle')) {
      document.getElementById('cutsceneSubtitle').textContent =
        'Watch the stage — see what is happening on the pitch!';
    }
    if (continueFromCutsceneBtn) {
      continueFromCutsceneBtn.querySelector('span').textContent = 'Continue to Next Mission →';
    }
    showStage(stateCutscene);

    cs.beats.forEach((beat) => {
      const t = setTimeout(() => {
        showCharacterBubble({
          speaker: beat.speaker,
          text: '',
          spotX: beat.spotX,
          spotY: beat.spotY,
          bubbleLeft: beat.bubbleLeft,
          bubbleTop: beat.bubbleTop,
          tailRight: beat.tailRight,
          isMiss: false,
        });
        let i = 0;
        const tw = setInterval(() => {
          i += 1;
          sbText.textContent = beat.text.slice(0, i);
          if (i >= beat.text.length) clearInterval(tw);
        }, 23);
        victoryTimers.push(tw);
      }, beat.delay);
      victoryTimers.push(t);
    });
  }

  if (continueFromCutsceneBtn) {
    continueFromCutsceneBtn.addEventListener('click', () => {
      if (onVideoFinishCallback) {
        const cb = onVideoFinishCallback;
        stopSceneVideo();
        cb();
        return;
      }
      stopVictoryCutscene();
      loadMission(pendingNextMissionIdx);
    });
  }

  function playVictoryEndingScene() {
    window.GameAudio?.stopEffects();
    if (window.GameAudio) {
      window.GameAudio.stopLoop('crowdAmbience');
      window.GameAudio.play('crowdCheer', { volume: 0.65 });
      window.GameAudio.play('fanfare', { volume: 0.5, delay: 200 });
      window.GameAudio.play('applause', { volume: 0.4, delay: 3200 });
    }
    stopVictoryCutscene();
    stopSceneVideo();
    resetVisualFx();
    switchMusicTrack('/sound/dialogue_music.mp3');
    victoryMode = true;
    pills.forEach((p) => p.classList.add('done'));
    sceneBgImg.src = './scene2_m4_victory.jpg';
    setActiveSceneLayer(4);
    soccerStageCard.classList.add('victory-pan');
    artStatusText.textContent = '🏆 Level 2 Complete — Champions Celebration!';
    showStage(stateComplete);
    spawnParticles(0.5, 0.35, 65, ['#fde047', '#34d399', '#60a5fa', '#f472b6', '#ffffff']);

    const beats = [
      {
        pos: 'pos-left',
        spotX: 16,
        spotY: 76,
        speaker: '🐸 Friend Frog',
        text: '"Whoa! You scored all three goals in split seconds — you are the Wild West Champion!"',
        delay: 150,
      },
      {
        pos: 'pos-center',
        spotX: 48,
        spotY: 42,
        speaker: '🏆 You (Champion)',
        text: '"My reflexes leave the keeper zero chance! Fly juice is on me tonight!"',
        delay: 3600,
      },
      {
        pos: 'pos-right',
        spotX: 84,
        spotY: 76,
        speaker: '🍻 Teammates',
        text: '"Cheers to the champion! Next stop: Level 3 — Sheriff\'s Soup & The Fat Fly!"',
        delay: 7100,
      },
    ];

    beats.forEach((beat) => {
      const t = setTimeout(() => {
        if (speakerSpotlight) {
          speakerSpotlight.style.left = `${beat.spotX}%`;
          speakerSpotlight.style.top = `${beat.spotY}%`;
          speakerSpotlight.classList.remove('miss');
          speakerSpotlight.classList.add('active');
        }
        victoryBubble.classList.remove('hidden', 'pos-left', 'pos-center', 'pos-right');
        victoryBubble.classList.add(beat.pos);
        vsSpeakerName.textContent = beat.speaker;
        vsDialogueText.textContent = '';
        let i = 0;
        const tw = setInterval(() => {
          i += 1;
          vsDialogueText.textContent = beat.text.slice(0, i);
          if (i >= beat.text.length) clearInterval(tw);
        }, 24);
        victoryTimers.push(tw);
      }, beat.delay);
      victoryTimers.push(t);
    });
  }

  function loadMission(idx, customTargetSec = null) {
    window.GameAudio?.stopEffects();
    if (window.GameAudio) window.GameAudio.loop('crowdAmbience', 0.08);
    stopVictoryCutscene();
    stopSceneVideo();
    switchMusicTrack('/sound/soundtrack.mp3');
    missionIdx = idx;
    const m = missions[missionIdx];
    currentTargetSec = customTargetSec ?? m.initialTargetSec;
    resetVisualFx();

    sceneBgImg.src = m.sceneImage || './background2.jpeg';
    setActiveSceneLayer(m.id);

    pills.forEach((p, i) => {
      p.classList.toggle('done', i < missionIdx);
      p.classList.toggle('active', i === missionIdx);
    });

    goalReticleLeft.classList.toggle('target-active', m.id === 1);
    goalReticleRight.classList.toggle('target-active', m.id === 2);

    missionBadge.textContent = `Mission ${m.id} / 3`;
    toleranceBadge.textContent = `Limit: ±${(m.toleranceMs / 1000).toFixed(2)}s`;
    if (ruleChipMemory) {
      ruleChipMemory.textContent = m.hideTargetOnRun
        ? '🧠 Target will hide (Memorize!)'
        : '👁️ Target visible while counting';
      ruleChipMemory.classList.toggle('active-warn', Boolean(m.hideTargetOnRun));
    }
    missionTitleBanner.textContent = `${m.title}:`;
    missionDescBanner.textContent = m.targetLabel;
    targetDisplay.textContent = `${currentTargetSec} sec`;
    artStatusText.textContent = `${m.title} — ${m.subtitle}`;
    showStage(statePrompt);
    // The defender's run-up before mission 2; mission 3 opens on a dramatic hit
    if (m.id === 2) window.GameAudio?.play('running', { volume: 0.35, maxMs: 2000 });
    if (m.id === 3) window.GameAudio?.synth('impact');
  }

  function playGoalAnimation(m) {
    if (window.GameAudio) window.GameAudio.play('whoosh', { volume: 0.28 });
    resetVisualFx();
    flyingBall.classList.remove('hidden');
    void flyingBall.offsetWidth;
    flyingBall.style.left = `${m.goalCoords.x}%`;
    flyingBall.style.top = `${m.goalCoords.y}%`;
    flyingBall.style.transform = 'translate(-50%, -50%) scale(0.65) rotate(540deg)';

    setTimeout(() => {
      impactFx.style.left = `${m.goalCoords.x}%`;
      impactFx.style.top = `${m.goalCoords.y}%`;
      impactFx.textContent = '💥';
      impactFx.classList.remove('hidden');
      spawnParticles(m.goalCoords.x / 100, m.goalCoords.y / 100, 34, ['#fde047', '#34d399', '#60a5fa', '#ffffff']);
      if (window.GameAudio) {
        window.GameAudio.play('goalNet', { volume: 0.68 });
        window.GameAudio.play('crowdCheer', { volume: 0.5, delay: 180 });
      }

      heroGoals += 1;
      scoreHero.textContent = String(heroGoals);

      const friendCheerByMission = {
        1: { speaker: '🐸 Friends in the Stands', text: m.winText, spotX: 12, spotY: 47, bubbleLeft: '4%', bubbleTop: '14%', tailRight: false },
        2: { speaker: '🤠 Hero & Friends', text: m.winText, spotX: 28, spotY: 36, bubbleLeft: '6%', bubbleTop: '8%', tailRight: false },
        3: { speaker: '🐸 Crowd Friends', text: m.winText, spotX: 74, spotY: 36, bubbleLeft: '36%', bubbleTop: '10%', tailRight: true },
      };
      const cfg = friendCheerByMission[m.id] || friendCheerByMission[1];
      showCharacterBubble({ ...cfg, isMiss: false });
    }, 520);
  }

  function playMissAnimation(m) {
    if (window.GameAudio) {
      if (m.missType === 'weak-roll') {
        window.GameAudio.play('ballBounce', { volume: 0.42 });
        window.GameAudio.synth('save', { delay: 500 });
      }
      else if (m.missType === 'mud-tackle') {
        window.GameAudio.play('mudSplash', { volume: 0.58 });
        window.GameAudio.play('landGrass', { volume: 0.24, delay: 160 });
      }
      else {
        window.GameAudio.play('ballBounceAlt', { volume: 0.35, delay: 800 });
        window.GameAudio.synth('crossbar', { delay: 450 });
      }
    }
    resetVisualFx();
    soccerStageCard.classList.add('shake');

    if (m.missType === 'weak-roll') {
      hatFx.style.left = '42%';
      hatFx.style.top = '72%';
      hatFx.classList.remove('hidden');
      flyingBall.classList.remove('hidden');
      void flyingBall.offsetWidth;
      flyingBall.style.left = '50%';
      flyingBall.style.top = '54%';
      flyingBall.style.transform = 'translate(-50%, -50%) scale(0.75) rotate(90deg)';
      spawnParticles(0.5, 0.65, 16, ['#d6d3d1', '#a8a29e']);
    } else if (m.missType === 'mud-tackle') {
      impactFx.style.left = '60%';
      impactFx.style.top = '62%';
      impactFx.textContent = '💦';
      impactFx.classList.remove('hidden');
      spawnParticles(0.6, 0.62, 26, ['#78350f', '#a16207', '#d6d3d1']);
    } else {
      flyingBall.classList.remove('hidden');
      void flyingBall.offsetWidth;
      flyingBall.style.left = '50%';
      flyingBall.style.top = '23%';
      flyingBall.style.transform = 'translate(-50%, -50%) scale(0.6) rotate(360deg)';
      setTimeout(() => {
        impactFx.style.left = '50%';
        impactFx.style.top = '23%';
        impactFx.textContent = '💫';
        impactFx.classList.remove('hidden');
        spawnParticles(0.5, 0.23, 22, ['#f87171', '#fde047']);
      }, 450);
    }

    setTimeout(() => {
      const missPosByMission = {
        1: { spotX: 48, spotY: 46, bubbleLeft: '26%', bubbleTop: '14%', tailRight: false },
        2: { spotX: 72, spotY: 66, bubbleLeft: '36%', bubbleTop: '34%', tailRight: true },
        3: { spotX: 50, spotY: 43, bubbleLeft: '26%', bubbleTop: '11%', tailRight: false },
      };
      const mp = missPosByMission[m.id] || missPosByMission[1];
      showCharacterBubble({ speaker: m.missSpeaker, text: m.missQuote, ...mp, isMiss: true });
    }, 350);
  }

  confirmStartBtn.addEventListener('click', () => {
    clearTensionFx();
    if (window.Ads) window.Ads.setTimerRunning(true);
    const m = missions[missionIdx];
    const targetMs = currentTargetSec * 1000;

    runningTargetHint.innerHTML = m.hideTargetOnRun
      ? `Target: <strong>??? sec</strong> • Trust your memory!`
      : `Target: <strong>${currentTargetSec} sec</strong> • Time Hidden`;
    stopTimerBtn.querySelector('.stop-inner span').textContent = 'KICK!';
    artStatusText.textContent = m.hideTargetOnRun
      ? 'Target hidden! Count in your head!'
      : 'Eyes on the ball... strike at the exact second!';

    if (missionIdx === 0 && heroGoals === 0 && oppGoals === 0) window.GameAudio?.synth('gameStart');
    window.GameAudio?.stopEffects();
    window.GameAudio?.play('whistle', { volume: 0.28 });
    soccerStageCard.classList.add('running-active');
    timerStartPerf = performance.now();
    showStage(stateRunning);

    if (m.id === 3) {
      tensionTimers.push(
        setTimeout(() => {
          if (tensionOverlay) tensionOverlay.classList.add('intense');
          window.GameAudio?.synthLoop('heartbeat');
          if (tensionStatus) {
            tensionStatus.classList.add('critical');
            tensionStatus.textContent = '🔥 Decisive penalty! Get ready!';
          }
          if (chronoOrbit) chronoOrbit.style.animationDuration = '3s';
        }, Math.round(targetMs * 0.5))
      );
    }
  });

  stopTimerBtn.addEventListener('click', () => {
    if (timerStartPerf === null) return;
    if (window.GameAudio) window.GameAudio.play('ballKick', { volume: 0.68 });
    clearTensionFx();
    if (window.Ads) window.Ads.setTimerRunning(false);
    varAdBtn.classList.add("hidden");
    const m = missions[missionIdx];
    const actualMs = Math.round(performance.now() - timerStartPerf);
    timerStartPerf = null;

    const targetMs = currentTargetSec * 1000;
    const diffMs = Math.abs(actualMs - targetMs);
    const isHit = diffMs <= m.toleranceMs;
    lastMissionWon = isHit;
    if (m.id === 3) window.GameAudio?.synth('keeperDive', { delay: 120 });

    resTarget.textContent = `${(targetMs / 1000).toFixed(2)}s`;
    resActual.textContent = `${(actualMs / 1000).toFixed(2)}s`;
    resDiff.textContent = `±${(diffMs / 1000).toFixed(2)}s`;
    accLimitLabel.textContent = `Accuracy (Limit: ±${(m.toleranceMs / 1000).toFixed(2)}s)`;

    const pct = Math.max(6, Math.min(100, Math.round((1 - diffMs / 2500) * 100)));
    accuracyFill.style.width = `${pct}%`;
    accuracyFill.className = `accuracy-fill ${isHit ? 'pass' : 'fail'}`;
    accuracyStatusTag.className = `acc-tag ${isHit ? 'pass' : 'fail'}`;
    accuracyStatusTag.textContent = isHit ? 'GOAL!' : 'MISS!';

    if (resultRankPill) {
      const rank = getPrecisionRank(diffMs, isHit);
      resultRankPill.textContent = rank.label;
      resultRankPill.className = `result-rank-pill ${rank.cls}`;
    }
    showImpactStamp(
      isHit ? (diffMs <= 200 ? 'GOLAZO! ⚡' : 'GOAL! ⚽') : (m.missType === 'crossbar' ? 'CROSSBAR! 💫' : 'SAVED! 🧤'),
      isHit ? 'hit' : 'miss'
    );

    if (isHit) {
      playGoalAnimation(m);
      resultIcon.textContent = '⚽';
      resultTitle.textContent = `GOAL! ${m.title} Cleared!`;
      resultMessage.textContent = m.winText;
      nextActionBtn.querySelector('span').textContent =
        missionIdx < missions.length - 1 ? 'Next Mission →' : 'View Final Trophy 🏆';
    } else {
      oppGoals += 1;
      scoreOpp.textContent = String(oppGoals);
      playMissAnimation(m);

      // Animate opponent counter-attack ball flying back toward player's net
      setTimeout(() => {
        flyingBall.classList.remove('hidden');
        flyingBall.style.left = '50%';
        flyingBall.style.top = '45%';
        void flyingBall.offsetWidth;
        flyingBall.style.left = '50%';
        flyingBall.style.top = '92%';
        flyingBall.style.transform = 'translate(-50%, -50%) scale(1.7) rotate(-360deg)';
      }, 280);

      if (oppGoals >= 3) {
        if (window.GameAudio) {
          window.GameAudio.play('whistle', { volume: 0.5 });
          window.GameAudio.play('gameOver', { volume: 0.42, delay: 250 });
          window.GameAudio.stopLoop('crowdAmbience');
          window.GameAudio.synth('laugh', { delay: 1700 });
        }
        artStatusText.textContent = '😭 Match Lost — Opponent scored 3 goals!';
        showStage(stateMatchLost);
        return;
      }

      resultIcon.textContent = '🥅';
      resultTitle.textContent = `Conceded a Goal! (${heroGoals} - ${oppGoals})`;
      resultMessage.textContent = `${m.missSpeaker}: ${m.missQuote} — ${3 - oppGoals} more goal(s) conceded and you lose the match!`;
      nextActionBtn.querySelector('span').textContent = 'Kick Again (New Target)';
      // VAR rewarded ad: only from mission 2 onward (per plans)
      varAdBtn.classList.toggle("hidden", m.id < 2);
    }

    showStage(stateResult);
  });

  nextActionBtn.addEventListener('click', () => {
    const m = missions[missionIdx];
    if (lastMissionWon) {
      if (m.id === 1) {
        playTransitionVideo(
          './video_1_2.mp4',
          'Cartoon 1-2',
          'Watch the video — Mission 1 dialogue comes next!',
          () => playIntermissionCutscene(1, 1)
        );
      } else if (m.id === 2) {
        playTransitionVideo(
          './video_2_3.mp4',
          'Before Cartoon 2-3',
          'Watch the video — Cartoon 2-3 comes next!',
          () => playIntermissionCutscene(2, 2)
        );
      } else {
        playTransitionVideo(
          './video_3_4.mp4',
          'Cartoon 3-4',
          'Watch the finale video — Champions celebration is next!',
          () => playVictoryEndingScene()
        );
      }
    } else {
      const nextSec = pickRandomTarget(m.retryRange[0], m.retryRange[1], currentTargetSec);
      loadMission(missionIdx, nextSec);
    }
  });

  function resetMatch() {
    const go = () => {
      heroGoals = 0;
      oppGoals = 0;
      scoreHero.textContent = "0";
      scoreOpp.textContent = "0";
      loadMission(0);
    };
    // Restarting the whole match: a natural pause, so an interstitial may play first
    if (window.Ads && window.Ads.showInterstitialAd({ onDone: go })) return;
    go();
  }

  varAdBtn.addEventListener("click", () => {
    const m = missions[missionIdx];
    varAdBtn.classList.add("hidden");
    window.Ads.showRewardedAd({
      title: "VAR Review Ad",
      text: "Watch a 15-second ad to cancel the miss and retry this mission with a new target.",
      onReward: () => {
        window.GameAudio?.synth('success');
        oppGoals = Math.max(0, oppGoals - 1);
        scoreOpp.textContent = String(oppGoals);
        loadMission(missionIdx, pickRandomTarget(m.retryRange[0], m.retryRange[1], currentTargetSec));
        window.GameAudio?.play('boing', { volume: 0.3 });
      },
    });
  });

  replayLevel2Btn.addEventListener('click', resetMatch);
  if (restartMatchBtn) restartMatchBtn.addEventListener('click', resetMatch);

  const preview = new URLSearchParams(window.location.search).get('preview');
  if (preview === 'm2') {
    loadMission(1);
  } else if (preview === 'm3') {
    loadMission(2);
  } else if (preview === 'v12') {
    playTransitionVideo('./video_1_2.mp4', 'Cartoon 1-2', 'Video Episode 1 → 2', () =>
      playIntermissionCutscene(1, 1)
    );
  } else if (preview === 'v23') {
    playTransitionVideo('./video_2_3.mp4', 'Before Cartoon 2-3', 'Video Episode 2 → 3', () =>
      playIntermissionCutscene(2, 2)
    );
  } else if (preview === 'v34') {
    playTransitionVideo('./video_3_4.mp4', 'Cartoon 3-4', 'Video Episode 3 → 4', () =>
      playVictoryEndingScene()
    );
  } else if (preview === 'after1') {
    playIntermissionCutscene(1, 1);
  } else if (preview === 'after2') {
    playIntermissionCutscene(2, 2);
  } else if (preview === 'ending') {
    playVictoryEndingScene();
  } else {
    loadMission(0);
  }
})();
