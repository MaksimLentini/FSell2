// Разовый скрипт генерации демо-лотов. Результат сохраняется в data/offers.json
const fs = require('fs');
const path = require('path');

const games = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/games.json'), 'utf-8'));

const sellers = [
  { username: 'ShadowTrade', ratingDeals: 1284, ratingPct: 99 },
  { username: 'GoldenMerchant', ratingDeals: 542, ratingPct: 97 },
  { username: 'PixelBazaar', ratingDeals: 3021, ratingPct: 100 },
  { username: 'NightSeller', ratingDeals: 87, ratingPct: 93 },
  { username: 'RaidBoss_Shop', ratingDeals: 219, ratingPct: 98 },
  { username: 'FrostMarket', ratingDeals: 1509, ratingPct: 99 },
  { username: 'QuickLoot', ratingDeals: 44, ratingPct: 89 },
  { username: 'VeteranDealer', ratingDeals: 6210, ratingPct: 100 },
  { username: 'CryptKeeper', ratingDeals: 356, ratingPct: 96 },
  { username: 'SunriseGoods', ratingDeals: 128, ratingPct: 94 }
];

const rarities = ['common', 'rare', 'epic', 'legendary'];

const titleTemplates = {
  'Скины': ['Набор скинов {n} шт, StatTrak', 'Редкий скин коллекции {n}', 'Скин-кейс x{n} без наклеек'],
  'Аккаунты': ['Аккаунт {n} lvl, полный доступ, почта в комплекте', 'Старый аккаунт, {n} игр в библиотеке', 'Аккаунт с редкими предметами, {n}+ часов'],
  'Буст ранга': ['Буст ранга до Global Elite, {n} побед', 'Прокачка ранга, {n} игр в команде', 'Буст MMR +{n}00'],
  'Предметы': ['Сет предметов уровня {n}', 'Арканы и редкие предметы x{n}', 'Инвентарь с {n} предметами'],
  'Буст MMR': ['Буст MMR на {n}00 очков', 'Калибровка + {n} побед подряд'],
  'Примогемы': ['{n}00 примогемов моментально', 'Пакет примогемов {n}0к + подписка'],
  'Прокачка': ['Прокачка приключений до {n} ранга', 'Прохождение подземелий x{n}'],
  'Игровая валюта': ['{n}00к игровой валюты, без банов', 'Стартовый капитал {n}0 млн'],
  'Голда': ['{n}00 голды, быстрая доставка', 'Голд-фарм {n}к за сутки'],
  'Буст рейтинга': ['Буст рейтинга PvP до {n}00', 'Прохождение рейдов на {n} персонажах'],
  'В-баксы': ['{n}00 В-баксов, официально', 'В-баксы + баттл-пасс сезона'],
  'Донат серверов': ['Донат-привилегия VIP на {n} мес', 'Игровые ресурсы x{n}'],
  'Постройки': ['Готовая постройка, {n} часов работы', 'Мир с {n} биомами под ключ'],
  'Robux': ['{n}00 Robux моментально', 'Robux пакет {n}к с бонусом'],
  'Игровые предметы': ['Редкий предмет уровня {n}', 'Набор предметов x{n}'],
  'UC': ['{n}00 UC без верификации', 'UC пакет {n}к + скин'],
  'Гемы': ['{n}00 гемов быстро', 'Гемы + скины бойцов x{n}'],
  'Игровые предметы ': ['Предметы редкие x{n}']
};

function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function randInt(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }

let offers = [];
let id = 1;

games.forEach((game) => {
  game.categories.forEach((cat) => {
    const count = randInt(3, 5);
    for (let i = 0; i < count; i++) {
      const templates = titleTemplates[cat] || ['Лот {n}'];
      const n = randInt(1, 9);
      const title = pick(templates).replace('{n}', n);
      const seller = pick(sellers);
      const rarity = pick(rarities);
      const basePrice = { common: 150, rare: 600, epic: 2200, legendary: 7500 }[rarity];
      const price = basePrice + randInt(-basePrice * 0.3, basePrice * 0.8);
      offers.push({
        id: id++,
        gameId: game.id,
        category: cat,
        title,
        description: `Продажа: ${title.toLowerCase()}. Игра: ${game.name}. Быстрая передача после оплаты, поддержка 24/7, гарантия ${randInt(1, 30)} дней.`,
        price: Math.max(49, Math.round(price / 10) * 10),
        currency: '₽',
        amount: randInt(1, 50),
        rarity,
        seller: {
          username: seller.username,
          deals: seller.ratingDeals,
          ratingPct: seller.ratingPct,
          online: Math.random() > 0.4
        }
      });
    }
  });
});

fs.writeFileSync(path.join(__dirname, '../data/offers.json'), JSON.stringify(offers, null, 2), 'utf-8');
console.log(`Сгенерировано лотов: ${offers.length}`);
