import React, { useRef } from 'react';
import BillReceipt from './BillReceipt';
import KOTReceipt from './KOTReceipt';
import './BillModal.css';

export default function BillModal({ order, type, onClose }) {
  const printRef = useRef(null);

  if (!order) return null;

  const handlePrint = () => {
    const content = printRef.current;
    if (!content) return;
    const printWindow = window.open('', '_blank', 'width=400,height=700');
    if (!printWindow) { alert('Please allow popups for this site to print'); return; }
    printWindow.document.write(`<!DOCTYPE html><html><head>
      <meta charset="utf-8">
      <title>Receipt</title>
      <style>
        *{margin:0;padding:0;box-sizing:border-box}
        body{font-family:'Courier New',Courier,monospace;background:#fff;color:#000;padding:8px}
        @page{size:80mm auto;margin:4mm}
        .receipt-wrap{width:100%;font-size:12px;line-height:1.5}
        .receipt-header{text-align:center;margin-bottom:6px}
        .receipt-brand{font-size:17px;font-weight:bold;letter-spacing:1px;margin-bottom:2px}
        .receipt-tagline,.receipt-kot-label{font-size:11px;margin-bottom:3px}
        .receipt-divider{border:none;border-top:1px dashed #000;margin:5px 0}
        .receipt-divider.bold{border-top:2px solid #000}
        .receipt-meta-row{display:flex;justify-content:space-between;font-size:11px;margin:1px 0}
        .receipt-mono{font-weight:bold}
        .receipt-table{width:100%;border-collapse:collapse;font-size:11px;margin:4px 0}
        .receipt-table thead tr{border-bottom:1px dashed #000}
        .receipt-table th{font-weight:bold;padding:3px 2px;font-size:10px;text-transform:uppercase}
        .receipt-table td{padding:4px 2px;vertical-align:top}
        .receipt-th-item,.receipt-td-item{text-align:left;width:50%}
        .receipt-th-qty,.receipt-td-qty{text-align:center;width:12%}
        .receipt-th-price,.receipt-td-price{text-align:right;width:19%}
        .receipt-th-total,.receipt-td-total{text-align:right;width:19%}
        .receipt-kot-item{font-size:14px;font-weight:bold}
        .receipt-kot-qty{font-size:16px;font-weight:bold;text-align:center}
        .receipt-totals{font-size:12px;margin:3px 0}
        .receipt-total-row{display:flex;justify-content:space-between;padding:2px 0}
        .receipt-grand-total{font-size:15px;font-weight:bold;border-top:2px solid #000;padding-top:4px;margin-top:3px}
        .receipt-footer{text-align:center;font-size:11px;margin-top:6px;line-height:1.9}
        .receipt-footer-brand{font-size:13px;font-weight:bold;letter-spacing:1px;margin-top:4px}
        .receipt-kot-copy{font-weight:bold;letter-spacing:0.5px;margin-top:4px}
        hr{border:none;border-top:1px dashed #000;margin:5px 0}
      </style>
    </head><body>${content.innerHTML}</body></html>`);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => { printWindow.print(); }, 400);
  };

  return (
    <div className="bill-modal-overlay" onClick={onClose}>
      <div className="bill-modal-box" onClick={e => e.stopPropagation()}>
        <div className="bill-modal-actions no-print">
          <button className="bill-modal-print" onClick={handlePrint}>🖨️ Print</button>
          <button className="bill-modal-close" onClick={onClose}>✕ Close</button>
        </div>
        <div ref={printRef}>
          {type === 'kot'
            ? <KOTReceipt  order={order} orderNumber={order.order_number} />
            : <BillReceipt order={order} orderNumber={order.order_number} />
          }
        </div>
      </div>
    </div>
  );
}
