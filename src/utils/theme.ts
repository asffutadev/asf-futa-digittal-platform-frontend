/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type ThemePreference = 'Light' | 'Dark' | 'System';
export type ResolvedTheme = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'asf_theme_preference';

export function isValidThemePreference(value: unknown): value is ThemePreference {
  return value === 'Light' || value === 'Dark' || value === 'System';
}

export function getStoredTheme(): ThemePreference {
  if (typeof window === 'undefined') return 'Light';
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (isValidThemePreference(saved)) {
      return saved;
    }
  } catch {
    // Ignore storage read errors in restricted environments
  }
  return 'Light';
}

export function resolveEffectiveTheme(preference: ThemePreference): ResolvedTheme {
  if (preference === 'Dark') return 'dark';
  if (preference === 'Light') return 'light';

  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    try {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  }

  return 'light';
}

export function applyThemePreference(preference: ThemePreference): ResolvedTheme {
  const resolved = resolveEffectiveTheme(preference);

  if (typeof document !== 'undefined' && document.documentElement) {
    const root = document.documentElement;
    if (resolved === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.setAttribute('data-theme', resolved);
    root.setAttribute('data-theme-preference', preference);
    root.style.colorScheme = resolved;
  }

  return resolved;
}

export function setStoredTheme(preference: ThemePreference): ResolvedTheme {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, preference);
    } catch {
      // Ignore storage write errors in restricted environments
    }
  }
  return applyThemePreference(preference);
}

export function initTheme(): () => void {
  const initialPreference = getStoredTheme();
  applyThemePreference(initialPreference);

  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return () => {};
  }

  const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
  const handleSystemThemeChange = () => {
    const current = getStoredTheme();
    if (current === 'System') {
      applyThemePreference('System');
    }
  };

  if (typeof mediaQuery.addEventListener === 'function') {
    mediaQuery.addEventListener('change', handleSystemThemeChange);
    return () => mediaQuery.removeEventListener('change', handleSystemThemeChange);
  }

  if (typeof mediaQuery.addListener === 'function') {
    mediaQuery.addListener(handleSystemThemeChange);
    return () => mediaQuery.removeListener(handleSystemThemeChange);
  }

  return () => {};
}
