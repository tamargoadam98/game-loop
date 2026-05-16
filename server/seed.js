require('dotenv').config();
const mongoose = require('mongoose');
const Game = require('./src/models/Game');

const games = [
  {
    title: 'HexGL',
    description: 'A futuristic high-speed racing game built on HTML5, inspired by F-Zero and Wipeout.',
    genre_tags: ['racing', 'action', 'futuristic'],
    iframe_url: 'https://hexgl.bkcore.com/',
    developer_name: 'Thibaut Despoulain',
    thumbnail_url: '',
  },
  {
    title: '2048',
    description: 'Join the numbers and get to the 2048 tile. Simple rules, endless depth.',
    genre_tags: ['puzzle', 'strategy', 'casual'],
    iframe_url: 'https://gabrielecirulli.github.io/2048/',
    developer_name: 'Gabriele Cirulli',
    thumbnail_url: '',
  },
  {
    title: 'Hextris',
    description: 'A fast-paced puzzle game inspired by Tetris, played on a hexagonal grid.',
    genre_tags: ['puzzle', 'arcade', 'casual'],
    iframe_url: 'https://hextris.io/',
    developer_name: 'Logan Engstrom',
    thumbnail_url: '',
  },
  {
    title: 'Underrun',
    description: 'A twin-stick shooter that fits in 13KB — built for js13kGames.',
    genre_tags: ['shooter', 'action', 'arcade'],
    iframe_url: 'https://phoboslab.org/underrun/',
    developer_name: 'Dominic Szablewski',
    thumbnail_url: '',
  },
  {
    title: 'JavaScript Asteroids',
    description: 'A faithful HTML5 canvas remake of the classic Asteroids arcade game.',
    genre_tags: ['arcade', 'shooter', 'retro'],
    iframe_url: 'https://jakesgordon.github.io/javascript-asteroids/',
    developer_name: 'Jake Gordon',
    thumbnail_url: '',
  },
  {
    title: 'Pac-Man',
    description: 'A Pac-Man recreation built with vanilla JavaScript and HTML5 canvas.',
    genre_tags: ['arcade', 'retro', 'casual'],
    iframe_url: 'https://pacman.platzh1rsch.ch/',
    developer_name: 'platzh1rsch',
    thumbnail_url: '',
  },
  {
    title: 'Snakisms',
    description: 'Snake with philosophical twists. Each level plays by different rules.',
    genre_tags: ['puzzle', 'arcade', 'experimental'],
    iframe_url: 'https://pippinbarr.com/snakisms/',
    developer_name: 'Pippin Barr',
    thumbnail_url: '',
  },
  {
    title: 'Good Boy',
    description: 'A tiny narrative game about a dog. Made in 13KB for js13kGames.',
    genre_tags: ['narrative', 'casual', 'minimalist'],
    iframe_url: 'https://js13kgames.com/entries/2022/good-boy/',
    developer_name: 'js13kGames Community',
    thumbnail_url: '',
  },
];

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
