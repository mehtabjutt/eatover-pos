import React, { useState, useEffect, useRef } from 'react';
import { useReactToPrint } from 'react-to-print';
import api from '../api';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import './Sales.css';

export default function Sales({ showToast }) {
  const [summary, setSummary] = useState({ total: 0, count: 0, bestSellers: [], dailySales: [] });
  const [orders,  setOrders]  = useState([]);
  const [tab, setTab]         = useState('summary');
  const printRef = useRef(null);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    const [sumData, ordersData] = await Promise.all([api.getSalesSummary(), api.getOrders()]);
    setSummary(sumData);
    setOrders(ordersData);
  };

  const deleteOrder = async (id) => {
    if (!window.confirm('Remove this order from active sales?')) return;
    await api.deleteOrder(id);
    showToast('Order removed');
    loadData();
  };

  const handlePrint = useReactToPrint({ content: () => printRef.current });

  const exportPDF = () => {
    const doc = new jsPDF();
    doc.setFillColor(230, 0, 25);
    doc.rect(0, 0, 220, 38, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(22); doc.setFont(undefined, 'bold');
    doc.text('EatOver Cafe POS', 14, 16);
    doc.setFontSize(11); doc.setFont(undefined, 'normal');
    doc.text('Sales Report', 14, 27);
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(12);
    doc.text(`Total Revenue: Rs. ${(summary.total || 0).toFixed(0)}`, 14, 50);
    doc.text(`Total Orders:  ${summary.count}`, 14, 58);
    doc.text(`Avg Order:     Rs. ${summary.count > 0 ? (summary.total / summary.count).toFixed(0) : 0}`, 14, 66);
    doc.text(`Generated:     ${new Date().toLocaleString()}`, 14, 74);
    autoTable(doc, {
      startY: 84,
      head: [['Order #', 'Type', 'Customer', 'Total', 'Date']],
      headStyles: { fillColor: [230, 0, 25] },
      body: orders.filter(o => o.status === 'active').map(o => [
        o.order_number, o.type.toUpperCase(),
        o.customer_name || 'Walk-in',
        `Rs. ${o.total}`,
        new Date(o.created_at).toLocaleDateString()
      ]),
      alternateRowStyles: { fillColor: [250, 250, 250] }
    });
    doc.save(`eatover-sales-${new Date().toISOString().slice(0, 10)}.pdf`);
    showToast('📄 PDF exported!');
  };

  const activeOrders  = orders.filter(o => o.status === 'active');
  const deletedOrders = orders.filter(o => o.status === 'deleted');
  const avg = summary.count > 0 ? (summary.total / summary.count).toFixed(0) : 0;

  const TABS = [
    { key: 'summary', label: '📊 Summary' },
    { key: 'orders',  label: `📋 Orders (${activeOrders.length})` },
    { key: 'deleted', label: `🗑️ Deleted (${deletedOrders.length})` },
  ];

  return (
    <div className="sales-page">

      {/* ── Header ── */}
      <div className="sl-header">
        <div className="sl-header-left">
          <div className="sl-header-icon">📊</div>
          <div>
            <div className="sl-header-title">Sales & Analytics</div>
            <div className="sl-header-sub">Track revenue and performance</div>
          </div>
        </div>
        <div className="sl-header-actions">
          <button className="sl-btn sl-btn-outline" onClick={loadData}>🔄 Refresh</button>
          <button className="sl-btn sl-btn-outline" onClick={handlePrint}>🖨️ Print</button>
          <button className="sl-btn sl-btn-primary" onClick={exportPDF}>📄 Export PDF</button>
        </div>
      </div>

      {/* ── KPI Cards ── */}
      <div className="sl-kpis">
        <div className="sl-kpi sl-kpi-red">
          <div className="sl-kpi-icon">💰</div>
          <div>
            <div className="sl-kpi-val">Rs. {(summary.total || 0).toFixed(0)}</div>
            <div className="sl-kpi-label">Total Revenue</div>
          </div>
        </div>
        <div className="sl-kpi sl-kpi-green">
          <div className="sl-kpi-icon">📦</div>
          <div>
            <div className="sl-kpi-val">{summary.count}</div>
            <div className="sl-kpi-label">Total Orders</div>
          </div>
        </div>
        <div className="sl-kpi sl-kpi-blue">
          <div className="sl-kpi-icon">📈</div>
          <div>
            <div className="sl-kpi-val">Rs. {avg}</div>
            <div className="sl-kpi-label">Avg Order Value</div>
          </div>
        </div>
        <div className="sl-kpi sl-kpi-purple">
          <div className="sl-kpi-icon">🏆</div>
          <div>
            <div className={`sl-kpi-val ${summary.bestSellers?.[0] ? 'sl-kpi-val-sm' : ''}`}>
              {summary.bestSellers?.[0]?.item_name || '—'}
            </div>
            <div className="sl-kpi-label">Best Seller</div>
          </div>
        </div>
      </div>

      {/* ── Tabs ── */}
      <div className="sl-tabs-wrap">
        {TABS.map(t => (
          <button key={t.key} className={`sl-tab ${tab === t.key ? 'active' : ''}`} onClick={() => setTab(t.key)}>
            {t.label}
          </button>
        ))}
      </div>

      {/* ── Content ── */}
      <div className="sl-content" ref={printRef}>

        {/* Summary */}
        {tab === 'summary' && (
          <div className="sl-summary-grid">
            <div>
              <div className="sl-section-title">Best Selling Items</div>
              <div className="sl-card">
                <table className="sl-table">
                  <thead><tr><th>Rank</th><th>Item</th><th>Qty Sold</th><th>Revenue</th></tr></thead>
                  <tbody>
                    {!summary.bestSellers?.length && (
                      <tr><td colSpan={4}>
                        <div className="sl-empty"><span>📊</span><span>No data yet — start taking orders!</span></div>
                      </td></tr>
                    )}
                    {summary.bestSellers?.map((item, i) => (
                      <tr key={i}>
                        <td><span className="sl-rank">{i===0?'🥇':i===1?'🥈':i===2?'🥉':`#${i+1}`}</span></td>
                        <td><strong>{item.item_name}</strong></td>
                        <td><span className="sl-badge sl-badge-blue">{item.qty} sold</span></td>
                        <td><span className="sl-price">Rs. {item.revenue}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div>
              <div className="sl-section-title">Daily Sales (Last 30 days)</div>
              <div className="sl-card">
                <table className="sl-table">
                  <thead><tr><th>Date</th><th>Orders</th><th>Revenue</th></tr></thead>
                  <tbody>
                    {!summary.dailySales?.length && (
                      <tr><td colSpan={3}>
                        <div className="sl-empty"><span>📅</span><span>No daily data yet</span></div>
                      </td></tr>
                    )}
                    {summary.dailySales?.map((day, i) => (
                      <tr key={i}>
                        <td style={{ fontWeight: 500 }}>{day.date}</td>
                        <td><span className="sl-badge sl-badge-orange">{day.orders}</span></td>
                        <td><strong>Rs. {day.total?.toFixed(0)}</strong></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Orders */}
        {tab === 'orders' && (
          <div className="sl-card">
            <table className="sl-table">
              <thead>
                <tr>
                  <th>Order #</th><th>Type</th><th>Customer</th>
                  <th>Items</th><th>Total</th><th>Date & Time</th><th>Action</th>
                </tr>
              </thead>
              <tbody>
                {!activeOrders.length && (
                  <tr><td colSpan={7}>
                    <div className="sl-empty"><span>📋</span><span>No orders yet</span></div>
                  </td></tr>
                )}
                {activeOrders.map(order => (
                  <tr key={order.id}>
                    <td><span className="sl-order-num">{order.order_number}</span></td>
                    <td>
                      <span className={`sl-badge ${order.type === 'delivery' ? 'sl-badge-blue' : 'sl-badge-orange'}`}>
                        {order.type === 'delivery' ? '🛵' : '🛍️'} {order.type}
                      </span>
                    </td>
                    <td style={{ fontWeight: 500 }}>{order.customer_name || <span style={{ color: '#ccc' }}>Walk-in</span>}</td>
                    <td><span className="sl-badge sl-badge-yellow">{order.items?.length || 0} items</span></td>
                    <td><span className="sl-price">Rs. {order.total}</span></td>
                    <td style={{ color: '#aaa', fontSize: 12 }}>{new Date(order.created_at).toLocaleString()}</td>
                    <td><button className="sl-del-btn" onClick={() => deleteOrder(order.id)}>🗑️ Remove</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Deleted */}
        {tab === 'deleted' && (
          <div className="sl-card">
            <table className="sl-table">
              <thead>
                <tr><th>Order #</th><th>Type</th><th>Customer</th><th>Total</th><th>Date</th></tr>
              </thead>
              <tbody>
                {!deletedOrders.length && (
                  <tr><td colSpan={5}>
                    <div className="sl-empty"><span>🗑️</span><span>No deleted orders</span></div>
                  </td></tr>
                )}
                {deletedOrders.map(order => (
                  <tr key={order.id} style={{ opacity: 0.55 }}>
                    <td><span className="sl-order-num">{order.order_number}</span></td>
                    <td>{order.type}</td>
                    <td>{order.customer_name || 'Walk-in'}</td>
                    <td>Rs. {order.total}</td>
                    <td style={{ fontSize: 12, color: '#aaa' }}>{new Date(order.created_at).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
