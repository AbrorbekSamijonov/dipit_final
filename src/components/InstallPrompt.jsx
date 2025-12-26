import { useEffect, useState } from 'react';
import { getDeferredPrompt, clearDeferredPrompt } from '../main';

// Simple helper to detect if the app is already installed
const isAppInstalled = () => {
  if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) {
    return true;
  }

  // iOS Safari
  if (window.navigator.standalone) {
    return true;
  }

  return false;
};

function InstallPrompt() {
  const [installAvailable, setInstallAvailable] = useState(false);
  const [installed, setInstalled] = useState(isAppInstalled());

  useEffect(() => {
    if (installed) return;

    const handleAvailable = () => {
      if (!isAppInstalled()) {
        setInstallAvailable(true);
      }
    };

    window.addEventListener('pwa-install-available', handleAvailable);

    // Also check on mount in case the event fired before this component loaded
    if (getDeferredPrompt() && !isAppInstalled()) {
      setInstallAvailable(true);
    }

    // Listen for appinstalled event to hide the banner once installed
    const handleInstalled = () => {
      setInstalled(true);
      setInstallAvailable(false);
      clearDeferredPrompt();
    };

    window.addEventListener('appinstalled', handleInstalled);

    return () => {
      window.removeEventListener('pwa-install-available', handleAvailable);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, [installed]);

  const handleInstallClick = async () => {
    const promptEvent = getDeferredPrompt();
    if (!promptEvent) {
      setInstallAvailable(false);
      return;
    }

    // Show the native install prompt
    promptEvent.prompt();

    const { outcome } = await promptEvent.userChoice;

    if (outcome === 'accepted') {
      console.log('✅ User accepted the PWA install prompt');
      setInstallAvailable(false);
    } else {
      console.log('ℹ️ User dismissed the PWA install prompt');
    }

    // The prompt can only be used once
    clearDeferredPrompt();
  };

  if (!installAvailable || installed) {
    return null;
  }

  return (
    <div className="fixed bottom-4 inset-x-4 z-50 bg-white/95 text-black rounded-2xl px-4 py-3 shadow-xl flex items-center justify-between gap-3">
      <div className="flex flex-col text-sm">
        <span className="font-semibold">Install DipIt</span>
        <span className="text-xs text-gray-700">
          Add DipIt to your home screen for a faster, full-screen experience.
        </span>
      </div>
      <button
        onClick={handleInstallClick}
        className="bg-black text-white text-xs font-semibold px-4 py-2 rounded-full"
      >
        Add
      </button>
    </div>
  );
}

export default InstallPrompt;


