require('dotenv').config();
const mongoose = require('mongoose');
const Game = require('./src/models/Game');
const { games } = require('./src/seedData');

async function seed() {
  await mongoose.connect(process.env.MONGODB_URI);
  await Game.deleteMany({});
  const inserted = await Game.insertMany(games);
  console.log(`Seeded ${inserted.length} games.`);
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
