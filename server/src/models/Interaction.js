const { Schema, model, Types } = require('mongoose');

const interactionSchema = new Schema({
  user_id: { type: Types.ObjectId, ref: 'User', required: true },
  game_id: { type: Types.ObjectId, ref: 'Game', required: true },
  type: { type: String, enum: ['like', 'dislike', 'impression'], required: true },
  dwell_time: Number,
  timestamp: { type: Date, default: Date.now },
});

module.exports = model('Interaction', interactionSchema);
