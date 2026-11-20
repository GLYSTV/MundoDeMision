'use client';
import { useEffect, useState } from 'react';

export function PwaUpdater() {
  const [registration, setRegistration] = useState<ServiceWorkerRegistration | null>(null);
  const [updateReady, setUpdateReady] = useState(false);
  useEffect(() => {
    if (!('serviceWorker' in navigator) || process.env.NODE_ENV !== 'production') return;
    let mounted = true;
    navigator.serviceWorker.register('/sw.js').then(reg => {
      if (!mounted) return;
      setRegistration(reg);
      if (reg.waiting) setUpdateReady(true);
      reg.addEventListener('updatefound', () => {
        const worker = reg.installing;
        worker?.addEventListener('statechange', () => {
          if (worker.state === 'installed' && navigator.serviceWorker.controller) setUpdateReady(true);
        });
      });
    }).catch(() => {});
    const onController = () => window.location.reload();
    navigator.serviceWorker.addEventListener('controllerchange', onController);
    return () => { mounted = false; navigator.serviceWorker.removeEventListener('controllerchange', onController); };
  }, []);
  if (!updateReady || !registration?.waiting) return null;
  return <div role="status" className="fixed bottom-4 left-4 right-4 z-[9999] mx-auto flex max-w-lg items-center justify-between gap-3 rounded-xl border border-white/15 bg-neutral-900 p-4 text-sm text-white shadow-2xl">
    <span>Hay una nueva versión de SALT-PRO disponible.</span>
    <button className="shrink-0 rounded-lg bg-red-600 px-3 py-2 font-semibold" onClick={() => registration.waiting?.postMessage({type:'SKIP_WAITING'})}>Actualizar</button>
  </div>;
}
