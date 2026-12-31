# TRY Game — Sound Design Audit & Improvement Plan

**Source:** review of `sound/audio-manager.js`, `sound/`, `დონე1/public/app.js`, `დონე2/app.js`, `sound/README.md` + web research on reaction-time / reflex game audio (CHI 2026 immediate-feedback paper, WiredReflex cue design, hit-feedback outcome matrices, MDN/web.dev Web Audio guidance).

## What research says good reaction-time game audio does

| Principle | Detail |
|---|---|
| Immediate input acknowledgement | Play a click/tick on button press within ~100 ms (Nielsen "instant" limit). Immediate audio feedback speeds adaptation to input latency (CHI 2026). |
| Cue lands on contact frame | Impact/gunshot sound must coincide with the visual impact, not arrive late. Late sound reads as a different event. |
| Distinct outcome sounds | Hit vs miss vs critical vs blocked vs kill each need unique, readable timbres. Miss should NOT use a harsh "fail" sting for a normal miss (just swing/air). |
| Rising = good, falling = bad | Success cues rise in pitch; failure cues fall/dissonant. Players learn the sound language without thinking. |
| Pitch variation on repeats | Randomise pitch ±5% per hit; identical rapid samples sound like a "machine-gun rattle" and feel cheap. |
| Concurrency control | Limit simultaneous same-sound playback (stop oldest) so rapid fire stays readable. |
| Music leaves room for cues | Duck background music under important SFX; never bury cues under music (low masking). |
| Never sound-alone | Every gameplay-relevant sound must also be communicated visually (accessibility; muted players). |
| Web Audio API timing | Schedule on `AudioContext.currentTime` with `latencyHint: 'interactive'` for sub-100 ms click-to-speaker. HTML `Audio` elements are too imprecise for frame-0 contact. |
| Silence has a job | Don't layer every action; protect quiet moments for contrast. |

## What your game already has (inventory)

**Files (34 SFX + 2 music):** gunshot, cock, ricochet, impact, whoosh, reload, holster, dramatic, campfire, crickets, wind, saloonDoor, horse, footsteps, ballKick, ballBounce(x2), goalNet, crowdAmbience, crowdCheer, whistle, mudSplash, frogCroak(x2), applause, fanfare, gameOver, boing, landGrass, running, keeperDive, save, crossbar, laugh; `soundtrack.mp3`, `dialogue_music.mp3`.

**Manager (`sound/audio-manager.js`):**
- HTML `Audio` elements per SFX (not Web Audio API), clip trimming via `CLIPS.[from,length]`, `setTimeout`-based delay.
- `synth()`/`tone()`/`noise()` via Web Audio API for generated cues (click, hover, gameStart, levelComplete, transition, countdown, tick, heartbeat, impact, success, horseHooves, saloonAmbience, keeperDive, save, crossbar, laugh).
- `loop()` for ambience; `stopEffects()`/`stopSynthLoop()` cleanup; master `setMuted()`.
- Click/hover on all buttons EXCEPT `confirmStartBtn` and `stopTimerBtn` (excluded in `OWN_CUE`).

**Usage in gameplay:**
- L1: cock→confirmStart, gunshot→stopTimer, whoosh, ricochet→miss, impact/triggerBulletShot→hit, dramatic→2/2 win, heartbeat→2nd shot tension, saloonAmbience→cooldown, saloonDoor/horse/footsteps/campfire/crickets/wind→cutscene.
- L2: ballKick→stopTimer, goalNet/crowdCheer→goal, ballBounce/mudSplash/crossbar→miss, whistle/gameOver/laugh→match lost, crowdAmbience→mission bg, keeperDive→mission3, frogCroak→miss bubble, fanfare/applause→victory.

## Gap analysis — problems vs. best practice

1. **No immediate click on the two critical gameplay buttons.** `confirmStartBtn`/`stopTimerBtn` are excluded from the synth `click` (`OWN_CUE`). The stop-button press is THE reaction-critical input; research says it should acknowledge within 100 ms. Currently it has no press sound at all.
2. **HTML `Audio` timing is imprecise.** Gunshot/impact can't be guaranteed to land on the visual impact frame; on some browsers latency exceeds 100 ms. Research recommends Web Audio API scheduled on `currentTime` with `latencyHint: 'interactive'`.
3. **No pitch variation on repeated SFX.** Rapid ricochets/gunshots will stack identically → "machine-gun rattle" cheap feel. No ±5% pitch randomisation.
4. **No concurrency limiting.** Rapid repeated sounds stack uncontrolled instead of stopping the oldest.
5. **Music masks cues.** `bgMusic` plays at fixed 0.13 during gameplay with no ducking when gunshot/impact/critical SFX fire. Low-masking principle violated.
6. **No success/failure pitch contour on result screens.** `success` synth rises (good) but the miss/result screens have no distinct falling-pitch stinger to reinforce fail vs pass.
7. **Sound carries some info without visual backup.** Running-state tension uses `heartbeat` only on the 2nd shot; the first shot has no audio tension cue. (Audio is secondary here since timer is hidden visually — acceptable, but first-shot tension is missing.)
8. **No per-category volume.** Only master mute; no music/SFX split. Research suggests master + music + effects controls.
9. **`whoosh` source is 5+ minutes clipped to 0.8 s** — wastes decode bandwidth (minor).
10. **`stopEffects()` doesn't stop loops.** Loops live in a separate `loops` Map; easy to leave a loop running across stage changes (mitigated by explicit `stopLoop` calls in `stopCutscene`, but fragile).

## Prioritised improvements (implementation order)

1. ✅ Add immediate synth `click` on `confirmStartBtn` and `stopTimerBtn` press (removed from `OWN_CUE`, now `OWN_CUE = []`).
2. ⬜ Migrate critical one-shot SFX (gunshot, impact, ballKick, goalNet, whistle) to Web Audio API scheduled playback for sub-100 ms, frame-0 contact timing.
3. ✅ Add ±5% pitch randomisation on repeated SFX via Web Audio `playbackRate` (`PITCH_VAR = 0.05` in `play()`).
4. ✅ Add concurrency cap (max 4 simultaneous one-shots, stop oldest; `SFX_MAX = 4` in `play()`).
5. ✅ Duck `bgMusic` when important gameplay SFX fire; restore after (`MUSIC_DUCK = 0.3`, `IMPORTANT_SFX` set).
6. ✅ Add falling-pitch fail stinger on miss/result (`SYNTH.fail`, sawtooth 261→130 Hz); keep rising `success` on hit.
7. ✅ Add subtle first-shot tension audio (non-countable soft sine drone) during hidden-timer running state (`SYNTH.tension`, `LOOP_GAP_MS.tension`).
8. ✅ Add music/SFX volume controls (`setMasterVolume`, `setMusicVolume`, `setSfxVolume`, exposed on `window.GameAudio`).
9. ⬜ Trim `whoosh` source or pre-trim the file instead of clipping at runtime (minor, not done).
10. ✅ Make `stopEffects()` also stop active loops (clears `loops` Map).

## Validation plan (browser, manual)

- Press confirm/stop: hear immediate click ≤100 ms.
- Stop timer: gunshot aligns with visual impact burst (no audible lag).
- Rapidly click stop/miss repeatedly: ricochets don't rattle; pitch varies slightly; oldest stops when cap hit.
- During gameplay, music dips under gunshot/impact then returns.
- Miss result: falling-pitch fail stinger plays; hit: rising success.
- Mute toggle silences everything; music-only and sfx-only controls work.
- Play on headphones and on laptop speakers: cues remain distinguishable.

## Out of scope (future levels)

Levels 3–5 audio from `გეგმა.txt` (soup buzzer, cactus, safe) — not yet implemented; apply the same principles when added.
