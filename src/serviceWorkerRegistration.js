/* Service Worker registration for EatOver Cafe POS PWA */

export function register() {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      const swUrl = `${process.env.PUBLIC_URL}/sw.js`;

      navigator.serviceWorker.register(swUrl).then(reg => {
        console.log('[PWA] Service worker registered:', reg.scope);

        // Listen for sync messages from SW
        navigator.serviceWorker.addEventListener('message', event => {
          if (event.data && event.data.type === 'SYNC_ORDERS') {
            window.dispatchEvent(new CustomEvent('eatover:sync-orders'));
          }
        });

      }).catch(err => {
        console.error('[PWA] Service worker registration failed:', err);
      });
    });
  }
}

export function unregister() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.ready.then(reg => reg.unregister());
  }
}
