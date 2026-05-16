const { Schema, model } = require('mongoose');

const gameSchema = new Schema({
  title: { type: String, required: true },
  description: String,
  genre_tags: [String],
  iframe_url: { type: String, required: true },
  steam_url: String,
  thumbnail_url: String,
  developer_name: String,
  is_video: { type: Boolean, default: false },
  created_at: { type: Date, default: Date.now },
});

module.exports = model('Game', gameSchema);
