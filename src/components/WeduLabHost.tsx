'use client';

import { useEffect } from 'react';

declare global {
  interface Window {
    __mountWeduLab?: () => void;
    __wedulabBundleLoaded?: boolean;
  }
}

export function WeduLabHost({ routeKey }: { routeKey: string }) {
  useEffect(() => {
    // Ensure base WeduLab stylesheet is present
    if (!document.getElementById('wedulab-core-css')) {
      const link = document.createElement('link');
      link.id = 'wedulab-core-css';
      link.rel = 'stylesheet';
      link.href = '/assets/index-DSYFP3J2.css';
      document.head.appendChild(link);
    }

    const handlePopState = () => {
      if (typeof window.__mountWeduLab === 'function') {
        window.__mountWeduLab();
      }
    };
    window.addEventListener('popstate', handlePopState);

    // Load or re-mount the WeduLab SPA bundle into #root
    if (typeof window.__mountWeduLab === 'function') {
      window.__mountWeduLab();
    } else if (!document.getElementById('wedulab-core-js')) {
      const script = document.createElement('script');
      script.id = 'wedulab-core-js';
      script.type = 'module';
      script.src = '/assets/index-tBqfIJMJ.js';
      script.onload = () => {
        window.__wedulabBundleLoaded = true;
        if (typeof window.__mountWeduLab === 'function') {
          window.__mountWeduLab();
        }
      };
      document.body.appendChild(script);
    }

    return () => {
      window.removeEventListener('popstate', handlePopState);
      const rEl = document.getElementById('root') as
        | (HTMLElement & { _wlRoot?: { unmount: () => void } })
        | null;
      if (rEl && rEl._wlRoot) {
        try {
          rEl._wlRoot.unmount();
        } catch {}
        delete rEl._wlRoot;
      }
      document.body.style.overflow = '';
      // Remove route-specific Vite stylesheets when unmounting so styles don't leak into platform pages
      const dynamicLinks = document.querySelectorAll(
        'link[rel="stylesheet"][href^="/assets/"]:not([href="/assets/index-DSYFP3J2.css"])'
      );
      dynamicLinks.forEach((lnk) => lnk.parentNode?.removeChild(lnk));
    };
  }, [routeKey]);

  return <div id="root" className="min-h-screen w-full" />;
}
