const router = require('express').Router();
const Game = require('../models/Game');

router.get('/', async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, parseInt(req.query.limit) || 10);
    const skip = (page - 1) * limit;
    const data = await Game.find().skip(skip).limit(limit).lean();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const game = await Game.findById(req.params.id).lean();
    if (!game) {
      const err = new Error('Game not found');
      err.status = 404;
      return next(err);
    }
    res.json({ success: true, data: game });
  } catch (err) {
    if (err.name === 'CastError') {
      const castErr = new Error('Invalid game ID');
      castErr.status = 400;
      return next(castErr);
    }
    next(err);
  }
});

module.exports = router;
