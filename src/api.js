// ─── EatOver Cafe POS – API layer ────────────────────────────────
// window.api  → Electron IPC bridge (highest priority, used in desktop app)
// liveApi     → Java Spring backend via CRA proxy (browser/mobile)
// mockApi     → in-memory fallback when backend unreachable
// offlineQueue→ IndexedDB queue when network is down (syncs when back online)
// ─────────────────────────────────────────────────────────────────

import { queueOrder, syncPendingOrders, getPendingCount } from './offlineQueue';

const BASE = process.env.REACT_APP_API_BASE || '/RestuarantBilling/apis';

// POS service-account credentials.
// In production: move to env variable or backend-issued token.
const POS_CRED = { username: 'admin', password: 'Wow#Admin_2026!kitchen' };

// ─── Session management ────────────────────────────────────────────
let _sessionReady = false;
let _loginPromise = null;

function doLogin() {
  if (_loginPromise) return _loginPromise;
  _loginPromise = fetch(`${BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(POS_CRED),
    credentials: 'include',
  }).then(r => {
    _loginPromise = null;
    _sessionReady = r.ok;
    return r.ok;
  }).catch(() => {
    _loginPromise = null;
    _sessionReady = false;
    return false;
  });
  return _loginPromise;
}

// Eagerly establish session on module load so it's ready before first order
doLogin();

// ─── Generic HTTP helper with auto-login retry ─────────────────────
async function req(method, path, body) {
  const opts = { method, credentials: 'include', headers: {} };
  if (body !== undefined) {
    opts.headers['Content-Type'] = 'application/json';
    opts.body = JSON.stringify(body);
  }

  // Ensure session before any mutating call
  const isMutation = method !== 'GET' && method !== 'HEAD';
  if (isMutation && !_sessionReady) {
    await doLogin();
  }

  let r = await fetch(`${BASE}${path}`, opts);

  // On 401, re-login once and retry
  if (r.status === 401) {
    _sessionReady = false;
    const ok = await doLogin();
    if (!ok) throw new Error('Authentication failed – check POS credentials');
    r = await fetch(`${BASE}${path}`, opts);
  }

  if (!r.ok) {
    let errMsg = `${r.status} ${path}`;
    try { const j = await r.clone().json(); if (j.error) errMsg = j.error; } catch (_) {}
    throw new Error(errMsg);
  }
  return r.json();
}

const jget  = (path)       => req('GET',    path);
const jpost = (path, body) => req('POST',   path, body);
const jput  = (path, body) => req('PUT',    path, body);
const jdel  = (path)       => req('DELETE', path);

// ─── Deleted-order persistence (survives refresh, cleared on new session) ──
const DELETED_KEY = 'eatover_deleted_orders';
function getDeletedIds() {
  try { return new Set(JSON.parse(localStorage.getItem(DELETED_KEY) || '[]')); }
  catch (_) { return new Set(); }
}
function addDeletedId(id) {
  const s = getDeletedIds(); s.add(id);
  try { localStorage.setItem(DELETED_KEY, JSON.stringify([...s])); } catch (_) {}
}

// ─── Seed data (in-memory fallback menu) ──────────────────────────
const seedCategories = [
  { id: 1, name: 'Burgers' },
  { id: 2, name: 'Shawarma' },
  { id: 3, name: 'Wraps' },
  { id: 4, name: 'Sandwiches' },
  { id: 5, name: 'French Fries' },
  { id: 6, name: 'Crispy Chicken' },
  { id: 7, name: 'Cold Drinks' },
  { id: 8, name: 'Deals' },
  { id: 9, name: 'Extras' },
];

const seedItems = [
  // ── Burgers ──────────────────────────────────────────────
  { id: 1,  name: 'Zinger Burger',              price: 280, category_id: 1, available: 1, emoji: '🍔' },
  { id: 2,  name: 'Special Zinger Burger',      price: 380, category_id: 1, available: 1, emoji: '🍔' },
  { id: 3,  name: 'Patty Burger',               price: 230, category_id: 1, available: 1, emoji: '🍔' },
  { id: 4,  name: 'Double Patty Burger',        price: 399, category_id: 1, available: 1, emoji: '🍔' },
  { id: 5,  name: 'Mighty Burger',              price: 480, category_id: 1, available: 1, emoji: '🍔' },

  // ── Shawarma ─────────────────────────────────────────────
  { id: 6,  name: 'Chicken Shawarma',           price: 150, category_id: 2, available: 1, emoji: '🌯' },
  { id: 7,  name: 'Zinger Shawarma',            price: 220, category_id: 2, available: 1, emoji: '🌯' },
  { id: 8,  name: 'Zinger Paratha Roll',        price: 280, category_id: 2, available: 1, emoji: '🫔' },

  // ── Wraps ─────────────────────────────────────────────────
  { id: 9,  name: 'Zinger Wrap',                price: 330, category_id: 3, available: 1, emoji: '🌮' },
  { id: 10, name: 'Double Wrap',                price: 550, category_id: 3, available: 1, emoji: '🌮' },
  { id: 11, name: 'Nuggets Wrap',               price: 350, category_id: 3, available: 1, emoji: '🌮' },
  { id: 12, name: 'EatOver Special Wrap',       price: 380, category_id: 3, available: 1, emoji: '🌮' },

  // ── Sandwiches ────────────────────────────────────────────
  { id: 13, name: 'Tikka Sandwich',             price: 180, category_id: 4, available: 1, emoji: '🥪' },
  { id: 14, name: 'Zinger Sandwich',            price: 280, category_id: 4, available: 1, emoji: '🥪' },
  { id: 15, name: 'Club Sandwich',              price: 330, category_id: 4, available: 1, emoji: '🥪' },

  // ── French Fries ──────────────────────────────────────────
  { id: 16, name: 'Plain / Masala / Ketchup Fries', price: 150, category_id: 5, available: 1, emoji: '🍟' },
  { id: 17, name: 'Peri-Peri / Barbeque Fries',     price: 250, category_id: 5, available: 1, emoji: '🍟' },
  { id: 18, name: 'Chicken Zinger Loaded Fries',    price: 350, category_id: 5, available: 1, emoji: '🍟' },

  // ── Crispy Chicken ────────────────────────────────────────
  { id: 19, name: 'Crispy Chicken Wings 5-Pcs',     price: 230, category_id: 6, available: 1, emoji: '🍗' },
  { id: 20, name: 'Crispy Chicken Wings 10-Pcs',    price: 460, category_id: 6, available: 1, emoji: '🍗' },
  { id: 21, name: 'Crispy Chicken Nuggets 5-Pcs',   price: 200, category_id: 6, available: 1, emoji: '🍗' },
  { id: 22, name: 'Crispy Chicken Nuggets 10-Pcs',  price: 400, category_id: 6, available: 1, emoji: '🍗' },
  { id: 23, name: 'Crispy Chicken Leg (Per Piece)',  price: 160, category_id: 6, available: 1, emoji: '🍗' },

  // ── Cold Drinks ───────────────────────────────────────────
  { id: 24, name: 'Lemonade',                   price: 99,  category_id: 7, available: 1, emoji: '🍋' },
  { id: 25, name: 'Mint Margarita',             price: 149, category_id: 7, available: 1, emoji: '🍵' },
  { id: 26, name: 'Blue Berry',                 price: 120, category_id: 7, available: 1, emoji: '🫐' },
  { id: 27, name: 'Strawberry Mojito',          price: 120, category_id: 7, available: 1, emoji: '🍓' },
  { id: 28, name: 'Blue Lagoon',                price: 120, category_id: 7, available: 1, emoji: '💙' },

  // ── Deals ─────────────────────────────────────────────────
  // Burger + Fries + Drink combos — common cafe deal structure
  { id: 29, name: 'Deal 1 – Zinger Burger + Fries + Drink',          price: 499, category_id: 8, available: 1, emoji: '🎁' },
  { id: 30, name: 'Deal 2 – Special Zinger + Fries + Drink',         price: 599, category_id: 8, available: 1, emoji: '🎁' },
  { id: 31, name: 'Deal 3 – Mighty Burger + Loaded Fries + Drink',   price: 749, category_id: 8, available: 1, emoji: '🎁' },
  { id: 32, name: 'Deal 4 – Zinger Wrap + Fries + Drink',            price: 549, category_id: 8, available: 1, emoji: '🎁' },
  { id: 33, name: 'Deal 5 – 2x Zinger Burger + 2x Drinks',          price: 849, category_id: 8, available: 1, emoji: '🎁' },
  { id: 34, name: 'Deal 6 – Family (4 Zinger Burgers + 4 Drinks)',   price: 1499, category_id: 8, available: 1, emoji: '🎁' },
  { id: 35, name: 'Deal 7 – Shawarma + Fries + Drink',               price: 379, category_id: 8, available: 1, emoji: '🎁' },
  { id: 36, name: 'Deal 8 – Nuggets 5-Pcs + Fries + Drink',          price: 449, category_id: 8, available: 1, emoji: '🎁' },

  // ── Extras ───────────────────────────────────────────────
  // Add-ons commonly sold in fast-food cafes
  { id: 37, name: 'Cheese Slice (Add-on)',       price: 50,  category_id: 9, available: 1, emoji: '🧀' },
  { id: 38, name: 'Extra Sauce',                 price: 30,  category_id: 9, available: 1, emoji: '🫙' },
  { id: 39, name: 'Mineral Water (500ml)',       price: 60,  category_id: 9, available: 1, emoji: '💧' },
  { id: 40, name: 'Tea / Chai',                  price: 60,  category_id: 9, available: 1, emoji: '☕' },
  { id: 41, name: 'Garlic Bread',                price: 120, category_id: 9, available: 1, emoji: '🫓' },
  { id: 42, name: 'Coleslaw (Side)',             price: 80,  category_id: 9, available: 1, emoji: '🥗' },
];
const store = {
  categories: seedCategories.map(c => ({ ...c, created_at: new Date().toISOString() })),
  items:      seedItems.map(i => ({ ...i, image_path: null, created_at: new Date().toISOString() })),
  customers: [], orders: [], order_items: [],
  _id: { categories: 9, items: 29, customers: 1, orders: 1, order_items: 1 },
};
function nextId(table) { return store._id[table]++; }

// ─── Helper: map Java Menu → POS item ─────────────────────────────
function javaMenuToItem(dish, categories) {
  const cat = categories.find(c => c.id === dish.food_type_id);
  return {
    id: dish.id,
    name: dish.dish_name,
    price: dish.price,
    category_id: dish.food_type_id,
    category_name: cat ? cat.name : null,
    image_path: dish.image_path || null,
    emoji: '🍽️',
    available: dish.is_available ? 1 : 0,
    created_at: new Date().toISOString(),
  };
}

function javaCatToCategory(ft) {
  return { id: ft.id, name: ft.food_type_name, created_at: new Date().toISOString() };
}

// ─── Live backend API ──────────────────────────────────────────────
const liveApi = {
  getCategories: async () => {
    const data = await jget('/foodType');
    return data.map(javaCatToCategory).sort((a, b) => a.name.localeCompare(b.name));
  },

  addCategory: async (name) => {
    try {
      const r = await jpost('/foodType/create', { food_type_name: name });
      return r.error ? { success: false, error: r.error } : { success: true, id: r.id };
    } catch (e) {
      return { success: false, error: String(e) };
    }
  },

  deleteCategory: async (id) => {
    try { await jdel(`/foodType/${id}`); return { success: true }; }
    catch (e) { return { success: false, error: String(e) }; }
  },

  getItems: async () => {
    const [items, cats] = await Promise.all([jget('/menu'), jget('/foodType')]);
    const categories = cats.map(javaCatToCategory);
    return items.map(d => javaMenuToItem(d, categories))
      .sort((a, b) => a.name.localeCompare(b.name));
  },

  addItem: async (item) => {
    try {
      const r = await jpost('/menu/create', {
        dish_name: item.name,
        price: parseFloat(item.price),
        food_type_id: item.category_id ? parseInt(item.category_id) : 1,
        is_veg: false,
        is_available: true,
        image_path: item.image_path || 'resources/images/default.jpg',
      });
      return r.error ? { success: false, error: r.error } : { success: true, id: r.id };
    } catch (e) { return { success: false, error: String(e) }; }
  },

  updateItem: async (item) => {
    try {
      await jput('/menu/update', {
        id: item.id,
        dish_name: item.name,
        price: parseFloat(item.price),
        food_type_id: item.category_id ? parseInt(item.category_id) : 1,
        is_veg: false,
        is_available: item.available === 1,
        image_path: item.image_path || 'resources/images/default.jpg',
      });
      return { success: true };
    } catch (e) { return { success: false, error: String(e) }; }
  },

  deleteItem: async (id) => {
    try { await jdel(`/menu/${id}`); return { success: true }; }
    catch (e) { return { success: false, error: String(e) }; }
  },

  selectImage: async () => null,

  getCustomerByPhone: async (phone) => {
    try {
      const list = await jget('/customer');
      return list.find(c => c.phone_no === phone) || null;
    } catch (e) { return null; }
  },

  saveCustomer: async (c) => {
    try {
      const r = await jpost('/customer/create', { customer_name: c.name, phone_no: c.phone });
      return r.error ? { success: false, error: r.error } : { success: true, id: r.id };
    } catch (e) { return { success: false, error: String(e) }; }
  },

  createOrder: async (order) => {
    try {
      // 1. create/find customer
      let customerId = 1;
      if (order.customer_name && order.customer_phone) {
        try {
          const cr = await jpost('/customer/create', {
            customer_name: order.customer_name,
            phone_no: order.customer_phone,
          });
          if (cr && cr.id) customerId = cr.id;
        } catch (_) { /* customer create failed — use default */ }
      }

      // 2. create invoice
      const orderNum = 'ORD-' + Date.now().toString().slice(-6);
      const inv = await jpost('/invoice/create', {
        order_id: orderNum,
        customer_id: customerId,
        charges_id: 1,
      });
      if (!inv || inv.error) throw new Error(inv ? inv.error : 'invoice create failed');
      const invId = inv.id;

      // 3. create invoice items
      await Promise.all(order.items.map(item =>
        jpost('/invoiceItem/create', {
          invoice_id: invId,
          menu_id: item.id,
          quantity: item.quantity,
        })
      ));

      return { success: true, order_number: orderNum, order_id: invId };
    } catch (e) {
      // ── Offline fallback: save to IndexedDB queue ──────────────
      console.warn('[POS] Backend unreachable, saving order offline:', e.message);
      try {
        const orderNum = 'OFF-' + Date.now().toString().slice(-6);
        await queueOrder({ ...order, order_number: orderNum });
        // Schedule background sync when connection returns
        if ('serviceWorker' in navigator && 'SyncManager' in window) {
          const reg = await navigator.serviceWorker.ready;
          await reg.sync.register('sync-orders');
        }
        return {
          success: true,
          order_number: orderNum,
          offline: true,
          message: 'Order saved offline — will sync when internet returns'
        };
      } catch (qErr) {
        console.error('Offline queue failed:', qErr);
        return { success: false, error: String(e) };
      }
    }
  },

  getOrders: async () => {
    try {
      const [invoices, invoiceItems, customers, menu] = await Promise.all([
        jget('/invoice'),
        jget('/invoiceItem'),
        jget('/customer'),
        jget('/menu'),
      ]);
      return invoices.map(inv => {
        const customer = customers.find(c => c.id === inv.customer_id);
        const items = invoiceItems
          .filter(ii => ii.invoice_id === inv.id)
          .map(ii => {
            const dish = menu.find(m => m.id === ii.menu_id);
            return {
              id: ii.id,
              order_id: inv.id,
              item_name: dish ? dish.dish_name : `Item #${ii.menu_id}`,
              item_price: dish ? dish.price : 0,
              quantity: ii.quantity,
              subtotal: dish ? dish.price * ii.quantity : 0,
            };
          });
        const total = items.reduce((s, i) => s + i.subtotal, 0);
        return {
          id: inv.id,
          order_number: inv.order_id || `INV-${inv.id}`,
          type: 'takeaway',
          customer_name: customer ? customer.customer_name : null,
          customer_phone: customer ? customer.phone_no : null,
          customer_address: null,
          delivery_charges: 0,
          subtotal: total,
          total,
          status: getDeletedIds().has(inv.id) ? 'deleted' : 'active',
          created_at: inv.order_time || new Date().toISOString(),
          items,
        };
      }).sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    } catch (e) { return []; }
  },

  deleteOrder: async (id) => {
    addDeletedId(id);
    return { success: true };
  },

  getSalesSummary: async () => {
    try {
      const orders = await liveApi.getOrders();
      const deleted = getDeletedIds();
      const active = orders.filter(o => !deleted.has(o.id));
      const total  = active.reduce((s, o) => s + o.total, 0);
      const map = {};
      active.forEach(o =>
        o.items.forEach(i => {
          if (!map[i.item_name]) map[i.item_name] = { qty: 0, revenue: 0 };
          map[i.item_name].qty     += i.quantity;
          map[i.item_name].revenue += i.subtotal;
        })
      );
      const bestSellers = Object.entries(map)
        .map(([item_name, v]) => ({ item_name, ...v }))
        .sort((a, b) => b.qty - a.qty).slice(0, 10);
      const dayMap = {};
      active.forEach(o => {
        const date = (o.created_at || '').slice(0, 10);
        if (!date) return;
        if (!dayMap[date]) dayMap[date] = { total: 0, orders: 0 };
        dayMap[date].total += o.total;
        dayMap[date].orders++;
      });
      const dailySales = Object.entries(dayMap)
        .map(([date, v]) => ({ date, ...v }))
        .sort((a, b) => b.date.localeCompare(a.date)).slice(0, 30);
      return { total, count: active.length, bestSellers, dailySales };
    } catch (e) { return { total: 0, count: 0, bestSellers: [], dailySales: [] }; }
  },

  checkPrinter: async () => ({ connected: false, printers: [] }),
  printReceipt:  async () => ({ success: true }),
};

// ─── In-Memory Mock (unchanged from original) ─────────────────────
const mockApi = {
  getCategories: async () =>
    [...store.categories].sort((a, b) => a.name.localeCompare(b.name)),
  addCategory: async (name) => {
    if (store.categories.find(c => c.name.toLowerCase() === name.toLowerCase()))
      return { success: false, error: 'Category already exists' };
    const cat = { id: nextId('categories'), name, created_at: new Date().toISOString() };
    store.categories.push(cat);
    return { success: true, id: cat.id };
  },
  deleteCategory: async (id) => { store.categories = store.categories.filter(c => c.id !== id); return { success: true }; },
  getItems: async () =>
    store.items.map(item => ({
      ...item,
      category_name: (store.categories.find(c => c.id === item.category_id) || {}).name || null,
    })).sort((a, b) => a.name.localeCompare(b.name)),
  addItem: async (item) => {
    const newItem = { id: nextId('items'), name: item.name, price: parseFloat(item.price), category_id: item.category_id ? parseInt(item.category_id) : null, image_path: item.image_path || null, emoji: item.emoji || '🍽️', available: 1, created_at: new Date().toISOString() };
    store.items.push(newItem);
    return { success: true, id: newItem.id };
  },
  updateItem: async (item) => {
    const idx = store.items.findIndex(i => i.id === item.id);
    if (idx !== -1) store.items[idx] = { ...store.items[idx], name: item.name, price: parseFloat(item.price), category_id: item.category_id ? parseInt(item.category_id) : null, image_path: item.image_path || null, available: item.available };
    return { success: true };
  },
  deleteItem: async (id) => { store.items = store.items.filter(i => i.id !== id); return { success: true }; },
  selectImage: async () => null,
  getCustomerByPhone: async (phone) => store.customers.find(c => c.phone === phone) || null,
  saveCustomer: async (c) => {
    const ex = store.customers.find(cu => cu.phone === c.phone);
    if (ex) { ex.name = c.name; ex.address = c.address; return { success: true, id: ex.id }; }
    const newC = { id: nextId('customers'), ...c, created_at: new Date().toISOString() };
    store.customers.push(newC);
    return { success: true, id: newC.id };
  },
  createOrder: async (order) => {
    const orderNum = 'ORD-' + Date.now().toString().slice(-6);
    const newOrder = { id: nextId('orders'), order_number: orderNum, type: order.type, customer_name: order.customer_name || null, customer_phone: order.customer_phone || null, customer_address: order.customer_address || null, delivery_charges: order.delivery_charges || 0, subtotal: order.subtotal, total: order.total, status: 'active', created_at: new Date().toISOString() };
    store.orders.push(newOrder);
    order.items.forEach(item => { store.order_items.push({ id: nextId('order_items'), order_id: newOrder.id, item_name: item.name, item_price: item.price, quantity: item.quantity, subtotal: item.price * item.quantity }); });
    return { success: true, order_number: orderNum, order_id: newOrder.id };
  },
  getOrders: async () =>
    store.orders.map(o => ({ ...o, items: store.order_items.filter(oi => oi.order_id === o.id) }))
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at)),
  deleteOrder: async (id) => { const o = store.orders.find(o => o.id === id); if (o) o.status = 'deleted'; return { success: true }; },
  getSalesSummary: async () => {
    const active = store.orders.filter(o => o.status === 'active');
    const total  = active.reduce((s, o) => s + o.total, 0);
    const activeIds = new Set(active.map(o => o.id));
    const activeItems = store.order_items.filter(oi => activeIds.has(oi.order_id));
    const map = {};
    activeItems.forEach(oi => { if (!map[oi.item_name]) map[oi.item_name] = { qty: 0, revenue: 0 }; map[oi.item_name].qty += oi.quantity; map[oi.item_name].revenue += oi.subtotal; });
    const bestSellers = Object.entries(map).map(([item_name, v]) => ({ item_name, ...v })).sort((a, b) => b.qty - a.qty).slice(0, 10);
    const dayMap = {};
    active.forEach(o => { const date = o.created_at.slice(0, 10); if (!dayMap[date]) dayMap[date] = { total: 0, orders: 0 }; dayMap[date].total += o.total; dayMap[date].orders++; });
    const dailySales = Object.entries(dayMap).map(([date, v]) => ({ date, ...v })).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 30);
    return { total, count: active.length, bestSellers, dailySales };
  },
  checkPrinter: async () => ({ connected: false, printers: [] }),
  printReceipt:  async () => ({ success: true }),
};

// ─── Auto-detect which API to use ─────────────────────────────────
// window.api  → Electron native bridge (highest priority)
// liveApi     → Java backend via CRA proxy (browser, backend reachable)
// mockApi     → in-memory fallback (browser, backend unreachable)
let api;
if (typeof window !== 'undefined' && window.api) {
  api = window.api;
} else {
  // Railway / browser: start with mockApi so menu loads instantly
  // If Java backend is reachable, upgrade to liveApi
  api = mockApi;
  liveApi.getCategories()
    .then(cats => { if (cats && cats.length > 0) { console.info('[POS] Live backend found'); api = liveApi; } })
    .catch(() => { console.info('[POS] Using built-in menu'); });
}
export default api;
// Export mock for components that need to swap at runtime
export { mockApi };
// Export offline utilities for the sync banner
export { getPendingCount, syncPendingOrders };

