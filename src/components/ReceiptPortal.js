import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

/**
 * ReceiptPortal — renders children into a div appended to <body>
 * (outside #root) with class "receipt-print-portal".
 *
 * The @media print CSS hides #root and shows .receipt-print-portal,
 * so window.print() only prints the receipt content.
 */
export default function ReceiptPortal({ children }) {
  const el = useRef(null);

  if (!el.current) {
    el.current = document.createElement('div');
    el.current.className = 'receipt-print-portal';
    // Hidden on screen, visible only during print
    el.current.style.cssText =
      'position:absolute;left:-9999px;top:0;width:220px;background:#fff;';
  }

  useEffect(() => {
    document.body.appendChild(el.current);
    return () => {
      if (document.body.contains(el.current)) {
        document.body.removeChild(el.current);
      }
    };
  }, []);

  return createPortal(children, el.current);
}
