import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useReactToPrint } from 'react-to-print';
import api from '../api';
import { usePrint } from '../hooks/usePrint';
import KOTReceipt from '../components/KOTReceipt';
import BillReceipt from '../components/BillReceipt';
import './Delivery.css';

const CAT_ICONS = {
  'All':            { icon: '🍽️', label: 'All' },
  'Burgers':        { icon: '🍔', label: 'Burgers' },
  'Shawarma':       { icon: '🌯', label: 'Shawarma' },
  'Wraps':          { icon: '🌮', label: 'Wraps' },
  'Sandwiches':     { icon: '🥪', label: 'Sandwiches' },
  'French Fries':   { icon: '🍟', label: 'Fries' },
  'Crispy Chicken': { icon: '🍗', label: 'Chicken' },
  'Cold Drinks':    { icon: '🥤', label: 'Drinks' },
  'Deals':          { icon: '🎁', label: 'Deals' },
};

const ITEM_IMAGES = {
  'Zinger Burger':         'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400&q=80',
  'Special Zinger Burger': 'https://images.unsplash.com/photo-1550317138-10000687a72b?w=400&q=80',
  'Patty Burger':          'https://images.unsplash.com/photo-1586190848861-99aa4a171e90?w=400&q=80',
  'Double Patty Burger':   'https://images.unsplash.com/photo-1553979459-d2229ba7433b?w=400&q=80',
  'Mighty Burger':         'https://images.unsplash.com/photo-1594212699903-ec8a3eca50f5?w=400&q=80',
  'Chicken Shawarma':      'https://images.unsplash.com/photo-1529006557810-274b9b2fc783?w=400&q=80',
  'Zinger Shawarma':       'https://images.unsplash.com/photo-1512058564366-18510be2db19?w=400&q=80',
  'Zinger Paratha Roll':   'https://images.unsplash.com/photo-1565299585323-38d6b0865b47?w=400&q=80',
  'Zinger Wrap':           'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?w=400&q=80',
  'Double Wrap':           'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=400&q=80',
  'Nuggets Wrap':          'https://images.unsplash.com/photo-1562059390-a761a084768e?w=400&q=80',
  'EatOver Cafe Special Wrap': 'https://images.unsplash.com/photo-1565958011703-44f9829ba187?w=400&q=80',
  'Tikka Sandwich':        'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=400&q=80',
  'Zinger Sandwich':       'https://images.unsplash.com/photo-1521390188846-e2a3a97453a0?w=400&q=80',
  'Club Sandwich':         'https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?w=400&q=80',
  'Plain / Masala / Ketchup Fries': 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=400&q=80',
  'Peri-Peri / Barbeque Fries':     'https://images.unsplash.com/photo-1630431341973-02e1b662ec35?w=400&q=80',
  'Chicken Zinger Loaded Fries':    'https://images.unsplash.com/photo-1619488524109-3e1c58c24dba?w=400&q=80',
  'Crispy Chicken Wings 5-Pcs':    'https://images.unsplash.com/photo-1567620832903-9fc6debc209f?w=400&q=80',
  'Crispy Chicken Wings 10-Pcs':   'https://images.unsplash.com/photo-1527477396000-e27163b481c2?w=400&q=80',
  'Crispy Chicken Nuggets 5-Pcs':  'https://images.unsplash.com/photo-1562967914-608f82629710?w=400&q=80',
  'Crispy Chicken Nuggets 10-Pcs': 'https://images.unsplash.com/photo-1626645738196-c2a7c87a8f58?w=400&q=80',
  'Crispy Chicken Leg':            'https://images.unsplash.com/photo-1598103442097-8b74394b95c1?w=400&q=80',
  'Lemonade':          'https://images.unsplash.com/photo-1621263764928-df1444c5e859?w=400&q=80',
  'Mint Margarita':    'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=400&q=80',
  'Blue Berry':        'https://images.unsplash.com/photo-1546171753-97d7676e4602?w=400&q=80',
  'Strawberry Mojito': 'https://images.unsplash.com/photo-1497534547324-0ebb3f052e88?w=400&q=80',
  'Blue Lagoon':       'https://images.unsplash.com/photo-1544145945-f90425340c7e?w=400&q=80',
};

const CAT_FALLBACK = {
  'Burgers':        'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400&q=80',
  'Shawarma':       'https://images.unsplash.com/photo-1529006557810-274b9b2fc783?w=400&q=80',
  'Wraps':          'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?w=400&q=80',
  'Sandwiches':     'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=400&q=80',
  'French Fries':   'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=400&q=80',
  'Crispy Chicken': 'https://images.unsplash.com/photo-1567620832903-9fc6debc209f?w=400&q=80',
  'Cold Drinks':    'https://images.unsplash.com/photo-1621263764928-df1444c5e859?w=400&q=80',
  'Deals':          'https://images.unsplash.com/photo-1565299585323-38d6b0865b47?w=400&q=80',
};

function getItemImage(item) {
  if (item.image_path) return item.image_path.startsWith('data:') ? item.image_path : `file://${item.image_path}`;
  return ITEM_IMAGES[item.name] || CAT_FALLBACK[item.category_name] || 'https://images.unsplash.com/photo-1565299585323-38d6b0865b47?w=400&q=80';
}

const empty = { name: '', phone: '', address: '', delivery_charges: '' };

export default function Delivery({ showToast }) {
  const [items, setItems]             = useState([]);
  const [categories, setCategories]   = useState([]);
  const [selectedCat, setSelectedCat] = useState('All');
  const [search, setSearch]           = useState('');
  const [cart, setCart]               = useState([]);
  const [customer, setCustomer]       = useState(empty);
  const [looking, setLooking]         = useState(false);
  const [lastOrder, setLastOrder]     = useState(null);
  const kotRef  = useRef(null);
  const billRef = useRef(null);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    const [itemsData, catsData] = await Promise.all([api.getItems(), api.getCategories()]);
    setItems(itemsData.filter(i => i.available));
    setCategories(catsData);
  };

  const lookupCustomer = async () => {
    if (!customer.phone || customer.phone.length < 7) return;
    setLooking(true);
    const found = await api.getCustomerByPhone(customer.phone);
    setLooking(false);
    if (found) {
      setCustomer(p => ({ ...p, name: found.name, address: found.address || '' }));
      showToast(`Returning customer: ${found.name}`);
    }
  };

  const filtered = items.filter(item => {
    const matchCat    = selectedCat === 'All' || item.category_name === selectedCat;
    const matchSearch = item.name.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  const addToCart = (item) => {
    setCart(prev => {
      const ex = prev.find(c => c.id === item.id);
      if (ex) return prev.map(c => c.id === item.id ? { ...c, quantity: c.quantity + 1 } : c);
      return [...prev, { ...item, quantity: 1 }];
    });
    showToast(`${item.name} added`);
  };

  const updateQty = (id, delta) => {
    setCart(prev =>
      prev.map(c => c.id === id ? { ...c, quantity: c.quantity + delta } : c).filter(c => c.quantity > 0)
    );
  };

  const totalItems      = cart.reduce((s, c) => s + c.quantity, 0);
  const subtotal        = cart.reduce((s, c) => s + c.price * c.quantity, 0);
  const deliveryCharges = parseFloat(customer.delivery_charges) || 0;
  const total           = subtotal + deliveryCharges;

  const printKOT  = usePrint(kotRef);
  const printBill = usePrint(billRef);

  const handleGenerate = useCallback(async (type) => {
    if (cart.length === 0)               { showToast('Add items to cart first', 'error'); return; }
    if (type === 'bill' && !customer.name) { showToast('Enter customer name for bill', 'error'); return; }
    const orderData = {
      type: 'delivery', items: cart,
      customer_name: customer.name, customer_phone: customer.phone,
      customer_address: customer.address, delivery_charges: deliveryCharges,
      subtotal, total,
    };
    if (customer.name && customer.phone)
      await api.saveCustomer({ name: customer.name, phone: customer.phone, address: customer.address });
    const result = await api.createOrder(orderData);
    if (!result.success) { showToast('Failed to save order', 'error'); return; }
    setLastOrder({ ...orderData, order_number: result.order_number });
    setTimeout(() => { type === 'kot' ? printKOT() : printBill(); }, 150);
    showToast(type === 'kot' ? '🖨️ KOT sent to printer' : '🧾 Delivery bill generated!');
    if (type === 'bill') { setCart([]); setCustomer(empty); }
  }, [cart, customer, deliveryCharges, subtotal, total, printKOT, printBill, showToast]);

  const cartCount = (id) => cart.find(c => c.id === id)?.quantity || 0;

  return (
    <div className="dv-page">

      {/* ── Header ── */}
      <div className="dv-header no-print">
        <div className="dv-brand">
          <span className="dv-brand-icon">🛵</span>
          <div>
            <div className="dv-brand-name">EatOver Cafe</div>
            <div className="dv-brand-sub">Online Delivery</div>
          </div>
        </div>
        <div className="dv-search">
          <span>🔍</span>
          <input
            placeholder="Search for dishes..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          {search && <button onClick={() => setSearch('')}>✕</button>}
        </div>
        <div className="dv-cart-pill">
          <span>🛒</span>
          <span>Order</span>
          {totalItems > 0 && <span className="dv-cart-pill-count">{totalItems}</span>}
        </div>
      </div>

      {/* ── Customer Details Bar ── */}
      <div className="dv-customer-bar no-print">
        <div className="dv-customer-title">
          <span className="dv-customer-icon">👤</span>
          <span>Customer Details</span>
        </div>
        <div className="dv-customer-fields">
          <div className="dv-field">
            <label>Phone</label>
            <input
              placeholder="03XX-XXXXXXX"
              value={customer.phone}
              onChange={e => setCustomer(p => ({ ...p, phone: e.target.value }))}
              onBlur={lookupCustomer}
            />
            {looking && <span className="dv-looking">Looking up…</span>}
          </div>
          <div className="dv-field">
            <label>Name</label>
            <input
              placeholder="Customer name"
              value={customer.name}
              onChange={e => setCustomer(p => ({ ...p, name: e.target.value }))}
            />
          </div>
          <div className="dv-field dv-field-wide">
            <label>Address</label>
            <input
              placeholder="Street, Area, City"
              value={customer.address}
              onChange={e => setCustomer(p => ({ ...p, address: e.target.value }))}
            />
          </div>
          <div className="dv-field">
            <label>Delivery (Rs.)</label>
            <input
              type="number"
              placeholder="e.g. 150"
              value={customer.delivery_charges}
              onChange={e => setCustomer(p => ({ ...p, delivery_charges: e.target.value }))}
            />
          </div>
        </div>
      </div>

      {/* ── Category Tabs ── */}
      <div className="dv-cats no-print">
        {[{ name: 'All' }, ...categories].map(c => {
          const info = CAT_ICONS[c.name] || { icon: '🍽️', label: c.name };
          return (
            <button
              key={c.name}
              className={`dv-cat-btn ${selectedCat === c.name ? 'active' : ''}`}
              onClick={() => setSelectedCat(c.name)}
            >
              <span>{info.icon}</span>
              <span>{info.label}</span>
            </button>
          );
        })}
      </div>

      {/* ── Body ── */}
      <div className="dv-body">
        {/* Menu */}
        <div className="dv-menu no-print">
          <div className="dv-menu-heading">
            <div className="dv-menu-heading-bar" />
            <div>
              <h2 className="dv-menu-title">Our Menu</h2>
              <p className="dv-menu-sub">Select items for delivery</p>
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="dv-empty"><span>🍽️</span><span>No items found</span></div>
          ) : (
            <div className="dv-grid">
              {filtered.map(item => {
                const inCart = cartCount(item.id);
                return (
                  <div key={item.id} className="dv-card">
                    <div className="dv-card-img-wrap">
                      <img
                        src={getItemImage(item)}
                        alt={item.name}
                        className="dv-card-img"
                        onError={e => { e.target.src = 'https://images.unsplash.com/photo-1565299585323-38d6b0865b47?w=400&q=80'; }}
                      />
                      {inCart > 0 && <div className="dv-card-qty-badge">{inCart}</div>}
                    </div>
                    <div className="dv-card-body">
                      <div className="dv-card-name">{item.name}</div>
                      <div className="dv-card-price">Rs. {item.price}</div>
                      <button className="dv-add-btn" onClick={() => addToCart(item)}>
                        <span>🛒</span> Add to Basket
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Cart */}
        <div className="dv-cart no-print">
          <div className="dv-cart-head">
            <h3>Delivery Order</h3>
            {totalItems > 0 && (
              <button className="dv-cart-clear" onClick={() => { setCart([]); setCustomer(empty); }}>Clear</button>
            )}
          </div>

          {/* Customer summary in cart */}
          {customer.name && (
            <div className="dv-cart-customer">
              <div className="dv-cart-customer-row">
                <span>👤</span><span>{customer.name}</span>
              </div>
              {customer.phone && (
                <div className="dv-cart-customer-row">
                  <span>📞</span><span>{customer.phone}</span>
                </div>
              )}
              {customer.address && (
                <div className="dv-cart-customer-row">
                  <span>📍</span><span>{customer.address}</span>
                </div>
              )}
            </div>
          )}

          <div className="dv-cart-items">
            {cart.length === 0 ? (
              <div className="dv-cart-empty">
                <span>🛵</span>
                <span>Basket is empty</span>
                <span>Add items from the menu</span>
              </div>
            ) : (
              cart.map(item => (
                <div key={item.id} className="dv-cart-row">
                  <div className="dv-cart-row-img">
                    <img src={getItemImage(item)} alt={item.name} onError={e => { e.target.style.display = 'none'; }} />
                  </div>
                  <div className="dv-cart-row-info">
                    <div className="dv-cart-row-name">{item.name}</div>
                    <div className="dv-cart-row-price">Rs. {item.price * item.quantity}</div>
                  </div>
                  <div className="dv-qty-ctrl">
                    <button onClick={() => updateQty(item.id, -1)}>−</button>
                    <span>{item.quantity}</span>
                    <button onClick={() => updateQty(item.id,  1)}>+</button>
                  </div>
                </div>
              ))
            )}
          </div>

          {cart.length > 0 && (
            <div className="dv-cart-foot">
              <div className="dv-totals">
                <div className="dv-total-row">
                  <span>Subtotal</span><span>Rs. {subtotal}</span>
                </div>
                {deliveryCharges > 0 && (
                  <div className="dv-total-row">
                    <span>Delivery</span><span>Rs. {deliveryCharges}</span>
                  </div>
                )}
                <div className="dv-total-row dv-total-grand">
                  <span>Total</span><span>Rs. {total}</span>
                </div>
              </div>
              <button className="dv-kot-btn" onClick={() => handleGenerate('kot')}>
                🖨️ Print KOT
              </button>
              <button className="dv-bill-btn" onClick={() => handleGenerate('bill')}>
                🛵 Generate Delivery Bill
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Hidden print areas */}
      <div style={{ position: 'absolute', left: '-9999px', top: 0 }}>
        <div ref={kotRef}>{lastOrder && <KOTReceipt  order={lastOrder} orderNumber={lastOrder.order_number} />}</div>
      </div>
      <div style={{ position: 'absolute', left: '-9999px', top: 0 }}>
        <div ref={billRef}>{lastOrder && <BillReceipt order={lastOrder} orderNumber={lastOrder.order_number} />}</div>
      </div>
    </div>
  );
}
