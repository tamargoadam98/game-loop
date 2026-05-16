const { Schema, model } = require('mongoose');

const userSchema = new Schema({
  clerkUserId: { type: String, unique: true, required: true },
  created_at: { type: Date, default: Date.now },
});

module.exports = model('User', userSchema);
