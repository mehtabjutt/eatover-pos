import React from 'react';
import './Receipt.css';

export default function BillReceipt({ order, orderNumber }) {
  const now = new Date();
  const dateStr = now.toLocaleDateString('en-PK', { day: '2-digit', month: 'short', year: 'numeric' });
  const timeStr = now.toLocaleTimeString('en-PK', { hour: '2-digit', minute: '2-digit', hour12: true });

  return (
    <div className="receipt-wrap">
      {/* ── Header ── */}
      <div className="receipt-header">
        <div className="receipt-brand">EatOver ☕ Cafe</div>
        <div className="receipt-tagline">Fresh Food, Made to Order</div>
        <div className="receipt-divider dashed" />
        <div className="receipt-meta-row"><span>Date:</span><span>{dateStr}</span></div>
        <div className="receipt-meta-row"><span>Time:</span><span>{timeStr}</span></div>
        <div className="receipt-meta-row"><span>Order #:</span><span className="receipt-mono">{orderNumber}</span></div>
        {order.type && (
          <div className="receipt-meta-row"><span>Type:</span><span>{order.type.toUpperCase()}</span></div>
        )}
        {order.customer_name && (
          <div className="receipt-meta-row"><span>Customer:</span><span>{order.customer_name}</span></div>
        )}
        {order.customer_phone && (
          <div className="receipt-meta-row"><span>Phone:</span><span>{order.customer_phone}</span></div>
        )}
        {order.customer_address && (
          <div className="receipt-meta-row receipt-meta-wrap"><span>Address:</span><span>{order.customer_address}</span></div>
        )}
      </div>

      <div className="receipt-divider dashed" />

      {/* ── Items ── */}
      <table className="receipt-table">
        <thead>
          <tr>
            <th className="receipt-th-item">Item</th>
            <th className="receipt-th-qty">Qty</th>
            <th className="receipt-th-price">Price</th>
            <th className="receipt-th-total">Total</th>
          </tr>
        </thead>
        <tbody>
          {(order.items || []).map((item, i) => (
            <tr key={i}>
              <td className="receipt-td-item">{item.name}</td>
              <td className="receipt-td-qty">{item.quantity}</td>
              <td className="receipt-td-price">{item.price}</td>
              <td className="receipt-td-total">{item.price * item.quantity}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="receipt-divider dashed" />

      {/* ── Totals ── */}
      <div className="receipt-totals">
        <div className="receipt-total-row">
          <span>Subtotal</span>
          <span>Rs. {order.subtotal || 0}</span>
        </div>
        {order.delivery_charges > 0 && (
          <div className="receipt-total-row">
            <span>Delivery</span>
            <span>Rs. {order.delivery_charges}</span>
          </div>
        )}
        <div className="receipt-divider solid" />
        <div className="receipt-total-row receipt-grand-total">
          <span>TOTAL</span>
          <span>Rs. {order.total || order.subtotal || 0}</span>
        </div>
      </div>

      <div className="receipt-divider dashed" />

      {/* ── Footer ── */}
      <div className="receipt-footer">
        <div>Thank you for visiting!</div>
        <div>Please come again 😊</div>
        <div className="receipt-footer-brand">— EatOver Cafe —</div>
      </div>
    </div>
  );
}
