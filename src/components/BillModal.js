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
    const printWindow = window.open('', '_blank', 'width=400,height=600');
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Receipt – ${order.order_number}</title>
        <style>
          * { margin:0; padding:0; box-sizing:border-box; }
          body { font-family:'Courier New',Courier,monospace; background:#fff; color:#000; }
          @page { size: 80mm auto; margin: 4mm; }
          .receipt-wrap { width:100%; padding:4px; font-size:12px; line-height:1.5; }
          .receipt-brand { font-size:16px; font-weight:bold; text-align:center; margin-bottom:2px; }
          .receipt-tagline,.receipt-kot-label { font-size:11px; text-align:center; margin-bottom:3px; }
          .receipt-divider { border:none; border-top:1px dashed #000; margin:5px 0; }
          .receipt-divider.bold { border-top-width:2px; border-top-style:solid; }
          .receipt-meta-row { display:flex; justify-content:space-between; font-size:11px; margin:1px 0; }
          .receipt-mono { font-weight:bold; }
          .receipt-table { width:100%; border-collapse:collapse; font-size:11px; margin:3px 0; }
          .receipt-table thead tr { border-bottom:1px dashed #000; }
          .receipt-table th { font-weight:bold; padding:2px 1px; font-size:10px; text-transform:uppercase; }
          .receipt-table td { padding:3px 1px; vertical-align:top; }
          .receipt-th-item,.receipt-td-item { text-align:left; width:50%; }
          .receipt-th-qty,.receipt-td-qty   { text-align:center; width:12%; }
          .receipt-th-price,.receipt-td-price { text-align:right; width:19%; }
          .receipt-th-total,.receipt-td-total { text-align:right; width:19%; }
          .receipt-kot-item { font-size:14px; font-weight:bold; }
          .receipt-kot-qty  { font-size:16px; font-weight:bold; text-align:center; }
          .receipt-totals { font-size:11px; margin:2px 0; }
          .receipt-total-row { display:flex; justify-content:space-between; margin:2px 0; }
          .receipt-grand-total { font-size:14px; font-weight:bold; margin-top:4px; }
          .receipt-footer { text-align:center; font-size:11px; margin-top:4px; line-height:1.8; }
          .receipt-footer-brand { font-size:12px; font-weight:bold; letter-spacing:1px; }
        </style>
      </head>
      <body>${content.innerHTML}</body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => { printWindow.print(); printWindow.close(); }, 300);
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
