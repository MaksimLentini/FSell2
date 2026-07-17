const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const path = require('path');
const db = require('./utils/db');

const app = express();
const PORT = process.env.PORT || 3000;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.use(
  session({
    secret: process.env.SESSION_SECRET || 'trade-hub-demo-secret',
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 1000 * 60 * 60 * 24 * 7 }
  })
);

// Флеш-сообщения без доп. зависимости
app.use((req, res, next) => {
  res.locals.flash = req.session.flash || null;
  delete req.session.flash;
  req.flash = (type, message) => {
    req.session.flash = { type, message };
  };
  next();
});

// Текущий пользователь во всех шаблонах
app.use((req, res, next) => {
  res.locals.currentUser = req.session.userId ? db.getUserById(req.session.userId) : null;
  next();
});

// Лента "последних сделок" для тикера в шапке
app.use((req, res, next) => {
  const offers = db.getOffers();
  const games = Object.fromEntries(db.getGames().map((g) => [g.id, g]));
  const shuffled = [...offers].sort(() => Math.random() - 0.5).slice(0, 14);
  res.locals.tickerItems = shuffled.map((o) => ({
    buyer: 'Игрок' + (1000 + Math.floor(Math.random() * 8999)),
    title: o.title,
    price: o.price,
    game: games[o.gameId] ? games[o.gameId].name : ''
  }));
  next();
});

function requireAuth(req, res, next) {
  if (!req.session.userId) {
    req.flash('error', 'Войдите в аккаунт, чтобы выполнить это действие');
    return res.redirect('/login');
  }
  next();
}

// ---------- Главная ----------
app.get('/', (req, res) => {
  const games = db.getGames();
  const offers = db.getOffers();
  const gamesWithCount = games.map((g) => ({
    ...g,
    count: offers.filter((o) => o.gameId === g.id).length
  }));
  const trending = [...offers].sort((a, b) => b.seller.deals - a.seller.deals).slice(0, 8);
  res.render('index', { games: gamesWithCount, trending });
});

// ---------- Поиск ----------
app.get('/search', (req, res) => {
  const q = (req.query.q || '').trim().toLowerCase();
  const games = db.getGames();
  const offers = db.getOffers();
  const matchedGames = q ? games.filter((g) => g.name.toLowerCase().includes(q)) : [];
  const matchedOffers = q ? offers.filter((o) => o.title.toLowerCase().includes(q)) : [];
  res.render('search', { q, matchedGames, matchedOffers, gameLookup: Object.fromEntries(games.map(g => [g.id, g])) });
});

// ---------- Страница игры ----------
app.get('/game/:id', (req, res) => {
  const game = db.getGameById(req.params.id);
  if (!game) return res.status(404).render('404');
  let offers = db.getOffersByGame(game.id);

  const category = req.query.category || 'Все';
  if (category !== 'Все') offers = offers.filter((o) => o.category === category);

  const sort = req.query.sort || 'popular';
  if (sort === 'price_asc') offers = [...offers].sort((a, b) => a.price - b.price);
  else if (sort === 'price_desc') offers = [...offers].sort((a, b) => b.price - a.price);
  else offers = [...offers].sort((a, b) => b.seller.deals - a.seller.deals);

  res.render('game', { game, offers, category, sort });
});

// ---------- Карточка лота ----------
app.get('/offer/:id', (req, res) => {
  const offer = db.getOfferById(req.params.id);
  if (!offer) return res.status(404).render('404');
  const game = db.getGameById(offer.gameId);
  const related = db.getOffersByGame(offer.gameId).filter((o) => o.id !== offer.id).slice(0, 4);
  res.render('offer', { offer, game, related });
});

app.post('/offer/:id/buy', requireAuth, (req, res) => {
  const offers = db.getOffers();
  const offer = offers.find((o) => o.id === Number(req.params.id));
  if (!offer) return res.status(404).render('404');

  if (offer.seller.username === res.locals.currentUser.username) {
    req.flash('error', 'Нельзя купить собственный лот');
    return res.redirect(`/offer/${offer.id}`);
  }
  if (offer.amount < 1) {
    req.flash('error', 'Лот закончился');
    return res.redirect(`/offer/${offer.id}`);
  }

  offer.amount -= 1;
  db.saveOffers(offers);
  req.flash(
    'success',
    `Демо-покупка оформлена! В реальном сервисе здесь был бы защищённый платёж и передача товара от продавца ${offer.seller.username}.`
  );
  res.redirect(`/offer/${offer.id}`);
});

// ---------- Создание лота ----------
app.get('/sell', requireAuth, (req, res) => {
  res.render('sell', { games: db.getGames() });
});

app.post('/sell', requireAuth, (req, res) => {
  const { gameId, category, title, description, price, amount } = req.body;
  if (!gameId || !category || !title || !price) {
    req.flash('error', 'Заполните все обязательные поля');
    return res.redirect('/sell');
  }
  const newOffer = db.addOffer({
    gameId,
    category,
    title,
    description: description || title,
    price: Math.max(1, parseInt(price, 10) || 1),
    currency: '₽',
    amount: Math.max(1, parseInt(amount, 10) || 1),
    rarity: 'rare',
    seller: {
      username: res.locals.currentUser.username,
      deals: 0,
      ratingPct: 100,
      online: true
    }
  });
  req.flash('success', 'Лот успешно опубликован');
  res.redirect(`/offer/${newOffer.id}`);
});

// ---------- Профиль ----------
app.get('/profile', requireAuth, (req, res) => {
  const myOffers = db.getOffers().filter((o) => o.seller.username === res.locals.currentUser.username);
  res.render('profile', { myOffers });
});

// ---------- Регистрация ----------
app.get('/register', (req, res) => res.render('register'));

app.post('/register', (req, res) => {
  const { username, password, confirmPassword } = req.body;
  if (!username || !password) {
    req.flash('error', 'Заполните все поля');
    return res.redirect('/register');
  }
  if (password !== confirmPassword) {
    req.flash('error', 'Пароли не совпадают');
    return res.redirect('/register');
  }
  if (password.length < 6) {
    req.flash('error', 'Пароль должен быть не короче 6 символов');
    return res.redirect('/register');
  }
  if (db.getUserByUsername(username)) {
    req.flash('error', 'Такой логин уже занят');
    return res.redirect('/register');
  }
  const passwordHash = bcrypt.hashSync(password, 10);
  const user = db.addUser({ username, passwordHash, createdAt: new Date().toISOString() });
  req.session.userId = user.id;
  req.flash('success', `Добро пожаловать, ${username}!`);
  res.redirect('/');
});

// ---------- Вход ----------
app.get('/login', (req, res) => res.render('login'));

app.post('/login', (req, res) => {
  const { username, password } = req.body;
  const user = db.getUserByUsername(username || '');
  if (!user || !bcrypt.compareSync(password || '', user.passwordHash)) {
    req.flash('error', 'Неверный логин или пароль');
    return res.redirect('/login');
  }
  req.session.userId = user.id;
  req.flash('success', `С возвращением, ${user.username}!`);
  res.redirect('/');
});

app.post('/logout', (req, res) => {
  req.session.destroy(() => res.redirect('/'));
});

app.use((req, res) => res.status(404).render('404'));

app.listen(PORT, () => {
  console.log(`Trade Hub запущен на порту ${PORT}`);
});
