// Register Service Worker and manage PWA install lifecycle
(function() {
  // Check if running in standalone mode (installed PWA)
  const isStandalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true ||
    document.referrer.includes('android-app://');

  window.isPWAInstalled = isStandalone;

  // Purge any legacy ZKX Wallet caches so old UI never lingers
  if ('caches' in window) {
    caches.keys().then((names) => {
      names
        .filter((n) => n !== 'nova-wallet-v2')
        .forEach((n) => caches.delete(n));
    }).catch(() => {});
  }

  // Register service worker and replace any stale legacy worker
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker
        .register('/sw.js?v=2', { updateViaCache: 'none' })
        .then((reg) => {
          reg.update().catch(() => {});
          console.log('[PWA] Service Worker registered with scope:', reg.scope);
        })
        .catch((err) => {
          console.warn('[PWA] Service Worker registration failed:', err);
        });
    });
  }

  // Listen for beforeinstallprompt
  window.deferredPWAInstallPrompt = null;

  window.addEventListener('beforeinstallprompt', (e) => {
    // Prevent the default browser mini-infobar
    e.preventDefault();
    // Stash the event so it can be triggered later
    window.deferredPWAInstallPrompt = e;
    window.dispatchEvent(new CustomEvent('pwa:caninstall', { detail: { prompt: e } }));
  });

  window.addEventListener('appinstalled', () => {
    console.log('[PWA] NovaWallet was successfully installed!');
    window.isPWAInstalled = true;
    window.deferredPWAInstallPrompt = null;
    window.dispatchEvent(new CustomEvent('pwa:installed'));
  });

  // Global helper function to trigger installation
  window.triggerPWAInstall = async function() {
    if (!window.deferredPWAInstallPrompt) {
      return false;
    }
    const promptEvent = window.deferredPWAInstallPrompt;
    promptEvent.prompt();
    const result = await promptEvent.userChoice;
    window.deferredPWAInstallPrompt = null;
    if (result.outcome === 'accepted') {
      window.isPWAInstalled = true;
      return true;
    }
    return false;
  };
})();
