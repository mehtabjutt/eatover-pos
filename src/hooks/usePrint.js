import { useCallback } from 'react';

/**
 * usePrint — triggers window.print() or Electron silent print.
 *
 * The receipt content must be rendered into a portal with class
 * "receipt-print-portal" (outside #root) so the @media print CSS
 * can show it and hide the rest of the app.
 *
 * Usage:
 *   const triggerPrint = usePrint();
 *   // render: <ReceiptPortal><BillReceipt ... /></ReceiptPortal>
 *   // call:  triggerPrint()
 */
export function usePrint() {
  const isElectron = typeof window !== 'undefined' && !!window.api;

  const triggerPrint = useCallback(async () => {
    if (isElectron) {
      // Electron: silent thermal print
      try {
        const result = await window.api.printReceipt({ copies: 1 });
        if (!result || !result.success) window.print();
      } catch (e) {
        window.print();
      }
    } else {
      // Browser / mobile / Railway: open system print dialog
      window.print();
    }
  }, [isElectron]);

  return triggerPrint;
}
