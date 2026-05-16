const router = require('express').Router();
const User = require('../models/User');
const clerkAuth = require('../middleware/clerkAuth');

router.post('/sync', clerkAuth, async (req, res, next) => {
  try {
    const { userId } = req.auth;
    const user = await User.findOneAndUpdate(
      { clerkUserId: userId },
      { clerkUserId: userId },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
