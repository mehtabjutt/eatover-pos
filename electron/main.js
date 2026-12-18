const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const isDev = !app.isPackaged;

let mainWindow;
let db;
let SQL;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    },
    title: 'EatOver Cafe – POS',
    backgroundColor: '#0D3D4A'   /* dark teal brand colour */
  });

  if (isDev) {
    mainWindow.loadURL('http://localhost:3000');
  } else {
    mainWindow.loadFile(path.join(__dirname, '../build/index.html'));
  }
}

app.whenReady().then(async () => {
  await setupDatabase();
  createWindow();
  setupIpcHandlers();
});

app.on('window-all-closed', () => {
  saveDatabase();
  if (process.platform !== 'darwin') app.quit();
});

app.on('before-quit', () => saveDatabase());

// ─── Database ─────────────────────────────────────────────────────
const dbPath = isDev
  ? path.join(__dirname, '../eatover.db.json')
  : path.join(app.getPath('userData'), 'eatover.db.json');

// In-memory store (no native deps needed)
let store = {
  categories: [],
  items: [],
  customers: [],
  orders: [],
  order_items: [],
  _nextId: { categories: 1, items: 1, customers: 1, orders: 1, order_items: 1 }
};

async function setupDatabase() {
  if (fs.existsSync(dbPath)) {
    try {
      const raw = fs.readFileSync(dbPath, 'utf8');
      store = JSON.parse(raw);
    } catch (e) {
      console.log('DB load error, starting fresh');
    }
  }
  // Seed default categories if empty
  if (store.categories.length === 0) {
    ['Pizza', 'Burger', 'Deals', 'Drinks', 'Sandwiches'].forEach(name => {
      store.categories.push({ id: store._nextId.categories++, name, created_at: new Date().toISOString() });
    });
    saveDatabase();
  }
}

function saveDatabase() {
  try {
    fs.writeFileSync(dbPath, JSON.stringify(store, null, 2));
  } catch (e) {
    console.error('DB save error:', e);
  }
}

function nextId(table) {
  if (!store._nextId[table]) store._nextId[table] = 1;
  return store._nextId[table]++;
}

// ─── IPC Handlers ─────────────────────────────────────────────────
function setupIpcHandlers() {

  // Categories
  ipcMain.handle('get-categories', () => {
    return store.categories.sort((a, b) => a.name.localeCompare(b.name));
  });

  ipcMain.handle('add-category', (_, name) => {
    if (store.categories.find(c => c.name.toLowerCase() === name.toLowerCase())) {
      return { success: false, error: 'Category already exists' };
    }
    const cat = { id: nextId('categories'), name, created_at: new Date().toISOString() };
    store.categories.push(cat);
    saveDatabase();
    return { success: true, id: cat.id };
  });

  ipcMain.handle('delete-category', (_, id) => {
    store.categories = store.categories.filter(c => c.id !== id);
    saveDatabase();
    return { success: true };
  });

  // Items
  ipcMain.handle('get-items', () => {
    return store.items.map(item => {
      const cat = store.categories.find(c => c.id === item.category_id);
      return { ...item, category_name: cat ? cat.name : null };
    }).sort((a, b) => a.name.localeCompare(b.name));
  });

  ipcMain.handle('add-item', (_, item) => {
    const newItem = {
      id: nextId('items'),
      name: item.name,
      price: parseFloat(item.price),
      category_id: item.category_id ? parseInt(item.category_id) : null,
      image_path: item.image_path || null,
      available: 1,
      created_at: new Date().toISOString()
    };
    store.items.push(newItem);
    saveDatabase();
    return { success: true, id: newItem.id };
  });

  ipcMain.handle('update-item', (_, item) => {
    const idx = store.items.findIndex(i => i.id === item.id);
    if (idx !== -1) {
      store.items[idx] = {
        ...store.items[idx],
        name: item.name,
        price: parseFloat(item.price),
        category_id: item.category_id ? parseInt(item.category_id) : null,
        image_path: item.image_path || null,
        available: item.available
      };
      saveDatabase();
    }
    return { success: true };
  });

  ipcMain.handle('delete-item', (_, id) => {
    store.items = store.items.filter(i => i.id !== id);
    saveDatabase();
    return { success: true };
  });

  ipcMain.handle('select-image', async () => {
    const result = await dialog.showOpenDialog(mainWindow, {
      properties: ['openFile'],
      filters: [{ name: 'Images', extensions: ['jpg', 'jpeg', 'png', 'gif', 'webp'] }]
    });
    if (result.canceled) return null;
    return result.filePaths[0];
  });

  // Customers
  ipcMain.handle('get-customer-by-phone', (_, phone) => {
    return store.customers.find(c => c.phone === phone) || null;
  });

  ipcMain.handle('save-customer', (_, c) => {
    const existing = store.customers.find(cu => cu.phone === c.phone);
    if (existing) {
      existing.name = c.name;
      existing.address = c.address;
      saveDatabase();
      return { success: true, id: existing.id };
    } else {
      const newC = { id: nextId('customers'), name: c.name, phone: c.phone, address: c.address, created_at: new Date().toISOString() };
      store.customers.push(newC);
      saveDatabase();
      return { success: true, id: newC.id };
    }
  });

  // Orders
  ipcMain.handle('create-order', (_, order) => {
    const orderNum = 'ORD-' + Date.now().toString().slice(-6);
    const newOrder = {
      id: nextId('orders'),
      order_number: orderNum,
      type: order.type,
      customer_id: order.customer_id || null,
      customer_name: order.customer_name || null,
      customer_phone: order.customer_phone || null,
      customer_address: order.customer_address || null,
      delivery_charges: order.delivery_charges || 0,
      subtotal: order.subtotal,
      total: order.total,
      status: 'active',
      created_at: new Date().toISOString()
    };
    store.orders.push(newOrder);
    order.items.forEach(item => {
      store.order_items.push({
        id: nextId('order_items'),
        order_id: newOrder.id,
        item_id: item.id || null,
        item_name: item.name,
        item_price: item.price,
        quantity: item.quantity,
        subtotal: item.price * item.quantity
      });
    });
    saveDatabase();
    return { success: true, order_number: orderNum, order_id: newOrder.id };
  });

  ipcMain.handle('get-orders', () => {
    return store.orders.map(o => ({
      ...o,
      items: store.order_items.filter(oi => oi.order_id === o.id)
    })).sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  });

  ipcMain.handle('delete-order', (_, id) => {
    const order = store.orders.find(o => o.id === id);
    if (order) { order.status = 'deleted'; saveDatabase(); }
    return { success: true };
  });

  // Sales analytics
  ipcMain.handle('get-sales-summary', () => {
    const activeOrders = store.orders.filter(o => o.status === 'active');
    const total = activeOrders.reduce((s, o) => s + o.total, 0);
    const count = activeOrders.length;

    const activeOrderIds = new Set(activeOrders.map(o => o.id));
    const activeItems = store.order_items.filter(oi => activeOrderIds.has(oi.order_id));

    const itemMap = {};
    activeItems.forEach(oi => {
      if (!itemMap[oi.item_name]) itemMap[oi.item_name] = { qty: 0, revenue: 0 };
      itemMap[oi.item_name].qty += oi.quantity;
      itemMap[oi.item_name].revenue += oi.subtotal;
    });
    const bestSellers = Object.entries(itemMap)
      .map(([item_name, v]) => ({ item_name, qty: v.qty, revenue: v.revenue }))
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 10);

    const dayMap = {};
    activeOrders.forEach(o => {
      const date = o.created_at.slice(0, 10);
      if (!dayMap[date]) dayMap[date] = { total: 0, orders: 0 };
      dayMap[date].total += o.total;
      dayMap[date].orders++;
    });
    const dailySales = Object.entries(dayMap)
      .map(([date, v]) => ({ date, total: v.total, orders: v.orders }))
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 30);

    return { total, count, bestSellers, dailySales };
  });

  // Printer
  ipcMain.handle('check-printer', async () => {
    try {
      const printers = await mainWindow.webContents.getPrintersAsync();
      // Filter: prefer thermal printers (name contains common keywords)
      const thermalKeywords = /thermal|receipt|pos|epson|star|bixolon|citizen|zebra|58mm|80mm/i;
      const thermal = printers.filter(p => thermalKeywords.test(p.name));
      const list    = (thermal.length > 0 ? thermal : printers).map(p => p.name);
      return { connected: list.length > 0, printers: list };
    } catch (e) {
      return { connected: false, printers: [] };
    }
  });

  // Silent print — sends directly to the default/selected printer without dialog
  ipcMain.handle('print-receipt', async (_, opts = {}) => {
    return new Promise(resolve => {
      const printOptions = {
        silent: true,              // no print dialog
        printBackground: true,
        margins: { marginType: 'none' },
        pageSize: { width: 58000, height: 200000 },  // 58mm × auto (microns)
        scaleFactor: 100,
        copies: opts.copies || 1,
      };
      // If a specific printer name was passed, target it
      if (opts.printer) printOptions.deviceName = opts.printer;

      mainWindow.webContents.print(printOptions, (success, reason) => {
        resolve({ success, reason: reason || null });
      });
    });
  });
}
