import { useCallback, useRef } from 'react';
import { useReactToPrint } from 'react-to-print';

/**
 * usePrint — unified print hook for both browser and Electron.
 *
 * In Electron (window.api exists): renders receipt into the hidden ref,
 * waits for React to paint, then calls window.api.printReceipt() for
 * silent thermal printing without a dialog.
 *
 * In browser / mobile: uses react-to-print → window.print() which opens
 * the system print dialog with the 58mm @media print styles applied.
 *
 * Usage:
 *   const kotRef  = useRef(null);
 *   const printKOT = usePrint(kotRef);
 *   // call printKOT() to trigger print
 */
export function usePrint(contentRef) {
  const isElectron = typeof window !== 'undefined' && !!window.api;

  // Browser path — react-to-print handles rendering + window.print()
  const browserPrint = useReactToPrint({
    content: () => contentRef.current,
    pageStyle: `
      @page { size: 58mm auto; margin: 0; }
      body  { margin: 0; }
    `,
  });

  // Electron path — silent thermal print
  const electronPrint = useCallback(async () => {
    // Give React 200ms to render the hidden receipt node
    await new Promise(r => setTimeout(r, 200));
    try {
      const result = await window.api.printReceipt({ copies: 1 });
      if (!result.success) {
        // Fall back to browser print dialog if silent print fails
        window.print();
      }
    } catch (e) {
      window.print();
    }
  }, []);

  return isElectron ? electronPrint : browserPrint;
}
