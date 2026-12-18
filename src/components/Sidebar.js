import React, { useState, useEffect } from 'react';
import './Sidebar.css';

const NAV = [
  { key: 'takeaway', label: 'Takeaway', icon: '🛍️', section: 'ORDERS'  },
  { key: 'delivery', label: 'Delivery', icon: '🛵', section: null       },
  { key: 'sales',    label: 'Sales',    icon: '📊', section: 'MANAGE'  },
  { key: 'menu',     label: 'Menu',     icon: '🍽️', section: null       },
  { key: 'settings', label: 'Settings', icon: '⚙️', section: 'SYSTEM'  },
];

export default function Sidebar({ page, setPage, printerConnected, isOpen, onClose }) {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const clock = time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const date  = time.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });

  return (
    <aside className={`sidebar ${isOpen ? 'sidebar-open' : ''}`}>
      <div className="sidebar-logo">
        {/* Mobile close button */}
        <button className="sidebar-close-btn" onClick={onClose} aria-label="Close menu">✕</button>

        <div className="logo-wrap">
          <span className="logo-eat">Eat</span>
          <span className="logo-cup">☕</span>
          <span className="logo-ver">ver</span>
        </div>
        <span className="logo-cafe">— Cafe —</span>
      </div>

      <nav className="sidebar-nav">
        {NAV.map(item => (
          <React.Fragment key={item.key}>
            {item.section && <div className="nav-section-label">{item.section}</div>}
            <button
              className={`nav-item ${page === item.key ? 'active' : ''}`}
              onClick={() => setPage(item.key)}
            >
              <span className="nav-icon">{item.icon}</span>
              <span className="nav-label">{item.label}</span>
            </button>
          </React.Fragment>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className={`printer-status ${printerConnected ? 'connected' : 'disconnected'}`}>
          <span className="printer-dot" />
          <span className="printer-label">
            {printerConnected ? 'Printer Ready' : 'No Printer'}
          </span>
        </div>
        <div className="sidebar-time">
          <span className="sidebar-time-clock">{clock}</span>
          <span className="sidebar-time-date">{date}</span>
        </div>
      </div>
    </aside>
  );
}
