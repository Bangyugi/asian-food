import { useState, useEffect } from 'react';

/**
 * Check if matchMedia is available (not available in some test environments)
 */
function getMatchMedia(query: string): MediaQueryList | null {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return null;
  }
  return window.matchMedia(query);
}

/**
 * Hook to detect if the user prefers reduced motion.
 * Returns true if the user has enabled the "prefers-reduced-motion" setting.
 */
export function useReducedMotion(): boolean {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() => {
    const mediaQuery = getMatchMedia('(prefers-reduced-motion: reduce)');
    return mediaQuery?.matches ?? false;
  });

  useEffect(() => {
    const mediaQuery = getMatchMedia('(prefers-reduced-motion: reduce)');
    if (!mediaQuery) return;

    const handleChange = (event: MediaQueryListEvent) => {
      setPrefersReducedMotion(event.matches);
    };

    // Listen for changes
    mediaQuery.addEventListener('change', handleChange);

    return () => {
      mediaQuery.removeEventListener('change', handleChange);
    };
  }, []);

  return prefersReducedMotion;
}
