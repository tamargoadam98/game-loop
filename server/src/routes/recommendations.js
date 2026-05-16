const router = require('express').Router();
const { getAuth } = require('@clerk/express');
const { getRecommendations } = require('../services/recommendationService');

router.get('/', async (req, res, next) => {
  try {
    const { userId } = getAuth(req);
    const limit = Math.min(50, parseInt(req.query.limit) || 10);
    const data = await getRecommendations(userId, limit);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
