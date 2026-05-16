const Game = require('./models/Game');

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
    title: 'Pac-Man',
    description: 'A Pac-Man recreation built with vanilla JavaScript and HTML5 canvas.',
    genre_tags: ['arcade', 'retro', 'casual'],
    iframe_url: 'https://pacman.platzh1rsch.ch/',
    developer_name: 'platzh1rsch',
    thumbnail_url: '',
  },
];

async function seedIfEmpty() {
  const count = await Game.countDocuments();
  if (count > 0) return;
  const inserted = await Game.insertMany(games);
  console.log(`Seeded ${inserted.length} games.`);
}

module.exports = { games, seedIfEmpty };
