import { useEffect, useRef } from 'react';

declare global {
  interface Window {
    hcaptcha?: {
      render(
        container: string | HTMLElement,
        params: Record<string, string>,
      ): string;
      getResponse(widgetId?: string): string;
      reset(widgetId?: string): void;
      remove?(widgetId: string): void;
    };
    onHcaptchaLoad?: () => void;
    __TAHTI_HCAPTCHA_SITEKEY?: string;
  }
}

const SITE_KEY = () =>
  (typeof window !== 'undefined'
    ? window.__TAHTI_HCAPTCHA_SITEKEY
    : undefined) ||
  import.meta.env.VITE_HCAPTCHA_SITEKEY ||
  '';

/** Load/render hCaptcha when a site key is configured. */
export function useHcaptcha(enabled: boolean) {
  const captchaRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | undefined>(undefined);
  const siteKey = SITE_KEY();
  const configured = Boolean(siteKey);

  useEffect(() => {
    if (!enabled || !configured) {
      return;
    }

    let cancelled = false;
    let frame = 0;

    const render = () => {
      if (cancelled || !captchaRef.current || !window.hcaptcha) {
        return false;
      }
      if (widgetIdRef.current != null) {
        return true;
      }
      widgetIdRef.current = window.hcaptcha.render(captchaRef.current, {
        sitekey: siteKey,
        theme: 'dark',
        size: 'compact',
      });
      return true;
    };

    const forgetWidget = () => {
      cancelled = true;
      if (frame) {
        window.cancelAnimationFrame(frame);
      }
      const id = widgetIdRef.current;
      widgetIdRef.current = undefined;
      if (id != null) {
        window.hcaptcha?.remove?.(id);
      }
    };

    const tryRender = () => {
      if (render()) {
        return;
      }
      frame = window.requestAnimationFrame(tryRender);
    };

    if (window.hcaptcha) {
      tryRender();
      return forgetWidget;
    }

    window.onHcaptchaLoad = tryRender;
    if (!document.querySelector('script[data-tahti-hcaptcha]')) {
      const script = document.createElement('script');
      script.src =
        'https://js.hcaptcha.com/1/api.js?onload=onHcaptchaLoad&render=explicit';
      script.async = true;
      script.defer = true;
      script.dataset.tahtiHcaptcha = '1';
      document.head.appendChild(script);
    }
    return forgetWidget;
  }, [enabled, configured, siteKey]);

  function getToken(): string | undefined {
    if (!configured || !window.hcaptcha) {
      return undefined;
    }
    const token = window.hcaptcha.getResponse(widgetIdRef.current);
    return token || undefined;
  }

  function reset() {
    window.hcaptcha?.reset(widgetIdRef.current);
  }

  return { captchaRef, configured, getToken, reset };
}
