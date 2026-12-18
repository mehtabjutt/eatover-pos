import React, { useState, useEffect } from 'react';
import api from '../api';
import './Settings.css';

export default function Settings({ showToast }) {
  const [printers, setPrinters] = useState([]);
  const [checking, setChecking] = useState(false);
  const [ip, setIp]             = useState('');

  useEffect(() => {
    checkPrinters();
    fetchIp();
  }, []);

  const checkPrinters = async () => {
    setChecking(true);
    const result = await api.checkPrinter();
    setPrinters(result.printers || []);
    setChecking(false);
  };

  const fetchIp = async () => {
    try {
      const r = await fetch('https://api.ipify.org?format=json');
      const d = await r.json();
      setIp(d.ip);
    } catch { setIp('Run ipconfig in PowerShell to find it'); }
  };

  return (
    <div className="page settings-page">
      <div className="page-header">
        <div className="page-title">
          <h1>⚙️ Settings</h1>
          <p>System configuration and device management</p>
        </div>
      </div>

      <div className="settings-grid">
        {/* Printer card */}
        <div className="card settings-card">
          <div className="settings-card-head">
            <span className="settings-card-icon">🖨️</span>
            <div>
              <h3>Printer Status</h3>
              <p>Thermal receipt printer connection</p>
            </div>
          </div>
          <div className="printer-list">
            {printers.length === 0
              ? <div className="printer-item offline">
                  <span className="p-dot offline" />
                  <span>No printer detected</span>
                </div>
              : printers.map((p, i) => (
                  <div key={i} className="printer-item online">
                    <span className="p-dot online" />
                    <span>{p}</span>
                    <span className="badge badge-green" style={{ marginLeft: 'auto' }}>Ready</span>
                  </div>
                ))
            }
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
            <button className="btn btn-secondary" onClick={checkPrinters} disabled={checking}>
              {checking ? '⏳ Checking...' : '🔄 Refresh'}
            </button>
            <button
              className="btn btn-secondary"
              onClick={() => window.print()}
              title="Opens print dialog — use this to test your printer from browser/mobile"
            >
              🖨️ Test Print
            </button>
          </div>
          <div className="settings-hint">
            Connect a USB thermal printer (58mm or 80mm). In the desktop app,
            printing is <strong>silent</strong> — no dialog appears. On mobile/browser,
            the system print dialog opens; select your printer and set paper size to <strong>58mm</strong>.
          </div>
        </div>

        {/* Mobile access */}
        <div className="card settings-card">
          <div className="settings-card-head">
            <span className="settings-card-icon">📱</span>
            <div>
              <h3>Mobile Access</h3>
              <p>Access POS from your phone or tablet</p>
            </div>
          </div>
          <div className="settings-steps">
            <div className="step"><span className="step-num">1</span><span>Connect your phone to the same Wi-Fi as this PC</span></div>
            <div className="step"><span className="step-num">2</span><span>Open your phone's browser</span></div>
            <div className="step"><span className="step-num">3</span><span>Go to the address below:</span></div>
          </div>
          <div className="address-box">
            <span>http://&lt;PC-IP&gt;:3000</span>
          </div>
          <div className="settings-hint">
            To find your PC's IP: open PowerShell → run <code>ipconfig</code> → look for <strong>IPv4 Address</strong>
          </div>
          {ip && (
            <div style={{ marginTop: 10 }}>
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Your public IP: </span>
              <code style={{ fontSize: 12, color: 'var(--accent)' }}>{ip}</code>
            </div>
          )}
        </div>

        {/* About */}
        <div className="card settings-card">
          <div className="settings-card-head">
            <span className="settings-card-icon">ℹ️</span>
            <div>
              <h3>About EatOver Cafe POS</h3>
              <p>Application information</p>
            </div>
          </div>
          <div className="about-rows">
            <div className="about-row"><span>Application</span><strong>EatOver Cafe – POS</strong></div>
            <div className="about-row"><span>Version</span><strong>2.0.0</strong></div>
            <div className="about-row"><span>Platform</span><strong>Electron + React</strong></div>
            <div className="about-row"><span>Backend</span><strong>Java Spring + MySQL</strong></div>
            <div className="about-row"><span>Features</span><strong>Takeaway · Delivery · KOT · Sales · Thermal Print</strong></div>
          </div>
        </div>

        {/* Quick guide */}
        <div className="card settings-card">
          <div className="settings-card-head">
            <span className="settings-card-icon">📖</span>
            <div>
              <h3>Quick Guide</h3>
              <p>How to use this POS</p>
            </div>
          </div>
          <div className="guide-steps">
            <div className="guide-step">
              <span className="guide-num">1</span>
              <div><strong>Add Menu Items</strong><p>Go to Menu → Add categories and food items with prices</p></div>
            </div>
            <div className="guide-step">
              <span className="guide-num">2</span>
              <div><strong>Take Orders</strong><p>Use Takeaway or Delivery to select items and build the order</p></div>
            </div>
            <div className="guide-step">
              <span className="guide-num">3</span>
              <div><strong>Print KOT</strong><p>Print the Kitchen Order Ticket so the chef knows what to prepare</p></div>
            </div>
            <div className="guide-step">
              <span className="guide-num">4</span>
              <div><strong>Generate Bill</strong><p>Print the customer receipt with order total and details</p></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
