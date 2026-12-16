// Scoring rules mirrored from public/game.js (timePoints and its constants).
// Keep both in step: the server uses them to reject scores that no flight could reach.
const BIOME_SECONDS = 20;
const BONUS_INTERVAL = 10;
const BONUS_POINTS = 5;

// Points earned by time alone: each second pays the rate of the biome it was flown in.
function timePoints(seconds) {
  const completed = Math.floor(seconds / BIOME_SECONDS);
  const progress = seconds % BIOME_SECONDS;
  const earned = BIOME_SECONDS * completed * (completed + 1) / 2 + progress * (completed + 1);
  return earned + BONUS_POINTS * Math.floor(seconds / BONUS_INTERVAL);
}

// Fish, near misses, gates and escapes add to the time points. A fish is worth at most 15
// and appears about once a second at the fastest, so 20 points per second covers every extra.
const EXTRAS_PER_SECOND = 20;
const EXTRAS_HEADROOM = 30;

function maxScore(age) {
  return Math.floor(timePoints(Math.floor(age)) + EXTRAS_PER_SECOND * age + EXTRAS_HEADROOM);
}

module.exports = { timePoints, maxScore };
