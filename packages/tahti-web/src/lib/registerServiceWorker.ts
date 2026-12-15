type ServiceWorkerHost = {
  isSecureContext: boolean;
  navigator: {
    serviceWorker?: { register: (url: string) => Promise<unknown> };
  };
  document: { readyState: DocumentReadyState };
  addEventListener: (type: 'load', listener: () => void) => void;
};

export function shouldRegisterServiceWorker(
  host: ServiceWorkerHost,
  mode: string,
): boolean {
  return (
    mode === 'production' &&
    host.isSecureContext &&
    Boolean(host.navigator.serviceWorker) &&
    !globalThis.__TAHTI_NATIVE_CAPABILITIES__
  );
}

export function registerServiceWorker(
  host: ServiceWorkerHost,
  mode: string,
): void {
  if (!shouldRegisterServiceWorker(host, mode)) {
    return;
  }
  const register = () => {
    void host.navigator.serviceWorker?.register('/sw.js').catch(() => {});
  };
  if (host.document.readyState === 'complete') {
    register();
    return;
  }
  host.addEventListener('load', register);
}
