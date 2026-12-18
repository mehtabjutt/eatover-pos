import React, { useState, useEffect, useRef, useCallback } from 'react';
import React, { useState, useEffect, useRef, useCallback } from 'react';
import api from '../api';
import { usePrint } from '../hooks/usePrint';
import KOTReceipt from '../components/KOTReceipt';
import BillReceipt from '../components/BillReceipt';
import ReceiptPortal from '../components/ReceiptPortal';
import './Takeaway.css';

// ─── Category icons ────────────────────────────────────────────────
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

// ─── High-quality Unsplash food images per item name ──────────────
const ITEM_IMAGES = {
  // Burgers
  'Zinger Burger':         'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400&q=80',
  'Special Zinger Burger': 'https://images.unsplash.com/photo-1550317138-10000687a72b?w=400&q=80',
  'Patty Burger':          'https://images.unsplash.com/photo-1586190848861-99aa4a171e90?w=400&q=80',
  'Double Patty Burger':   'https://images.unsplash.com/photo-1553979459-d2229ba7433b?w=400&q=80',
  'Mighty Burger':         'https://images.unsplash.com/photo-1594212699903-ec8a3eca50f5?w=400&q=80',
  // Shawarma
  'Chicken Shawarma':      'https://images.unsplash.com/photo-1529006557810-274b9b2fc783?w=400&q=80',
  'Zinger Shawarma':       'https://images.unsplash.com/photo-1512058564366-18510be2db19?w=400&q=80',
  'Zinger Paratha Roll':   'https://images.unsplash.com/photo-1565299585323-38d6b0865b47?w=400&q=80',
  // Wraps
  'Zinger Wrap':           'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?w=400&q=80',
  'Double Wrap':           'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=400&q=80',
  'Nuggets Wrap':          'https://images.unsplash.com/photo-1562059390-a761a084768e?w=400&q=80',
  'EatOver Cafe Special Wrap': 'https://images.unsplash.com/photo-1565958011703-44f9829ba187?w=400&q=80',
  // Sandwiches
  'Tikka Sandwich':        'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=400&q=80',
  'Zinger Sandwich':       'https://images.unsplash.com/photo-1521390188846-e2a3a97453a0?w=400&q=80',
  'Club Sandwich':         'https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?w=400&q=80',
  // French Fries
  'Plain / Masala / Ketchup Fries': 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=400&q=80',
  'Peri-Peri / Barbeque Fries':     'https://images.unsplash.com/photo-1630431341973-02e1b662ec35?w=400&q=80',
  'Chicken Zinger Loaded Fries':    'https://images.unsplash.com/photo-1619488524109-3e1c58c24dba?w=400&q=80',
  // Crispy Chicken
  'Crispy Chicken Wings 5-Pcs':    'https://images.unsplash.com/photo-1567620832903-9fc6debc209f?w=400&q=80',
  'Crispy Chicken Wings 10-Pcs':   'https://images.unsplash.com/photo-1527477396000-e27163b481c2?w=400&q=80',
  'Crispy Chicken Nuggets 5-Pcs':  'https://images.unsplash.com/photo-1562967914-608f82629710?w=400&q=80',
  'Crispy Chicken Nuggets 10-Pcs': 'https://images.unsplash.com/photo-1626645738196-c2a7c87a8f58?w=400&q=80',
  'Crispy Chicken Leg':            'https://images.unsplash.com/photo-1598103442097-8b74394b95c1?w=400&q=80',
  // Cold Drinks
  'Lemonade':          'https://images.unsplash.com/photo-1621263764928-df1444c5e859?w=400&q=80',
  'Mint Margarita':    'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=400&q=80',
  'Blue Berry':        'https://images.unsplash.com/photo-1546171753-97d7676e4602?w=400&q=80',
  'Strawberry Mojito': 'https://images.unsplash.com/photo-1497534547324-0ebb3f052e88?w=400&q=80',
  'Blue Lagoon':       'https://images.unsplash.com/photo-1544145945-f90425340c7e?w=400&q=80',
};

// Fallback by category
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

export default function Takeaway({ showToast }) {
  const [items, setItems]             = useState([]);
  const [categories, setCategories]   = useState([]);
  const [selectedCat, setSelectedCat] = useState('All');
  const [search, setSearch]           = useState('');
  const [cart, setCart]               = useState([]);
  const [lastOrder, setLastOrder]     = useState(null);
  const [printType, setPrintType]     = useState(null);
  const kotRef  = useRef(null);
  const billRef = useRef(null);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    const [itemsData, catsData] = await Promise.all([api.getItems(), api.getCategories()]);
    setItems(itemsData.filter(i => i.available));
    setCategories(catsData);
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
    showToast(`${item.name} added to cart`);
  };

  const updateQty = (id, delta) => {
    setCart(prev =>
      prev.map(c => c.id === id ? { ...c, quantity: c.quantity + delta } : c).filter(c => c.quantity > 0)
    );
  };

  const totalItems = cart.reduce((s, c) => s + c.quantity, 0);
  const subtotal   = cart.reduce((s, c) => s + c.price * c.quantity, 0);

  const triggerPrint = usePrint();

  const handleGenerate = useCallback(async (type) => {
    if (cart.length === 0) { showToast('Add items to cart first', 'error'); return; }
    const result = await api.createOrder({ type: 'takeaway', items: cart, subtotal, total: subtotal });
    if (!result.success) { showToast('Failed to save order', 'error'); return; }
    const order = { type: 'takeaway', items: cart, subtotal, total: subtotal, order_number: result.order_number };
    setLastOrder(order);
    setPrintType(type);
    // Wait for React to render the receipt into the portal, then print
    setTimeout(() => { triggerPrint(); }, 250);
    showToast(type === 'kot' ? '🖨️ KOT sent to printer' : '🧾 Bill generated!');
    if (type === 'bill') setCart([]);
  }, [cart, subtotal, triggerPrint, showToast]);

  const cartItemCount = (id) => cart.find(c => c.id === id)?.quantity || 0;

  return (
    <div className="tw-page">

      {/* ── Top Header ── */}
      <div className="tw-header no-print">
        <div className="tw-header-left">
          <div className="tw-brand">
            <span className="tw-brand-icon">🍔</span>
            <div>
              <div className="tw-brand-name">EatOver Cafe</div>
              <div className="tw-brand-sub">Takeaway Menu</div>
            </div>
          </div>
        </div>
        <div className="tw-header-center">
          <div className="tw-search">
            <span>🔍</span>
            <input
              placeholder="Search for dishes..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
            {search && <button onClick={() => setSearch('')}>✕</button>}
          </div>
        </div>
        <div className="tw-header-right">
          <div className="tw-cart-pill">
            <span>🛒</span>
            <span>Order</span>
            {totalItems > 0 && <span className="tw-cart-pill-count">{totalItems}</span>}
          </div>
        </div>
      </div>

      {/* ── Category Tabs ── */}
      <div className="tw-cats no-print">
        {[{ name: 'All' }, ...categories].map(c => {
          const info = CAT_ICONS[c.name] || { icon: '🍽️', label: c.name };
          return (
            <button
              key={c.name}
              className={`tw-cat-btn ${selectedCat === c.name ? 'active' : ''}`}
              onClick={() => setSelectedCat(c.name)}
            >
              <span className="tw-cat-icon">{info.icon}</span>
              <span className="tw-cat-label">{info.label}</span>
            </button>
          );
        })}
      </div>

      <div className="tw-body">
        {/* ── Menu Grid ── */}
        <div className="tw-menu no-print">
          <div className="tw-menu-heading">
            <div className="tw-menu-heading-bar" />
            <div>
              <h2 className="tw-menu-title">Our Menu</h2>
              <p className="tw-menu-sub">Fresh food, made to order</p>
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="tw-empty">
              <span>🍽️</span>
              <span>No items found</span>
            </div>
          ) : (
            <div className="tw-grid">
              {filtered.map(item => {
                const inCart = cartItemCount(item.id);
                return (
                  <div key={item.id} className="tw-card">
                    <div className="tw-card-img-wrap">
                      <img
                        src={getItemImage(item)}
                        alt={item.name}
                        className="tw-card-img"
                        onError={e => {
                          e.target.src = `https://images.unsplash.com/photo-1565299585323-38d6b0865b47?w=400&q=80`;
                        }}
                      />
                      {inCart > 0 && (
                        <div className="tw-card-qty-badge">{inCart}</div>
                      )}
                    </div>
                    <div className="tw-card-body">
                      <div className="tw-card-name">{item.name}</div>
                      <div className="tw-card-price">Rs. {item.price}</div>
                      <button
                        className="tw-add-btn"
                        onClick={() => addToCart(item)}
                      >
                        <span className="tw-add-btn-icon">🛒</span>
                        Add to Basket
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* ── Cart Panel ── */}
        <div className="tw-cart no-print">
          <div className="tw-cart-head">
            <h3>Your Order</h3>
            {totalItems > 0 && (
              <button className="tw-cart-clear" onClick={() => setCart([])}>Clear</button>
            )}
          </div>

          <div className="tw-cart-items">
            {cart.length === 0 ? (
              <div className="tw-cart-empty">
                <span>🛒</span>
                <span>Your basket is empty</span>
                <span>Add items from the menu</span>
              </div>
            ) : (
              cart.map((item, idx) => (
                <div key={item.id} className="tw-cart-row">
                  <div className="tw-cart-row-img">
                    <img src={getItemImage(item)} alt={item.name} onError={e => { e.target.style.display='none'; }} />
                  </div>
                  <div className="tw-cart-row-info">
                    <div className="tw-cart-row-name">{item.name}</div>
                    <div className="tw-cart-row-price">Rs. {item.price * item.quantity}</div>
                  </div>
                  <div className="tw-qty-ctrl">
                    <button onClick={() => updateQty(item.id, -1)}>−</button>
                    <span>{item.quantity}</span>
                    <button onClick={() => updateQty(item.id,  1)}>+</button>
                  </div>
                </div>
              ))
            )}
          </div>

          {cart.length > 0 && (
            <div className="tw-cart-foot">
              <div className="tw-cart-total">
                <span>Total</span>
                <span>Rs. {subtotal}</span>
              </div>
              <button className="tw-kot-btn" onClick={() => handleGenerate('kot')}>
                🖨️ Print KOT
              </button>
              <button className="tw-bill-btn" onClick={() => handleGenerate('bill')}>
                🧾 Generate Bill
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Receipt portal — renders outside #root for clean window.print() */}
      {lastOrder && (
        <ReceiptPortal>
          {printType === 'kot'
            ? <KOTReceipt  order={lastOrder} orderNumber={lastOrder.order_number} />
            : <BillReceipt order={lastOrder} orderNumber={lastOrder.order_number} />
          }
        </ReceiptPortal>
      )}
    </div>
  );
}
