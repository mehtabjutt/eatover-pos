import React from 'react';
import './Receipt.css';

export default function KOTReceipt({ order, orderNumber }) {
  const now = new Date();
  const timeStr = now.toLocaleTimeString('en-PK', { hour: '2-digit', minute: '2-digit', hour12: true });

  return (
    <div className="receipt-wrap receipt-kot">
      {/* ── Header ── */}
      <div className="receipt-header">
        <div className="receipt-brand">EatOver ☕ Cafe</div>
        <div className="receipt-kot-label">— KITCHEN ORDER TICKET —</div>
        <div className="receipt-divider dashed" />
        <div className="receipt-meta-row"><span>Time:</span><span>{timeStr}</span></div>
        <div className="receipt-meta-row"><span>Order #:</span><span className="receipt-mono">{orderNumber}</span></div>
        {order.type && (
          <div className="receipt-meta-row"><span>Type:</span><span className="receipt-kot-type">{order.type.toUpperCase()}</span></div>
        )}
        {order.customer_name && (
          <div className="receipt-meta-row"><span>Name:</span><span>{order.customer_name}</span></div>
        )}
      </div>

      <div className="receipt-divider bold" />

      {/* ── Items ── */}
      <table className="receipt-table receipt-kot-table">
        <thead>
          <tr>
            <th className="receipt-th-item">Item</th>
            <th className="receipt-th-qty">Qty</th>
          </tr>
        </thead>
        <tbody>
          {(order.items || []).map((item, i) => (
            <tr key={i} className="receipt-kot-row">
              <td className="receipt-td-item receipt-kot-item">{item.name}</td>
              <td className="receipt-td-qty receipt-kot-qty">{item.quantity}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="receipt-divider bold" />

      <div className="receipt-footer">
        <div className="receipt-kot-copy">*** KITCHEN COPY ***</div>
      </div>
    </div>
  );
}
