/**
 * Level configuration.
 * Currently only Level 1 is active; add Level 2, 3, etc. here later!
 */
window.GAME_LEVELS = [
  {
    level: 1,
    name: 'ლეველ 1 — ბრმა ტაიმერი',
    initialTargetSec: 10,
    // Changed numbers when the player misses (1 to 20 seconds)
    retryTargetsSec: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20],
    // Exactness tolerance in milliseconds (<= 1.00s max to advance to Level 2)
    toleranceMs: 1000,
  },
];
