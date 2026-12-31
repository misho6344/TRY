# Game Audio

All shared game audio files live in this folder, and both levels serve them at `/sound/<filename>`.

## Music
- `soundtrack.mp3` — Main background soundtrack for both levels.
- `dialogue_music.mp3` — Used for dialogue and cutscene scenes.

## Sound Effects Management
- Sounds without dedicated audio files (buttons, timer ticks, heartbeat, saloon ambience, hooves, keeper dive, crossbar, laugh, etc.) are synthesized in the `SYNTH` section of `audio-manager.js`.
- `audio-manager.js` — Shared audio manager handling one-shot SFX, ambient loops, and master mute.
- Level 1: Western effects — revolver cock/gunshot/ricochet/impact/reload; campfire, crickets, and desert wind in the campfire dialogue scene.
- Level 2: Soccer kick, ball bounce, goal net, crowd ambience/cheers, referee whistle, mud splash, frog croaks, and win/loss cues.

Both web servers serve this folder at `/sound`.
