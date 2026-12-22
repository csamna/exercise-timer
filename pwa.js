if ('serviceWorker' in navigator && window.isSecureContext) {
  window.addEventListener('load', async () => {
    try {
      const registration = await navigator.serviceWorker.register('./sw.js', {updateViaCache: 'none'});
      // Do not force a page reload during a workout.
      registration.update().catch(() => {});
    } catch (error) {
      console.warn('PWA registration failed:', error);
    }
  });
}