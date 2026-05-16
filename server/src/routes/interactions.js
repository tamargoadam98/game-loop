const router = require('express').Router();
const Interaction = require('../models/Interaction');
const User = require('../models/User');
const clerkAuth = require('../middleware/clerkAuth');

async function getUserId(clerkUserId) {
  const user = await User.findOne({ clerkUserId });
  if (!user) throw Object.assign(new Error('User not synced'), { status: 400 });
  return user._id;
}

router.post('/like', clerkAuth, async (req, res, next) => {
  try {
    const user_id = await getUserId(req.auth.userId);
    const interaction = await Interaction.create({
      user_id,
      game_id: req.body.game_id,
      type: 'like',
    });
    res.status(201).json({ success: true, data: interaction });
  } catch (err) {
    next(err);
  }
});

router.post('/dislike', clerkAuth, async (req, res, next) => {
  try {
    const user_id = await getUserId(req.auth.userId);
    const interaction = await Interaction.create({
      user_id,
      game_id: req.body.game_id,
      type: 'dislike',
    });
    res.status(201).json({ success: true, data: interaction });
  } catch (err) {
    next(err);
  }
});

router.post('/impression', clerkAuth, async (req, res, next) => {
  try {
    const user_id = await getUserId(req.auth.userId);
    const interaction = await Interaction.create({
      user_id,
      game_id: req.body.game_id,
      type: 'impression',
      dwell_time: req.body.dwell_time,
    });
    res.status(201).json({ success: true, data: interaction });
  } catch (err) {
    next(err);
  }
});

router.get('/liked-games', clerkAuth, async (req, res, next) => {
  try {
    const user = await User.findOne({ clerkUserId: req.auth.userId });
    if (!user) return res.json({ success: true, data: [] });

    const interactions = await Interaction.find({
      user_id: user._id,
      type: 'like',
    })
      .sort({ timestamp: -1 })
      .populate('game_id')
      .lean();

    const data = interactions.map((i) => i.game_id).filter(Boolean);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
