/**
 * Privacy-first Plausible-compatible analytics helper.
 * Respects user opt-out in UserPreferences and runs zero external scripts unless VITE_PLAUSIBLE_DOMAIN is configured.
 */
declare global {
  interface Window {
    plausible?: (eventName: string, options?: { props?: Record<string, string | number | boolean> }) => void;
  }
}

let analyticsOptOut = false;

export function setAnalyticsOptOut(optOut: boolean): void {
  analyticsOptOut = optOut;
}

export function initPlausibleAnalytics(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const domain = import.meta.env.VITE_PLAUSIBLE_DOMAIN as string | undefined;
  if (!domain || analyticsOptOut) return;
  if (document.querySelector('script[data-codedstrong-plausible]')) return;

  const script = document.createElement('script');
  script.defer = true;
  script.dataset.domain = domain;
  script.dataset.codedstrongPlausible = 'true';
  script.src = 'https://plausible.io/js/script.js';
  document.head.appendChild(script);
}

export function trackEvent(
  eventName: string,
  props?: Record<string, string | number | boolean>,
): void {
  if (typeof window === 'undefined' || analyticsOptOut) return;
  try {
    if (typeof window.plausible === 'function') {
      window.plausible(eventName, props ? { props } : undefined);
    }
  } catch {
    // Analytics must never interrupt UX
  }
}
