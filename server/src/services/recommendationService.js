const Game = require('../models/Game');

/**
 * Returns games for the feed.
 * STUB: returns a random sample. Replace this function body to add real recommendations.
 * The route and its API contract do not need to change.
 *
 * @param {string|null} userId  Clerk user ID (null for unauthenticated)
 * @param {number} limit        Number of games to return
 */
async function getRecommendations(userId, limit = 10) {
  const count = await Game.countDocuments();
  if (count === 0) return [];
  const sampleSize = Math.min(limit, count);
  return Game.aggregate([{ $sample: { size: sampleSize } }]);
}

module.exports = { getRecommendations };
