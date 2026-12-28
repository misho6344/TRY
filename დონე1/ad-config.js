// Cooldown-ad rules, shared by the game server and the admin panel.
module.exports = {
  AD_COOLDOWN_CUT_MS: 30 * 60 * 1000, // how much one ad shortens the wait
  AD_WINDOW_MS: 10 * 60 * 1000, // ads can only be started in the first 10 minutes of a cooldown
  AD_MAX_PER_COOLDOWN: 2,
};
