const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '../data');
const paths = {
  games: path.join(DATA_DIR, 'games.json'),
  offers: path.join(DATA_DIR, 'offers.json'),
  users: path.join(DATA_DIR, 'users.json')
};

function readJSON(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf-8'));
  } catch (e) {
    return [];
  }
}

function writeJSON(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2), 'utf-8');
}

if (!fs.existsSync(paths.users)) writeJSON(paths.users, []);

module.exports = {
  getGames: () => readJSON(paths.games),
  getGameById: (id) => readJSON(paths.games).find((g) => g.id === id),

  getOffers: () => readJSON(paths.offers),
  getOfferById: (id) => readJSON(paths.offers).find((o) => o.id === Number(id)),
  getOffersByGame: (gameId) => readJSON(paths.offers).filter((o) => o.gameId === gameId),
  saveOffers: (offers) => writeJSON(paths.offers, offers),
  addOffer: (offer) => {
    const offers = readJSON(paths.offers);
    const nextId = offers.length ? Math.max(...offers.map((o) => o.id)) + 1 : 1;
    const newOffer = { id: nextId, ...offer };
    offers.unshift(newOffer);
    writeJSON(paths.offers, offers);
    return newOffer;
  },

  getUsers: () => readJSON(paths.users),
  getUserByUsername: (username) =>
    readJSON(paths.users).find((u) => u.username.toLowerCase() === username.toLowerCase()),
  getUserById: (id) => readJSON(paths.users).find((u) => u.id === id),
  addUser: (user) => {
    const users = readJSON(paths.users);
    const nextId = users.length ? Math.max(...users.map((u) => u.id)) + 1 : 1;
    const newUser = { id: nextId, ...user };
    users.push(newUser);
    writeJSON(paths.users, users);
    return newUser;
  }
};
