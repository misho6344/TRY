(() => {
  const TOKEN_KEY = 'try_auth_token';

  // State
  let authMode = 'register'; // 'register' | 'login'
  let token = localStorage.getItem(TOKEN_KEY) || null;
  let currentUser = null;
  let selectedPlatform = 'web';

  // Level 1 state
  const level1 = window.GAME_LEVELS[0];
  let currentTargetSec = level1.initialTargetSec;
  let timerStartPerf = null;
  let lastRoundWon = false;
  let currentRoundId = null;

  // DOM Elements
  const mainNav = document.getElementById('mainNav');
  const musicToggleBtn = document.getElementById('musicToggleBtn');
  const bgMusic = document.getElementById('bgMusic');
  const navGameBtn = document.getElementById('navGameBtn');

  let musicEnabled = true;
  let currentMusicTrack = '/sound/soundtrack.mp3';
  const BASE_MUSIC_VOL = 0.13;
  if (bgMusic) bgMusic.volume = BASE_MUSIC_VOL;

  const sceneVideo = document.getElementById('sceneVideo');

  function syncMusicState() {
    if (window.GameAudio) window.GameAudio.setMuted(!musicEnabled);
    if (!bgMusic) return;
    if (!musicEnabled) {
      bgMusic.pause();
    } else if (bgMusic.paused) {
      bgMusic.play().catch(() => {});
    }
  }

  function switchMusicTrack(trackUrl) {
    if (!bgMusic) return;
    if (currentMusicTrack !== trackUrl) {
      currentMusicTrack = trackUrl;
      bgMusic.src = trackUrl;
    }
    if (musicEnabled && bgMusic.paused) bgMusic.play().catch(() => {});
  }

  function tryStartMusic() {
    if (!bgMusic || !musicEnabled || !bgMusic.paused) return;
    bgMusic.play().catch(() => {});
  }

  tryStartMusic();
  document.addEventListener('pointerdown', tryStartMusic);
  document.addEventListener('keydown', tryStartMusic);

  if (musicToggleBtn) {
    musicToggleBtn.addEventListener('click', () => {
      musicEnabled = !musicEnabled;
      if (musicEnabled) {
        musicToggleBtn.textContent = '🔊 Sound: ON';
      } else {
        musicToggleBtn.textContent = '🔇 Sound: OFF';
      }
      syncMusicState();
    });
  }
  const navProfileBtn = document.getElementById('navProfileBtn');
  const logoutBtn = document.getElementById('logoutBtn');

  const authSection = document.getElementById('authSection');
  const paywallSection = document.getElementById('paywallSection');
  const gameWorkspace = document.getElementById('gameWorkspace');
  const profileSection = document.getElementById('profileSection');

  const dynamicArtCard = document.getElementById('dynamicArtCard');
  const artStatusText = document.getElementById('artStatusText');

  const tabRegister = document.getElementById('tabRegister');
  const tabLogin = document.getElementById('tabLogin');
  const authForm = document.getElementById('authForm');
  const emailInput = document.getElementById('emailInput');
  const passwordInput = document.getElementById('passwordInput');
  const authError = document.getElementById('authError');
  const authSubmitBtn = document.getElementById('authSubmitBtn');

  const platformChips = document.querySelectorAll('.platform-chip');
  const unlockGameBtn = document.getElementById('unlockGameBtn');

  const levelBadge = document.getElementById('levelBadge');
  const hitsBadge = document.getElementById('hitsBadge');
  const duelChambers = document.querySelectorAll('#duelChambers .chamber-dot');
  const impactStamp = document.getElementById('impactStamp');
  const resultRankPill = document.getElementById('resultRankPill');
  const toleranceBadge = document.getElementById('toleranceBadge');
  const statePrompt = document.getElementById('statePrompt');
  const stateRunning = document.getElementById('stateRunning');
  const stateResult = document.getElementById('stateResult');
  const stateVideo = document.getElementById('stateVideo');
  const stateStory = document.getElementById('stateStory');
  const stateCooldown = document.getElementById('stateCooldown');
  const skipVideoBtn = document.getElementById('skipVideoBtn');
  const finishStoryBtn = document.getElementById('finishStoryBtn');
  const cooldownTimerDisplay = document.getElementById('cooldownTimerDisplay');
  const gameSection = document.getElementById('gameSection');

  const bulletLine1 = document.getElementById('bulletLine1');
  const bulletLine2 = document.getElementById('bulletLine2');
  const impactBurst1 = document.getElementById('impactBurst1');
  const impactBurst2 = document.getElementById('impactBurst2');

  const artSpeechOverlay = document.getElementById('artSpeechOverlay');
  const cutsceneEnv3 = document.getElementById('cutsceneEnv3');
  const campfireCanvas = document.getElementById('campfireCanvas');
  const frogSpotlight = document.getElementById('frogSpotlight');
  const playerSpotlight = document.getElementById('playerSpotlight');
  const artSpeechBubble = document.getElementById('artSpeechBubble');
  const csSpeakerName = document.getElementById('csSpeakerName');
  const csDialogueText = document.getElementById('csDialogueText');
  const csDots = document.querySelectorAll('.cs-dot');

  let cooldownInterval = null;
  let cutsceneTimers = [];
  let campfireRaf = null;
  let winTransitionTimer = null;

  const targetDisplay = document.getElementById('targetDisplay');
  const confirmStartBtn = document.getElementById('confirmStartBtn');
  const runningTargetHint = document.getElementById('runningTargetHint');
  const stopTimerBtn = document.getElementById('stopTimerBtn');

  const resultIcon = document.getElementById('resultIcon');
  const resultTitle = document.getElementById('resultTitle');
  const accuracyStatusTag = document.getElementById('accuracyStatusTag');
  const accuracyFill = document.getElementById('accuracyFill');
  const resTarget = document.getElementById('resTarget');
  const resActual = document.getElementById('resActual');
  const resDiff = document.getElementById('resDiff');
  const resultMessage = document.getElementById('resultMessage');
  const nextActionBtn = document.getElementById('nextActionBtn');

  const profileEmail = document.getElementById('profileEmail');
  const profilePaidBadge = document.getElementById('profilePaidBadge');
  const statBest = document.getElementById('statBest');
  const statTotal = document.getElementById('statTotal');
  const statWins = document.getElementById('statWins');
  const recentList = document.getElementById('recentList');
  const leaderboardBody = document.getElementById('leaderboardBody');
  const refreshLbBtn = document.getElementById('refreshLbBtn');

  async function api(url, options = {}) {
    const headers = {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    const res = await fetch(url, { ...options, headers });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.error || 'Server connection error');
      err.status = res.status;
      err.data = data;
      throw err;
    }
    return data;
  }

  function formatSec(ms) {
    return `${(ms / 1000).toFixed(2)}s`;
  }

  function showOnlySection(section) {
    [authSection, paywallSection, gameWorkspace, profileSection].forEach((el) => {
      el.classList.add('hidden');
    });
    section.classList.remove('hidden');
  }

  function setAuthMode(mode) {
    authMode = mode;
    authError.classList.add('hidden');
    if (mode === 'register') {
      tabRegister.classList.add('active');
      tabLogin.classList.remove('active');
      authSubmitBtn.textContent = 'Create Account';
      passwordInput.autocomplete = 'new-password';
    } else {
      tabLogin.classList.add('active');
      tabRegister.classList.remove('active');
      authSubmitBtn.textContent = 'Sign In';
      passwordInput.autocomplete = 'current-password';
    }
  }

  tabRegister.addEventListener('click', () => setAuthMode('register'));
  tabLogin.addEventListener('click', () => setAuthMode('login'));

  authForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    authError.classList.add('hidden');
    authSubmitBtn.disabled = true;

    try {
      const endpoint = authMode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const data = await api(endpoint, {
        method: 'POST',
        body: JSON.stringify({
          email: emailInput.value.trim(),
          password: passwordInput.value,
        }),
      });
      token = data.token;
      localStorage.setItem(TOKEN_KEY, token);
      currentUser = data.user;
      passwordInput.value = '';
      if (currentUser.has_paid) window.GameAudio?.synth('gameStart');
      renderAppState();
    } catch (err) {
      authError.textContent = err.message;
      authError.classList.remove('hidden');
    } finally {
      authSubmitBtn.disabled = false;
    }
  });

  platformChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      platformChips.forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
      selectedPlatform = chip.dataset.platform || 'web';
    });
  });

  unlockGameBtn.addEventListener('click', async () => {
    unlockGameBtn.disabled = true;
    try {
      const data = await api('/api/payment/unlock', {
        method: 'POST',
        body: JSON.stringify({ platform: selectedPlatform }),
      });
      currentUser = data.user;
      window.GameAudio?.synth('gameStart');
      renderAppState();
    } catch (err) {
      alert(err.message);
    } finally {
      unlockGameBtn.disabled = false;
    }
  });

  logoutBtn.addEventListener('click', async () => {
    window.GameAudio?.stopEffects();
    try {
      await api('/api/auth/logout', { method: 'POST' });
    } catch (_) {
      // ignore
    }
    token = null;
    currentUser = null;
    localStorage.removeItem(TOKEN_KEY);
    renderAppState();
  });

  navGameBtn.addEventListener('click', () => {
    navGameBtn.classList.add('active');
    navProfileBtn.classList.remove('active');
    if (currentUser && !currentUser.has_paid) {
      showOnlySection(paywallSection);
    } else {
      showOnlySection(gameWorkspace);
      checkAndRenderCooldown();
    }
  });

  navProfileBtn.addEventListener('click', async () => {
    window.GameAudio?.stopEffects();
    navProfileBtn.classList.add('active');
    navGameBtn.classList.remove('active');
    showOnlySection(profileSection);
    await loadProfileAndLeaderboard();
  });

  refreshLbBtn.addEventListener('click', loadProfileAndLeaderboard);

  // Dynamic 3D tilt for back1.jpeg card
  if (dynamicArtCard) {
    dynamicArtCard.addEventListener('mousemove', (e) => {
      const rect = dynamicArtCard.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      dynamicArtCard.style.transform = `perspective(700px) rotateY(${x * 8}deg) rotateX(${-y * 8}deg)`;
    });
    dynamicArtCard.addEventListener('mouseleave', () => {
      dynamicArtCard.style.transform = 'perspective(700px) rotateY(0deg) rotateX(0deg)';
    });
  }

  // Game Flow: Level 1
  function showGameStage(stage) {
    [statePrompt, stateRunning, stateResult, stateVideo, stateStory, stateCooldown].forEach((s) => {
      if (s) s.classList.add('hidden');
    });
    if (stage) stage.classList.remove('hidden');
    document.body.classList.toggle('duel-focus', stage === stateRunning);
    if (stage !== stateCooldown) window.GameAudio?.stopSynthLoop('saloonAmbience');
    if (stage !== stateRunning) window.GameAudio?.stopSynthLoop('heartbeat');
    if (stage !== stateRunning) window.GameAudio?.stopSynthLoop('tension');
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
    if (!isHit) return { label: '💨 Missed — Try Again', cls: 'rank-miss' };
    if (diffMs <= 150) return { label: '⚡ DEAD EYE • Legendary Sharpshooter!', cls: 'rank-legend' };
    if (diffMs <= 450) return { label: '🤠 BILLY THE KID • Master Shot!', cls: 'rank-pro' };
    return { label: '🎯 Bullseye Shot!', cls: 'rank-good' };
  }

  function updateHitsUI(hits) {
    if (hitsBadge) {
      hitsBadge.textContent = `Hits: ${hits} / 2`;
    }
    duelChambers.forEach((dot, idx) => {
      dot.classList.toggle('loaded', idx < hits);
    });
    if (impactBurst1) {
      impactBurst1.classList.toggle('locked', hits >= 1);
      if (hits === 0) impactBurst1.classList.remove('hit');
    }
    if (impactBurst2) {
      impactBurst2.classList.toggle('locked', hits >= 2);
      if (hits < 2) impactBurst2.classList.remove('hit');
    }
  }

  function triggerBulletShot(shotNumber) {
    if (window.GameAudio) window.GameAudio.play('impact', { volume: 0.55, delay: 220 });
    const line = shotNumber === 1 ? bulletLine1 : bulletLine2;
    const burst = shotNumber === 1 ? impactBurst1 : impactBurst2;
    if (line) {
      line.classList.remove('fire');
      void line.getBoundingClientRect();
      line.classList.add('fire');
    }
    if (burst) {
      setTimeout(() => {
        burst.classList.remove('hit');
        void burst.getBoundingClientRect();
        burst.classList.add('hit');
      }, 220);
    }
  }

  function parseUtcMs(sqlDatetime) {
    if (!sqlDatetime) return 0;
    return new Date(sqlDatetime.replace(' ', 'T') + 'Z').getTime();
  }

  function formatCountdown(ms) {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const h = String(Math.floor(totalSec / 3600)).padStart(2, '0');
    const m = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
    const s = String(totalSec % 60).padStart(2, '0');
    return `${h}:${m}:${s}`;
  }

  function checkAndRenderCooldown() {
    if (cooldownInterval) {
      clearInterval(cooldownInterval);
      cooldownInterval = null;
    }
    const untilMs = parseUtcMs(currentUser?.cooldown_until);
    if (untilMs > Date.now()) {
      if (stateCooldown.classList.contains('hidden')) window.GameAudio?.play('saloonDoor', { volume: 0.22 });
      showGameStage(stateCooldown);
      window.GameAudio?.synthLoop('saloonAmbience', () => stateCooldown.offsetParent !== null);
      if (artStatusText) artStatusText.textContent = 'Cooldown — 2 Hours';
      const tick = () => {
        const remaining = untilMs - Date.now();
        if (remaining <= 0) {
          clearInterval(cooldownInterval);
          cooldownInterval = null;
          currentUser.cooldown_until = null;
          initPrompt(level1.initialTargetSec);
          return;
        }
        cooldownTimerDisplay.textContent = formatCountdown(remaining);
        // Audible only for the last 10 seconds of the wait
        const secondsLeft = Math.ceil(remaining / 1000);
        if (secondsLeft <= 10 && stateCooldown.offsetParent !== null) {
          window.GameAudio?.synth(secondsLeft <= 3 ? 'countdown' : 'tick');
        }
      };
      tick();
      cooldownInterval = setInterval(tick, 1000);
      return true;
    }
    return false;
  }

  function initPrompt(targetSec) {
    currentTargetSec = targetSec;
    const hits = currentUser?.level1_hits || 0;
    levelBadge.textContent = `Level ${level1.level}`;
    updateHitsUI(hits);
    toleranceBadge.textContent = `Limit: ≤ ${(level1.toleranceMs / 1000).toFixed(2)}s (2x)`;
    targetDisplay.textContent = `${currentTargetSec} sec`;
    if (artStatusText) {
      artStatusText.textContent =
        hits === 1
          ? `1/2 Hit! Second shot: ${currentTargetSec} sec`
          : `Target: ${currentTargetSec} sec • Ready?`;
    }
    showGameStage(statePrompt);
  }

  function pickDifferentTargetSec(previousSec) {
    const pool = level1.retryTargetsSec.filter((s) => s !== previousSec);
    const index = Math.floor(Math.random() * pool.length);
    return pool[index] || 15;
  }

  confirmStartBtn.addEventListener('click', async () => {
    if (confirmStartBtn.disabled) return;
    confirmStartBtn.disabled = true;
    window.GameAudio?.stopEffects();
    window.GameAudio?.play('cock', { volume: 0.45 });
    if (gameSection) gameSection.classList.add('round-flash');
    setTimeout(() => { if (gameSection) gameSection.classList.remove('round-flash'); }, 500);

    try {
      const started = await api('/api/round/start', {
        method: 'POST',
        body: JSON.stringify({ level: level1.level, target_ms: currentTargetSec * 1000 }),
      });
      currentRoundId = started.roundId;
    } catch (err) {
      if (err.status === 429 && err.data?.cooldown_until) {
        currentUser.cooldown_until = err.data.cooldown_until;
        checkAndRenderCooldown();
        return;
      }
      if (currentUser?.cooldown_until && parseUtcMs(currentUser.cooldown_until) > Date.now()) {
        checkAndRenderCooldown();
        return;
      }
      if (err.status === 401) {
        token = null;
        currentUser = null;
        localStorage.removeItem(TOKEN_KEY);
        renderAppState();
        return;
      }
      console.error('Failed to start round:', err);
      alert(err.message || 'Failed to start round');
      return;
    } finally {
      confirmStartBtn.disabled = false;
    }

    runningTargetHint.innerHTML = `Target: <strong>${currentTargetSec} sec</strong> • Time Hidden`;
    if (artStatusText) artStatusText.textContent = 'Blind timer running...';
    timerStartPerf = performance.now();
    if (window.Ads) window.Ads.setTimerRunning(true);

    showGameStage(stateRunning);
    if (currentUser?.level1_hits === 1) window.GameAudio?.synthLoop('heartbeat');
    else if (currentUser?.level1_hits === 0) window.GameAudio?.synthLoop('tension');
  });

  stopTimerBtn.addEventListener('click', async () => {
    if (timerStartPerf === null || stopTimerBtn.disabled) return;
    stopTimerBtn.disabled = true;
    window.GameAudio?.stopSynthLoop('heartbeat');
    window.GameAudio?.stopSynthLoop('tension');
    if (window.GameAudio) {
      window.GameAudio.play('gunshot', { volume: 0.78 });
      window.GameAudio.play('whoosh', { volume: 0.2, delay: 60 });
    }
    if (window.Ads) window.Ads.setTimerRunning(false);
    const actualMs = Math.round(performance.now() - timerStartPerf);
    timerStartPerf = null;

    const targetMs = currentTargetSec * 1000;
    lastRoundWon = false;

    resTarget.textContent = formatSec(targetMs);
    resActual.textContent = formatSec(actualMs);

    // Visual accuracy bar (100% = 0ms diff, 0% = >= 3000ms diff)
    let diffMs = Math.abs(actualMs - targetMs);
    let isHit = diffMs <= level1.toleranceMs; // fallback before server answers
    const accuracyPct = Math.max(6, Math.min(100, Math.round((1 - diffMs / 3000) * 100)));
    accuracyFill.style.width = `${accuracyPct}%`;
    accuracyFill.className = `accuracy-fill ${isHit ? 'pass' : 'fail'}`;
    accuracyStatusTag.className = `acc-tag ${isHit ? 'pass' : 'fail'}`;
    accuracyStatusTag.textContent = isHit ? 'Hit (≤ 1.00s)' : 'Miss (> 1.00s)';

    if (dynamicArtCard) {
      dynamicArtCard.classList.remove('stage-shake');
      void dynamicArtCard.offsetWidth;
      dynamicArtCard.classList.add('stage-shake');
    }
    if (resultRankPill) {
      const rank = getPrecisionRank(diffMs, isHit);
      resultRankPill.textContent = rank.label;
      resultRankPill.className = `result-rank-pill ${rank.cls}`;
    }
    showImpactStamp(isHit ? (diffMs <= 200 ? 'DEAD EYE! ⚡' : 'BULLSEYE! 🎯') : 'MISS! 💨', isHit ? 'hit' : 'miss');

    let saved = { level1_hits: currentUser?.level1_hits || 0, is_win: false, diff_ms: diffMs, is_hit: isHit };
    try {
      saved = await api('/api/attempts', {
        method: 'POST',
        body: JSON.stringify({
          roundId: currentRoundId,
          actual_ms: actualMs,
        }),
      });
      diffMs = saved.diff_ms ?? diffMs;
      isHit = saved.is_hit ?? isHit;
      currentUser.level1_hits = saved.is_win ? 0 : (saved.level1_hits ?? 0);
      if (saved.cooldown_until) {
        currentUser.cooldown_until = saved.cooldown_until;
      }
    } catch (err) {
      console.error('Failed to save attempt:', err);
    } finally {
      stopTimerBtn.disabled = false;
    }

    resDiff.textContent = `±${formatSec(diffMs)}`;
    accuracyFill.style.width = `${Math.max(6, Math.min(100, Math.round((1 - diffMs / 3000) * 100)))}%`;
    accuracyFill.className = `accuracy-fill ${isHit ? 'pass' : 'fail'}`;
    accuracyStatusTag.className = `acc-tag ${isHit ? 'pass' : 'fail'}`;
    accuracyStatusTag.textContent = isHit ? 'Hit (≤ 1.00s)' : 'Miss (> 1.00s)';

    if (dynamicArtCard) {
      dynamicArtCard.classList.remove('stage-shake');
      void dynamicArtCard.offsetWidth;
      dynamicArtCard.classList.add('stage-shake');
    }
    if (resultRankPill) {
      const rank = getPrecisionRank(diffMs, isHit);
      resultRankPill.textContent = rank.label;
      resultRankPill.className = `result-rank-pill ${rank.cls}`;
    }
    showImpactStamp(isHit ? (diffMs <= 200 ? 'DEAD EYE! ⚡' : 'BULLSEYE! 🎯') : 'MISS! 💨', isHit ? 'hit' : 'miss');

    if (isHit && saved.is_win) {
      lastRoundWon = true;
      // Hit 2/2: show result screen first, then pre-ending video, then ending cutscene
      updateHitsUI(2);
      triggerBulletShot(2);
      window.GameAudio?.play('dramatic', { volume: 0.4, delay: 350 });
      window.GameAudio?.synth('success', { delay: 700 });
      if (artStatusText) artStatusText.textContent = '💥 2/2 Accurate Shots! Friend Saved!';
      if (!currentUser.cooldown_until) {
        currentUser.cooldown_until = new Date(Date.now() + 2 * 3600 * 1000)
          .toISOString()
          .replace('T', ' ')
          .slice(0, 19);
      }
      // Populate result screen with final metrics
      resultIcon.textContent = '🏆';
      resultTitle.textContent = '2 / 2 Accurate Shots!';
      resultMessage.textContent =
        'Friend saved! Accuracy: ' + resDiff.textContent + '. Starting final scene...';
      nextActionBtn.querySelector('span').textContent = 'Next Scene';
      showGameStage(stateResult);
      if (winTransitionTimer) clearTimeout(winTransitionTimer);
      winTransitionTimer = setTimeout(() => {
        winTransitionTimer = null;
        playTransitionVideo('/video_before_ending.mp4', () => {
          playFriendSavedCutscene();
        });
      }, 2000);
      return;
    }

    if (isHit) {
      // Hit 1/2: fire bullet at Target 1 -> prompt for 2nd hit
      updateHitsUI(1);
      triggerBulletShot(1);
      window.GameAudio?.synth('success', { delay: 700 });
      if (artStatusText) artStatusText.textContent = '🎯 1/2 Target Hit!';
      resultIcon.textContent = '🎯';
      resultTitle.textContent = 'Bullseye! (1 / 2)';
      resultMessage.textContent =
        'First target hit! Land one more accurate shot (≤ 1.00s) to advance to Level 2.';
      nextActionBtn.querySelector('span').textContent = 'Second Shot';
      showGameStage(stateResult);
      return;
    }

    // Miss
    window.GameAudio?.synth('fail');
    if (window.GameAudio) window.GameAudio.play('ricochet', { volume: 0.48, delay: 220 });
    if (artStatusText) artStatusText.textContent = 'Missed! Try a new target';
    resultIcon.textContent = '💨';
    resultTitle.textContent = 'Error exceeded 1.00 second!';
    resultMessage.textContent =
      'You missed the target — a new number will appear next.';
    nextActionBtn.querySelector('span').textContent = 'Continue (New Target)';
    showGameStage(stateResult);
  });

  function stopCampfireCanvas() {
    if (campfireRaf) {
      cancelAnimationFrame(campfireRaf);
      campfireRaf = null;
    }
    if (campfireCanvas) {
      const ctx = campfireCanvas.getContext('2d');
      ctx.clearRect(0, 0, campfireCanvas.width, campfireCanvas.height);
    }
  }

  function startCampfireCanvas() {
    if (!campfireCanvas) return;
    stopCampfireCanvas();
    const ctx = campfireCanvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      const rect = campfireCanvas.getBoundingClientRect();
      campfireCanvas.width = Math.max(1, Math.round(rect.width * dpr));
      campfireCanvas.height = Math.max(1, Math.round(rect.height * dpr));
    };
    resize();

    const embers = Array.from({ length: 28 }, () => ({
      x: 0.45 + Math.random() * 0.1,
      y: 0.72 + Math.random() * 0.12,
      vy: 0.0012 + Math.random() * 0.0018,
      drift: Math.random() * Math.PI * 2,
      size: 1.5 + Math.random() * 2.5,
      alpha: Math.random(),
    }));

    const stars = Array.from({ length: 18 }, () => ({
      x: Math.random(),
      y: 0.04 + Math.random() * 0.28,
      phase: Math.random() * Math.PI * 2,
      speed: 0.02 + Math.random() * 0.03,
      size: 1 + Math.random() * 1.4,
    }));

    const windWisps = Array.from({ length: 5 }, (_, idx) => ({
      x: (idx * 0.25) - 0.1,
      y: 0.34 + Math.random() * 0.48,
      len: 0.16 + Math.random() * 0.14,
      speed: 0.0026 + Math.random() * 0.0018,
      alpha: 0.07 + Math.random() * 0.06,
      phase: Math.random() * Math.PI * 2,
      amp: 6 + Math.random() * 8,
    }));

    const dustMotes = Array.from({ length: 24 }, () => ({
      x: Math.random(),
      y: 0.28 + Math.random() * 0.65,
      vx: 0.0015 + Math.random() * 0.0022,
      vy: (Math.random() - 0.5) * 0.0004,
      size: 0.8 + Math.random() * 1.4,
      alpha: 0.18 + Math.random() * 0.32,
    }));

    let shootingStar = null;
    let frame = 0;

    const render = () => {
      frame += 1;
      const w = campfireCanvas.width;
      const h = campfireCanvas.height;
      ctx.clearRect(0, 0, w, h);

      // Soft warm firelight flicker on campfire & both frogs
      const flicker = 0.85 + Math.sin(frame * 0.13) * 0.08 + Math.sin(frame * 0.27) * 0.07;
      const fireGrad = ctx.createRadialGradient(w * 0.5, h * 0.78, 0, w * 0.5, h * 0.76, w * 0.36);
      fireGrad.addColorStop(0, `rgba(255, 190, 90, ${0.22 * flicker})`);
      fireGrad.addColorStop(0.5, `rgba(249, 115, 22, ${0.1 * flicker})`);
      fireGrad.addColorStop(1, 'rgba(249, 115, 22, 0)');
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = fireGrad;
      ctx.fillRect(0, 0, w, h);

      // Twinkling stars
      stars.forEach((s) => {
        s.phase += s.speed;
        const a = 0.25 + (Math.sin(s.phase) + 1) * 0.37;
        ctx.fillStyle = `rgba(255, 248, 220, ${a})`;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.size * dpr, 0, Math.PI * 2);
        ctx.fill();
      });

      // Occasional shooting star
      if (!shootingStar && frame % 260 === 60) {
        shootingStar = { x: 0.12 * w, y: 0.08 * h, vx: 6 * dpr, vy: 2.3 * dpr, life: 1 };
      }
      if (shootingStar) {
        ctx.strokeStyle = `rgba(254, 243, 199, ${shootingStar.life})`;
        ctx.lineWidth = 1.8 * dpr;
        ctx.beginPath();
        ctx.moveTo(shootingStar.x, shootingStar.y);
        ctx.lineTo(shootingStar.x - 28 * dpr, shootingStar.y - 11 * dpr);
        ctx.stroke();
        shootingStar.x += shootingStar.vx;
        shootingStar.y += shootingStar.vy;
        shootingStar.life -= 0.035;
        if (shootingStar.life <= 0) shootingStar = null;
      }

      // Smooth multi-wave desert wind ribbons & drifting sand motes
      windWisps.forEach((ww) => {
        ww.x += ww.speed;
        ww.phase += 0.035;
        if (ww.x - ww.len > 1.1) {
          ww.x = -0.15;
          ww.y = 0.32 + Math.random() * 0.5;
        }
        const xEnd = ww.x * w;
        const xStart = (ww.x - ww.len) * w;
        const yBase = ww.y * h;
        const grad = ctx.createLinearGradient(xStart, yBase, xEnd, yBase);
        grad.addColorStop(0, 'rgba(226, 232, 240, 0)');
        grad.addColorStop(0.4, `rgba(241, 245, 249, ${ww.alpha})`);
        grad.addColorStop(0.75, `rgba(253, 230, 138, ${ww.alpha * 0.7})`);
        grad.addColorStop(1, 'rgba(226, 232, 240, 0)');

        ctx.strokeStyle = grad;
        ctx.lineWidth = 2.2 * dpr;
        ctx.lineCap = 'round';
        ctx.beginPath();
        const steps = 14;
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const px = xStart + (xEnd - xStart) * t;
          const py = yBase + Math.sin(t * Math.PI * 2 + ww.phase) * ww.amp * dpr;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      });

      dustMotes.forEach((dm) => {
        dm.x += dm.vx;
        dm.y += dm.vy + Math.sin(frame * 0.04 + dm.x * 8) * 0.0003;
        if (dm.x > 1.05) {
          dm.x = -0.05;
          dm.y = 0.28 + Math.random() * 0.65;
        }
        ctx.fillStyle = `rgba(254, 243, 199, ${dm.alpha})`;
        ctx.beginPath();
        ctx.arc(dm.x * w, dm.y * h, dm.size * dpr, 0, Math.PI * 2);
        ctx.fill();
      });

      // Rising glowing embers pushed slightly by the breeze
      embers.forEach((e) => {
        e.y -= e.vy;
        e.x += 0.00045;
        e.drift += 0.04;
        const px = (e.x + Math.sin(e.drift) * 0.018) * w;
        const py = e.y * h;
        const lifeAlpha = Math.max(0, Math.min(1, (e.y - 0.32) * 2.5));
        if (e.y < 0.3) {
          e.x = 0.45 + Math.random() * 0.1;
          e.y = 0.78 + Math.random() * 0.06;
        }
        ctx.fillStyle = `rgba(253, 210, 90, ${lifeAlpha * 0.85})`;
        ctx.beginPath();
        ctx.arc(px, py, e.size * dpr, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.globalCompositeOperation = 'source-over';
      campfireRaf = requestAnimationFrame(render);
    };

    campfireRaf = requestAnimationFrame(render);
  }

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
    syncMusicState(false);
  }

  function playTransitionVideo(videoSrc, onDone) {
    stopCutscene();
    syncMusicState(true);
    if (bgMusic) bgMusic.volume = 0.03;
    window.GameAudio?.synth('transition');

    onVideoFinishCallback = onDone;
    if (artStatusText) artStatusText.textContent = '🎬 Video Episode';
    showGameStage(stateVideo);

    if (!sceneVideo) {
      if (onDone) onDone();
      return;
    }

    sceneVideo.src = videoSrc;
    sceneVideo.classList.remove('hidden');
    sceneVideo.muted = false;
    sceneVideo.play().catch(() => {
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

  if (skipVideoBtn) {
    skipVideoBtn.addEventListener('click', () => {
      const cb = onVideoFinishCallback;
      stopSceneVideo();
      if (cb) cb();
    });
  }

  function stopCutscene() {
    if (window.GameAudio) {
      window.GameAudio.stopEffects();
      window.GameAudio.stopLoop('campfire');
      window.GameAudio.stopLoop('crickets');
      window.GameAudio.stopLoop('wind');
    }
    cutsceneTimers.forEach((id) => clearTimeout(id));
    cutsceneTimers = [];
    stopCampfireCanvas();
    stopSceneVideo();
    switchMusicTrack('/sound/soundtrack.mp3');
    if (dynamicArtCard) dynamicArtCard.classList.remove('cutscene-active');
    if (artSpeechOverlay) artSpeechOverlay.classList.add('hidden');
    if (cutsceneEnv3) cutsceneEnv3.classList.remove('active');
    if (frogSpotlight) frogSpotlight.classList.remove('active');
    if (playerSpotlight) playerSpotlight.classList.remove('active');
  }

  function playFriendSavedCutscene() {
    stopCutscene();
    if (window.GameAudio) {
      window.GameAudio.play('saloonDoor', { volume: 0.22 });
      window.GameAudio.loop('campfire', 0.24);
      window.GameAudio.loop('crickets', 0.12);
      window.GameAudio.loop('wind', 0.09);
      window.GameAudio.synth('levelComplete');
      cutsceneTimers.push(setTimeout(() => window.GameAudio.play('footsteps', { volume: 0.35, maxMs: 1800 }), 2200));
      cutsceneTimers.push(setTimeout(() => window.GameAudio.play('horse', { volume: 0.3 }), 9500));
    }
    switchMusicTrack('/sound/dialogue_music.mp3');
    showGameStage(stateStory);

    if (dynamicArtCard) dynamicArtCard.classList.add('cutscene-active');
    if (artSpeechOverlay) artSpeechOverlay.classList.remove('hidden');

    const beats = [
      {
        speaker: 'friend',
        name: 'Friend',
        text: '"Whoa! Split-second shot — that target was flying straight at me!"',
        delay: 0,
      },
      {
        speaker: 'hero',
        name: 'You',
        text: '"My reflexes never fail! I never leave a friend in trouble."',
        delay: 3400,
      },
      {
        speaker: 'friend',
        name: 'Friend',
        text: '"Your quick draw saved my life! You are a true master!"',
        delay: 6800,
      },
    ];

    csDialogueText.textContent = '';
    csSpeakerName.textContent = '...';
    csDots.forEach((d, idx) => d.classList.toggle('active', idx === 0));

    beats.forEach((beat, index) => {
      const t = setTimeout(() => {
        if (cutsceneEnv3) {
          const showEnv3 = index >= 1;
          cutsceneEnv3.classList.toggle('active', showEnv3);
          if (showEnv3 && !campfireRaf) {
            startCampfireCanvas();
          }
        }

        if (artSpeechBubble) {
          artSpeechBubble.classList.remove('from-hero', 'from-friend');
          void artSpeechBubble.offsetWidth;
          artSpeechBubble.classList.add(beat.speaker === 'hero' ? 'from-hero' : 'from-friend');
        }
        if (frogSpotlight) frogSpotlight.classList.toggle('active', index === 0 && beat.speaker === 'friend');
        if (playerSpotlight) playerSpotlight.classList.toggle('active', index === 0 && beat.speaker === 'hero');
        csSpeakerName.textContent = beat.speaker === 'friend' ? '🐸 Friend Frog' : '🔫 You';
        csDots.forEach((d, idx) => d.classList.toggle('active', idx === index));

        csDialogueText.textContent = '';
        let charIdx = 0;
        const typeTimer = setInterval(() => {
          charIdx += 1;
          csDialogueText.textContent = beat.text.slice(0, charIdx);
          if (charIdx >= beat.text.length) {
            clearInterval(typeTimer);
          }
        }, 25);
        cutsceneTimers.push(typeTimer);
      }, beat.delay);
      cutsceneTimers.push(t);
    });
  }

  if (finishStoryBtn) {
    finishStoryBtn.addEventListener('click', () => {
      stopCutscene();
      window.GameAudio?.play('holster', { volume: 0.25 });
      window.GameAudio?.synth('horseHooves', { delay: 700 });
      checkAndRenderCooldown();
    });
  }

  nextActionBtn.addEventListener('click', () => {
    window.GameAudio?.stopEffects();
    window.GameAudio?.play('reload', { volume: 0.32 });
    if (lastRoundWon) {
      if (winTransitionTimer) {
        clearTimeout(winTransitionTimer);
        winTransitionTimer = null;
      }
      playTransitionVideo('/video_before_ending.mp4', () => {
        playFriendSavedCutscene();
      });
      return;
    }
    const proceed = () => {
      const nextSec = pickDifferentTargetSec(currentTargetSec);
      initPrompt(nextSec);
    };
    // After a miss, the next attempt is a natural pause: an interstitial may play first
    // (frequency-capped by ads.js). Wins go straight on.
    if (window.Ads && window.Ads.showInterstitialAd({ onDone: proceed })) return;
    proceed();
  });

  // Rewarded ad on the cooldown screen: shortens the 2-hour wait by 35 minutes per ad
  const cooldownAdBtn = document.getElementById('cooldownAdBtn');
  const cooldownAdStatus = document.getElementById('cooldownAdStatus');

  function showCooldownAdStatus(message) {
    if (!cooldownAdStatus) return;
    cooldownAdStatus.textContent = message;
    cooldownAdStatus.classList.remove('hidden');
  }

  if (cooldownAdBtn && window.Ads) {
    cooldownAdBtn.addEventListener('click', async () => {
      // Ask the server for a token first, so no ad plays if the reward would be refused
      let data;
      try {
        data = await api('/api/ads/reward-start', { method: 'POST' });
      } catch (err) {
        showCooldownAdStatus(err.message);
        return;
      }
      const adToken = data.ad_token;
      const started = window.Ads.showRewardedAd({
        title: 'Shorten Cooldown',
        text: 'Watch a 15-second ad to unlock your next game 30 minutes early. Up to 2 times per cooldown.',
        onReward: async () => {
          try {
            const claim = await api('/api/ads/reward-claim', {
              method: 'POST',
              body: JSON.stringify({ ad_token: adToken }),
            });
            currentUser.cooldown_until = claim.cooldown_until;
            showCooldownAdStatus(
              claim.ads_left > 0
                ? `✅ Cooldown reduced by 30 minutes! ${claim.ads_left} ad(s) left.`
                : '✅ Cooldown reduced by 30 minutes! Ad limit reached for this cooldown.'
            );
            if (claim.ads_left <= 0) cooldownAdBtn.classList.add('hidden');
            // If the reduced wait has already ended, go straight back to play
            if (!checkAndRenderCooldown()) initPrompt(level1.initialTargetSec);
          } catch (err) {
            showCooldownAdStatus(err.message);
          }
        },
      });
      if (!started) showCooldownAdStatus('Ad is currently unavailable.');
    });
  }

  async function loadProfileAndLeaderboard() {
    if (!token) return;
    try {
      const [meData, lbData] = await Promise.all([
        api('/api/me'),
        api('/api/leaderboard'),
      ]);

      currentUser = meData.user;
      profileEmail.textContent = meData.user.email;
      profilePaidBadge.textContent = meData.user.has_paid
        ? `$1.00 Paid (${meData.user.paid_platform || 'web'})`
        : 'Unpaid ($1.00)';

      statBest.textContent =
        meData.stats.best_diff_ms !== null
          ? `±${formatSec(meData.stats.best_diff_ms)}`
          : '—';
      statTotal.textContent = String(meData.stats.total_attempts);
      statWins.textContent = String(meData.stats.wins);

      if (meData.recentAttempts.length === 0) {
        recentList.innerHTML = '<p class="muted-small">No attempts yet.</p>';
      } else {
        recentList.innerHTML = meData.recentAttempts
          .map(
            (a) => `
          <div class="recent-row">
            <span>Target: <strong>${(a.target_ms / 1000).toFixed(0)}s</strong> → ${formatSec(a.actual_ms)}</span>
            <span class="${a.is_win ? 'recent-win' : 'recent-miss'}">
              ±${formatSec(a.diff_ms)} ${a.is_win ? '✓' : ''}
            </span>
          </div>`
          )
          .join('');
      }

      if (lbData.leaderboard.length === 0) {
        leaderboardBody.innerHTML =
          '<tr><td colspan="5" class="muted-small center">No results yet.</td></tr>';
      } else {
        leaderboardBody.innerHTML = lbData.leaderboard
          .map((row) => {
            const isMe = currentUser && row.user_id === currentUser.id;
            return `
            <tr class="${isMe ? 'lb-row-me' : ''}">
              <td><strong>#${row.rank}</strong></td>
              <td>${row.display_email} ${isMe ? '(You)' : ''}</td>
              <td>${(row.target_ms / 1000).toFixed(0)}s</td>
              <td>${formatSec(row.actual_ms)}</td>
              <td><strong>±${formatSec(row.diff_ms)}</strong></td>
            </tr>`;
          })
          .join('');
      }
    } catch (err) {
      console.error(err);
    }
  }

  function renderAppState() {
    if (!token || !currentUser) {
      mainNav.classList.add('hidden');
      showOnlySection(authSection);
      return;
    }

    mainNav.classList.remove('hidden');
    navGameBtn.classList.add('active');
    navProfileBtn.classList.remove('active');

    if (!currentUser.has_paid) {
      showOnlySection(paywallSection);
      return;
    }

    showOnlySection(gameWorkspace);
    if (!checkAndRenderCooldown()) {
      initPrompt(level1.initialTargetSec);
    }
  }

  async function bootstrap() {
    const params = new URLSearchParams(window.location.search);
    if (params.get('preview') === 'video') {
      mainNav.classList.remove('hidden');
      showOnlySection(gameWorkspace);
      playTransitionVideo('/video_before_ending.mp4', () => {
        playFriendSavedCutscene();
      });
      return;
    }
    if (params.get('preview') === 'cutscene') {
      mainNav.classList.remove('hidden');
      showOnlySection(gameWorkspace);
      playFriendSavedCutscene();
      return;
    }

    if (!token) {
      renderAppState();
      return;
    }
    try {
      const meData = await api('/api/me');
      currentUser = meData.user;
    } catch (_) {
      token = null;
      localStorage.removeItem(TOKEN_KEY);
    }
    renderAppState();
  }

  bootstrap();
})();
