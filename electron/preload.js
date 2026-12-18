const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  // Categories
  getCategories: () => ipcRenderer.invoke('get-categories'),
  addCategory: (name) => ipcRenderer.invoke('add-category', name),
  deleteCategory: (id) => ipcRenderer.invoke('delete-category', id),

  // Items
  getItems: () => ipcRenderer.invoke('get-items'),
  addItem: (item) => ipcRenderer.invoke('add-item', item),
  updateItem: (item) => ipcRenderer.invoke('update-item', item),
  deleteItem: (id) => ipcRenderer.invoke('delete-item', id),
  selectImage: () => ipcRenderer.invoke('select-image'),

  // Customers
  getCustomerByPhone: (phone) => ipcRenderer.invoke('get-customer-by-phone', phone),
  saveCustomer: (customer) => ipcRenderer.invoke('save-customer', customer),

  // Orders
  createOrder: (order) => ipcRenderer.invoke('create-order', order),
  getOrders: () => ipcRenderer.invoke('get-orders'),
  deleteOrder: (id) => ipcRenderer.invoke('delete-order', id),

  // Sales
  getSalesSummary: () => ipcRenderer.invoke('get-sales-summary'),

  // Printer
  checkPrinter: () => ipcRenderer.invoke('check-printer'),
  printReceipt: (opts) => ipcRenderer.invoke('print-receipt', opts || {}),
});
