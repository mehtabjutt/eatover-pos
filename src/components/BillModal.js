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
    const printWindow = window.open('', '_blank', 'width=350,height=600');
    if (!printWindow) { alert('Allow popups to print'); return; }
    printWindow.document.write(`<!DOCTYPE html><html><head>
<meta charset="utf-8">
<title>Receipt</title>
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:'Courier New',Courier,monospace;background:#fff;color:#000;padding:10px;width:280px}
@page{size:80mm auto;margin:3mm}
.receipt-wrap{width:100%}
.receipt-header{text-align:center;margin-bottom:8px}
.receipt-brand{font-size:18px;font-weight:bold;letter-spacing:1px;display:block;margin-bottom:2px}
.receipt-tagline{font-size:11px;display:block;margin-bottom:4px}
.receipt-kot-label{font-size:12px;font-weight:bold;letter-spacing:1px;display:block;margin-bottom:4px}
.receipt-divider{display:block;border:none;border-top:1px dashed #000;margin:6px 0}
.receipt-divider.bold{border-top:2px solid #000;margin:6px 0}
.receipt-meta-row{display:flex;justify-content:space-between;font-size:11px;margin:2px 0}
.receipt-mono{font-weight:bold}
.receipt-table{width:100%;border-collapse:collapse;margin:5px 0}
.receipt-table thead tr{border-bottom:1px dashed #000}
.receipt-table th{font-weight:bold;padding:3px 2px;font-size:10px;text-transform:uppercase;text-align:left}
.receipt-th-qty{text-align:center!important}
.receipt-th-price,.receipt-th-total{text-align:right!important}
.receipt-table td{padding:4px 2px;font-size:12px;border-bottom:1px dotted #ccc}
.receipt-td-item{text-align:left;width:48%}
.receipt-td-qty{text-align:center;width:12%}
.receipt-td-price{text-align:right;width:20%}
.receipt-td-total{text-align:right;width:20%}
.receipt-kot-item{font-size:14px;font-weight:bold}
.receipt-kot-qty{font-size:16px;font-weight:bold;text-align:center}
.receipt-totals{font-size:12px;margin:4px 0}
.receipt-total-row{display:flex;justify-content:space-between;padding:2px 0;font-size:12px}
.receipt-grand-total{font-size:15px;font-weight:bold;padding-top:5px;border-top:2px solid #000;margin-top:4px}
.receipt-footer{text-align:center;font-size:11px;margin-top:8px;line-height:2}
.receipt-footer-brand{font-size:13px;font-weight:bold;letter-spacing:1px;margin-top:4px;display:block}
.receipt-kot-copy{font-weight:bold;letter-spacing:0.5px;font-size:12px}
hr{border:none;border-top:1px dashed #000;margin:5px 0}
</style>
</head><body>${content.innerHTML}</body></html>`);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => { printWindow.print(); }, 500);
  };

  return (
    <div className="bill-modal-overlay" onClick={onClose}>
      <div className="bill-modal-box" onClick={e => e.stopPropagation()}>
        <div className="bill-modal-actions no-print">
          <button className="bill-modal-print" onClick={handlePrint}>🖨️ Print Receipt</button>
          <button className="bill-modal-close" onClick={onClose}>✕</button>
        </div>
        <div className="bill-modal-receipt" ref={printRef}>
          {type === 'kot'
            ? <KOTReceipt  order={order} orderNumber={order.order_number} />
            : <BillReceipt order={order} orderNumber={order.order_number} />
          }
        </div>
      </div>
    </div>
  );
}
