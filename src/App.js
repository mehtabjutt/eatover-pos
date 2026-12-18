import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import Takeaway from './pages/Takeaway';
import Delivery from './pages/Delivery';
import Sales from './pages/Sales';
import MenuManagement from './pages/MenuManagement';
import Settings from './pages/Settings';
import Toast from './components/Toast';
import api, { getPendingCount, syncPendingOrders } from './api';
import { register as registerSW } from './serviceWorkerRegistration';
import './App.css';

export default function App() {
  const [page, setPage]                   = useState('takeaway');
  const [toast, setToast]                 = useState(null);
  const [printerConnected, setPrinter]    = useState(false);
  const [sidebarOpen, setSidebarOpen]     = useState(false);
  const [isOnline, setIsOnline]           = useState(navigator.onLine);
  const [pendingOrders, setPendingOrders] = useState(0);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    // Register service worker for PWA / offline support
    registerSW();

    // Online/offline detection
    const goOnline = async () => {
      setIsOnline(true);
      showToast('Back online! Syncing orders...', 'info');
      try {
        const result = await syncPendingOrders(api.createOrder);
        if (result.synced > 0) {
          showToast(`${result.synced} offline order(s) synced!`, 'success');
          setPendingOrders(0);
        }
      } catch (_) {}
    };
    const goOffline = () => {
      setIsOnline(false);
      showToast('Offline — orders will be saved and synced later', 'error');
    };

    window.addEventListener('online',  goOnline);
    window.addEventListener('offline', goOffline);

    // Check pending offline orders on load
    getPendingCount().then(setPendingOrders).catch(() => {});

    // Listen for SW sync trigger
    window.addEventListener('eatover:sync-orders', async () => {
      try {
        const result = await syncPendingOrders(api.createOrder);
        if (result.synced > 0) {
          showToast(`${result.synced} order(s) synced!`, 'success');
          setPendingOrders(0);
        }
      } catch (_) {}
    });

    checkPrinter();
    const t = setInterval(checkPrinter, 10000);
    return () => {
      clearInterval(t);
      window.removeEventListener('online',  goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  const checkPrinter = async () => {
    const result = await api.checkPrinter();
    setPrinter(result.connected);
  };

  const navigate = (key) => {
    setPage(key);
    setSidebarOpen(false); // close drawer on mobile after tap
  };

  const PAGES = {
    takeaway: Takeaway,
    delivery: Delivery,
    sales: Sales,
    menu: MenuManagement,
    settings: Settings,
  };
  const PageComponent = PAGES[page] || Takeaway;

  return (
    <div className="app-layout">
      {/* Offline banner */}
      {!isOnline && (
        <div className="offline-banner">
          📴 Offline — orders are being saved locally and will sync when internet returns
          {pendingOrders > 0 && ` (${pendingOrders} pending)`}
        </div>
      )}
      {isOnline && pendingOrders > 0 && (
        <div className="sync-banner">
          🔄 {pendingOrders} offline order(s) pending sync
          <button onClick={async () => {
            const r = await syncPendingOrders(api.createOrder);
            if (r.synced > 0) { showToast(`${r.synced} order(s) synced!`); setPendingOrders(0); }
          }}>Sync now</button>
        </div>
      )}
      {/* Mobile overlay — closes sidebar when tapping outside */}
      {sidebarOpen && (
        <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)} />
      )}

      <Sidebar
        page={page}
        setPage={navigate}
        printerConnected={printerConnected}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="app-main">
        {/* Mobile top bar */}
        <div className="mobile-topbar no-print">
          <button
            className="hamburger-btn"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open menu"
          >
            <span /><span /><span />
          </button>
          <div className="mobile-brand">
            <span className="mobile-brand-eat">Eat</span>
            <span className="mobile-brand-cup">☕</span>
            <span className="mobile-brand-over">ver</span>
            <span className="mobile-brand-cafe"> Cafe</span>
          </div>
          <div style={{ width: 40 }} />
        </div>

        <PageComponent showToast={showToast} />
      </div>

      {toast && <Toast msg={toast.msg} type={toast.type} />}
    </div>
  );
}
