import { useState, useEffect } from 'preact/hooks';

export function App() {
  const [online, setOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  return (
    <div class="app-shell">
      <header class="topbar">
        <div>
          <h1 class="brand-title">BuaiCheck</h1>
          <p class="brand-sub">Seed &amp; field readiness check</p>
        </div>
        <span aria-live="polite">{online ? 'Online' : 'Offline'}</span>
      </header>
      <main>
        <p>Field guide loading...</p>
      </main>
    </div>
  );
}
