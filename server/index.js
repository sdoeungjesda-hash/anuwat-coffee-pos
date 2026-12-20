import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { INITIAL_MENU_ITEMS, DEFAULT_SETTINGS } from '../src/data/menuData.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.join(__dirname, '..', 'pos.db');
const db = new DatabaseSync(DB_PATH);

// Initialize SQLite tables
db.exec(`
  CREATE TABLE IF NOT EXISTS menu_items (
    id TEXT PRIMARY KEY,
    categoryId TEXT NOT NULL,
    name TEXT NOT NULL,
    price INTEGER NOT NULL,
    image TEXT NOT NULL,
    available INTEGER NOT NULL DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    orderNumber TEXT NOT NULL,
    queueNumber INTEGER NOT NULL DEFAULT 1,
    orderType TEXT NOT NULL DEFAULT 'takeaway',
    tableLabel TEXT DEFAULT '',
    staffName TEXT DEFAULT 'Cashier',
    itemsJson TEXT NOT NULL,
    subtotal INTEGER NOT NULL,
    discountAmount INTEGER NOT NULL DEFAULT 0,
    discountLabel TEXT DEFAULT '',
    total INTEGER NOT NULL,
    paymentMethod TEXT NOT NULL,
    cashReceivedRiel INTEGER NOT NULL,
    changeRiel INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'pending',
    shiftId TEXT DEFAULT '',
    createdAt TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS shifts (
    id TEXT PRIMARY KEY,
    staffName TEXT NOT NULL,
    openingCash INTEGER NOT NULL DEFAULT 0,
    closingCash INTEGER DEFAULT NULL,
    status TEXT NOT NULL DEFAULT 'open',
    note TEXT DEFAULT '',
    openedAt TEXT NOT NULL,
    closedAt TEXT DEFAULT NULL
  );

  CREATE TABLE IF NOT EXISTS ingredients (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    unit TEXT NOT NULL,
    stock REAL NOT NULL DEFAULT 0,
    minStock REAL NOT NULL DEFAULT 10
  );

  CREATE TABLE IF NOT EXISTS expenses (
    id TEXT PRIMARY KEY,
    date TEXT NOT NULL,
    category TEXT NOT NULL,
    title TEXT NOT NULL,
    amountRiel INTEGER NOT NULL,
    paymentMethod TEXT NOT NULL DEFAULT 'cash',
    note TEXT DEFAULT '',
    staffName TEXT DEFAULT 'Owner',
    createdAt TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    valueJson TEXT NOT NULL
  );
`);

const INITIAL_INGREDIENTS = [
  { id: 'ing-cup', name: 'កែវប្លាស្ទិក + គម្រប + ទុយោ', unit: 'កែវ', stock: 300, minStock: 50 },
  { id: 'ing-coffee', name: 'គ្រាប់កាហ្វេ (Coffee Beans)', unit: 'g', stock: 5000, minStock: 1000 },
  { id: 'ing-milk', name: 'ទឹកដោះគោស្រស់ (Fresh Milk)', unit: 'ml', stock: 12000, minStock: 2000 },
  { id: 'ing-cond', name: 'ទឹកដោះគោខាប់ (Condensed Milk)', unit: 'g', stock: 6000, minStock: 1000 },
  { id: 'ing-tea', name: 'ស្លឹកតែក្រហម / បៃតង', unit: 'g', stock: 3000, minStock: 500 },
  { id: 'ing-matcha', name: 'ម្សៅម៉ាឆា (Matcha Powder)', unit: 'g', stock: 1500, minStock: 300 },
  { id: 'ing-pearl', name: 'គុជខ្មៅ (Tapioca Pearls)', unit: 'g', stock: 4000, minStock: 800 },
  { id: 'ing-passion', name: 'ទឹកផាសិនស្រស់ (Passion Fruit)', unit: 'ml', stock: 5000, minStock: 1000 },
];

// Seed menu_items if empty
const menuCount = db.prepare('SELECT COUNT(*) AS cnt FROM menu_items').get().cnt;
if (menuCount === 0) {
  const insertMenu = db.prepare(
    'INSERT INTO menu_items (id, categoryId, name, price, image, available) VALUES (?, ?, ?, ?, ?, ?)'
  );
  for (const item of INITIAL_MENU_ITEMS) {
    insertMenu.run(item.id, item.categoryId, item.name, item.price, item.image, item.available ? 1 : 0);
  }
}

// Seed ingredients if empty
const ingCount = db.prepare('SELECT COUNT(*) AS cnt FROM ingredients').get().cnt;
if (ingCount === 0) {
  const insertIng = db.prepare(
    'INSERT INTO ingredients (id, name, unit, stock, minStock) VALUES (?, ?, ?, ?, ?)'
  );
  for (const ing of INITIAL_INGREDIENTS) {
    insertIng.run(ing.id, ing.name, ing.unit, ing.stock, ing.minStock);
  }
}

// Seed settings if empty
const settingsRow = db.prepare("SELECT valueJson FROM settings WHERE key = 'app'").get();
if (!settingsRow) {
  db.prepare("INSERT INTO settings (key, valueJson) VALUES ('app', ?)").run(
    JSON.stringify(DEFAULT_SETTINGS)
  );
}

function getAllMenu() {
  return db
    .prepare('SELECT id, categoryId, name, price, image, available FROM menu_items')
    .all()
    .map((r) => ({ ...r, available: Boolean(r.available) }));
}

function getAllOrders() {
  return db
    .prepare('SELECT * FROM orders ORDER BY createdAt DESC LIMIT 500')
    .all()
    .map((r) => ({ ...r, items: JSON.parse(r.itemsJson) }));
}

function getAllExpenses() {
  return db.prepare('SELECT * FROM expenses ORDER BY createdAt DESC LIMIT 500').all();
}

function getAllShifts() {
  return db.prepare('SELECT * FROM shifts ORDER BY openedAt DESC LIMIT 50').all();
}

function getAllIngredients() {
  return db.prepare('SELECT * FROM ingredients ORDER BY name ASC').all();
}

function getSettings() {
  const row = db.prepare("SELECT valueJson FROM settings WHERE key = 'app'").get();
  return row ? JSON.parse(row.valueJson) : DEFAULT_SETTINGS;
}

const app = express();
app.use(express.json({ limit: '10mb' }));

// Bootstrap all data
app.get('/api/bootstrap', (_req, res) => {
  res.json({
    menuItems: getAllMenu(),
    orders: getAllOrders(),
    expenses: getAllExpenses(),
    shifts: getAllShifts(),
    ingredients: getAllIngredients(),
    settings: getSettings(),
  });
});

// Expenses
app.get('/api/expenses', (_req, res) => {
  res.json(getAllExpenses());
});

app.post('/api/expenses', (req, res) => {
  const ex = req.body;
  db.prepare(`
    INSERT INTO expenses (id, date, category, title, amountRiel, paymentMethod, note, staffName, createdAt)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    ex.id,
    ex.date || String(ex.createdAt).slice(0, 10),
    ex.category || 'ផ្សេងៗ',
    ex.title || '',
    Number(ex.amountRiel) || 0,
    ex.paymentMethod || 'cash',
    ex.note || '',
    ex.staffName || 'Owner',
    ex.createdAt || new Date().toISOString()
  );
  res.status(201).json({ ok: true, expense: ex });
});

app.delete('/api/expenses/:id', (req, res) => {
  db.prepare('DELETE FROM expenses WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

// Orders
app.get('/api/orders', (_req, res) => {
  res.json(getAllOrders());
});

app.post('/api/orders', (req, res) => {
  const o = req.body;
  const todayPrefix = o.createdAt.slice(0, 10);
  const todayCount = db
    .prepare('SELECT COUNT(*) AS cnt FROM orders WHERE createdAt LIKE ?')
    .get(`${todayPrefix}%`).cnt;
  const queueNumber = todayCount + 1;

  db.prepare(`
    INSERT INTO orders (
      id, orderNumber, queueNumber, orderType, tableLabel, staffName,
      itemsJson, subtotal, discountAmount, discountLabel, total,
      paymentMethod, cashReceivedRiel, changeRiel, status, shiftId, createdAt
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    o.id,
    o.orderNumber,
    queueNumber,
    o.orderType || 'takeaway',
    o.tableLabel || '',
    o.staffName || 'Cashier',
    JSON.stringify(o.items),
    o.subtotal,
    o.discountAmount || 0,
    o.discountLabel || '',
    o.total,
    o.paymentMethod,
    o.cashReceivedRiel,
    o.changeRiel || 0,
    o.status || 'pending',
    o.shiftId || '',
    o.createdAt
  );

  // Auto-deduct cups and key ingredients based on items sold
  let totalCups = 0;
  let coffeeCups = 0;
  let matchaCups = 0;
  let passionCups = 0;
  let teaCups = 0;
  let pearlGrams = 0;

  for (const entry of o.items) {
    const qty = entry.qty || 1;
    totalCups += qty;
    const cat = entry.item?.categoryId;
    if (cat === 'coffee') coffeeCups += qty;
    if (cat === 'matcha') matchaCups += qty;
    if (cat === 'passion') passionCups += qty;
    if (cat === 'milktea' || cat === 'pearl' || cat === 'lemon') teaCups += qty;
    if (cat === 'pearl') pearlGrams += qty * 40;
    if (Array.isArray(entry.toppings) && entry.toppings.some((t) => t.id === 'pearl')) {
      pearlGrams += qty * 40;
    }
  }

  const deduct = db.prepare('UPDATE ingredients SET stock = MAX(0, stock - ?) WHERE id = ?');
  if (totalCups > 0) deduct.run(totalCups, 'ing-cup');
  if (coffeeCups > 0) {
    deduct.run(coffeeCups * 18, 'ing-coffee');
    deduct.run(coffeeCups * 40, 'ing-cond');
  }
  if (matchaCups > 0) {
    deduct.run(matchaCups * 8, 'ing-matcha');
    deduct.run(matchaCups * 120, 'ing-milk');
  }
  if (passionCups > 0) deduct.run(passionCups * 60, 'ing-passion');
  if (teaCups > 0) deduct.run(teaCups * 10, 'ing-tea');
  if (pearlGrams > 0) deduct.run(pearlGrams, 'ing-pearl');

  res.status(201).json({
    order: { ...o, queueNumber },
    ingredients: getAllIngredients(),
  });
});

app.patch('/api/orders/:id/status', (req, res) => {
  const { status } = req.body;
  db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, req.params.id);
  res.json({ ok: true });
});

app.delete('/api/orders/:id', (req, res) => {
  db.prepare('DELETE FROM orders WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

// Menu
app.post('/api/menu', (req, res) => {
  const m = req.body;
  db.prepare(
    'INSERT INTO menu_items (id, categoryId, name, price, image, available) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(m.id, m.categoryId, m.name, m.price, m.image, m.available ? 1 : 0);
  res.status(201).json(getAllMenu());
});

app.patch('/api/menu/:id', (req, res) => {
  const patch = req.body;
  const existing = db.prepare('SELECT * FROM menu_items WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Not found' });
  db.prepare(
    'UPDATE menu_items SET categoryId = ?, name = ?, price = ?, image = ?, available = ? WHERE id = ?'
  ).run(
    patch.categoryId ?? existing.categoryId,
    patch.name ?? existing.name,
    patch.price ?? existing.price,
    patch.image ?? existing.image,
    patch.available !== undefined ? (patch.available ? 1 : 0) : existing.available,
    req.params.id
  );
  res.json(getAllMenu());
});

app.delete('/api/menu/:id', (req, res) => {
  db.prepare('DELETE FROM menu_items WHERE id = ?').run(req.params.id);
  res.json(getAllMenu());
});

app.post('/api/menu/reset', (_req, res) => {
  db.prepare('DELETE FROM menu_items').run();
  const insertMenu = db.prepare(
    'INSERT INTO menu_items (id, categoryId, name, price, image, available) VALUES (?, ?, ?, ?, ?, ?)'
  );
  for (const item of INITIAL_MENU_ITEMS) {
    insertMenu.run(item.id, item.categoryId, item.name, item.price, item.image, item.available ? 1 : 0);
  }
  res.json(getAllMenu());
});

// Shifts
app.post('/api/shifts/open', (req, res) => {
  const { staffName, openingCash } = req.body;
  const shift = {
    id: `shift-${Date.now()}`,
    staffName: staffName || 'Cashier',
    openingCash: Number(openingCash) || 0,
    closingCash: null,
    status: 'open',
    note: '',
    openedAt: new Date().toISOString(),
    closedAt: null,
  };
  db.prepare(
    'INSERT INTO shifts (id, staffName, openingCash, status, openedAt) VALUES (?, ?, ?, ?, ?)'
  ).run(shift.id, shift.staffName, shift.openingCash, 'open', shift.openedAt);
  res.status(201).json(getAllShifts());
});

app.post('/api/shifts/:id/close', (req, res) => {
  const { closingCash, note } = req.body;
  db.prepare(
    "UPDATE shifts SET closingCash = ?, note = ?, status = 'closed', closedAt = ? WHERE id = ?"
  ).run(Number(closingCash) || 0, note || '', new Date().toISOString(), req.params.id);
  res.json(getAllShifts());
});

// Ingredients
app.post('/api/ingredients', (req, res) => {
  const ing = req.body;
  db.prepare(
    'INSERT INTO ingredients (id, name, unit, stock, minStock) VALUES (?, ?, ?, ?, ?)'
  ).run(ing.id, ing.name, ing.unit, Number(ing.stock) || 0, Number(ing.minStock) || 10);
  res.status(201).json(getAllIngredients());
});

app.patch('/api/ingredients/:id', (req, res) => {
  const { stock, minStock, name, unit } = req.body;
  const existing = db.prepare('SELECT * FROM ingredients WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Not found' });
  db.prepare(
    'UPDATE ingredients SET name = ?, unit = ?, stock = ?, minStock = ? WHERE id = ?'
  ).run(
    name ?? existing.name,
    unit ?? existing.unit,
    stock !== undefined ? Number(stock) : existing.stock,
    minStock !== undefined ? Number(minStock) : existing.minStock,
    req.params.id
  );
  res.json(getAllIngredients());
});

app.delete('/api/ingredients/:id', (req, res) => {
  db.prepare('DELETE FROM ingredients WHERE id = ?').run(req.params.id);
  res.json(getAllIngredients());
});

// Settings
app.put('/api/settings', (req, res) => {
  db.prepare("INSERT OR REPLACE INTO settings (key, valueJson) VALUES ('app', ?)").run(
    JSON.stringify(req.body)
  );
  res.json(req.body);
});

// Serve built frontend in production
const DIST_DIR = path.join(__dirname, '..', 'dist');
app.use(express.static(DIST_DIR));

const PORT = process.env.PORT || 3001;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Anuwat Coffee POS API running on http://localhost:${PORT}`);
});
