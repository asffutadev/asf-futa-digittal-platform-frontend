/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Validates and sanitizes a URL to prevent JavaScript execution (XSS via javascript: or data: URIs).
 * Permitted schemes: http, https, mailto, tel, or relative application paths (/path, #anchor).
 */
export function sanitizeUrl(url?: string | null, fallback = '#'): string {
  if (!url || typeof url !== 'string') {
    return fallback;
  }

  const trimmed = url.trim();
  if (!trimmed) {
    return fallback;
  }

  // Allow relative URLs and anchors
  if (trimmed.startsWith('/') || trimmed.startsWith('#') || trimmed.startsWith('?')) {
    // Prevent protocol-relative URLs (e.g. //attacker.com)
    if (trimmed.startsWith('//')) {
      return fallback;
    }
    return trimmed;
  }

  // Remove whitespace and control characters to detect obfuscated protocols
  const cleaned = trimmed.replace(/[\u0000-\u001F\u007F-\u009F\s]+/g, '');

  // Disallow javascript:, data:, vbscript: pseudo-protocols
  if (/^(javascript|data|vbscript):/i.test(cleaned)) {
    return fallback;
  }

  // Validate scheme against allowed whitelist
  try {
    const parsed = new URL(trimmed, 'https://placeholder.invalid');
    const allowedProtocols = ['http:', 'https:', 'mailto:', 'tel:'];
    if (allowedProtocols.includes(parsed.protocol)) {
      return trimmed;
    }
  } catch {
    // If URL parsing fails, check if it's a relative URL without leading slash
    if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
      return `/${trimmed}`;
    }
  }

  return fallback;
}

/**
 * Safely resolves an internal post-authentication redirect path from React Router
 * location state (e.g., `{ from: { pathname, search, hash } }`), rejecting external,
 * protocol-relative, and auth-loop paths.
 */
export function resolveSafePostAuthPath(state: unknown, fallback = '/home'): string {
  const rawFrom = (
    state as { from?: { pathname?: string; search?: string; hash?: string } | string } | null | undefined
  )?.from;

  const candidate =
    typeof rawFrom === 'string'
      ? rawFrom
      : rawFrom && typeof rawFrom === 'object' && typeof rawFrom.pathname === 'string'
      ? `${rawFrom.pathname}${rawFrom.search || ''}${rawFrom.hash || ''}`
      : '';

  if (
    !candidate ||
    !candidate.startsWith('/') ||
    candidate.startsWith('//') ||
    candidate.startsWith('/sign-in') ||
    candidate.startsWith('/login') ||
    candidate.startsWith('/register') ||
    candidate.startsWith('/welcome-back') ||
    candidate.startsWith('/check-email')
  ) {
    return fallback;
  }

  return candidate;
}

/**
 * Returns security attributes for external links (rel="noopener noreferrer").
 */
export function getSafeAnchorProps(url?: string | null, openExternalInNewTab = true) {
  const safeUrl = sanitizeUrl(url);
  const isExternal = /^https?:\/\//i.test(safeUrl);

  if (isExternal && openExternalInNewTab) {
    return {
      href: safeUrl,
      target: '_blank',
      rel: 'noopener noreferrer',
    };
  }

  return {
    href: safeUrl,
  };
}

/**
 * Neutralizes Formula Injection / CSV Injection (CWE-1236) in CSV fields.
 * If a cell starts with =, +, -, @, \t, or \r (with an exception for pure numeric negative values
 * so legitimate negative numbers are not corrupted), it prepends a single quote (')
 * so spreadsheet software (Excel, Google Sheets, LibreOffice) renders it as text.
 */
export function sanitizeCsvCell(value: unknown): string {
  if (value === null || value === undefined) {
    return '';
  }

  if (typeof value === 'number') {
    return String(value);
  }

  const stringVal = String(value);

  // Preserve pure negative numbers (e.g., "-42", "-3.14") while neutralizing formulas (e.g., "-5+2", "-cmd|...")
  if (/^\s*-\d+(\.\d+)?\s*$/.test(stringVal)) {
    return stringVal;
  }

  if (/^[\s]*[=+\-@\t\r]/.test(stringVal)) {
    return `'${stringVal}`;
  }

  return stringVal;
}

/**
 * Serializes a single CSV cell following RFC 4180 quoting rules after applying
 * CWE-1236 formula injection sanitization.
 * Quotes the field and doubles internal double-quotes if the field contains
 * commas, double-quotes, carriage returns, or newlines.
 */
export function serializeCsvCell(value: unknown): string {
  const sanitized = sanitizeCsvCell(value);
  if (/[",\r\n]/.test(sanitized)) {
    return `"${sanitized.replace(/"/g, '""')}"`;
  }
  return sanitized;
}

/**
 * Serializes an array of values into a single RFC 4180 CSV line with formula sanitization.
 */
export function serializeCsvRow(values: readonly unknown[]): string {
  return values.map(serializeCsvCell).join(',');
}

/**
 * Serializes headers and data rows into a complete RFC 4180 CSV document.
 */
export function serializeCsv(headers: readonly string[], rows: ReadonlyArray<readonly unknown[]>): string {
  const headerLine = headers.map((h) => serializeCsvCell(h)).join(',');
  const dataLines = rows.map((row) => serializeCsvRow(row));
  return [headerLine, ...dataLines].join('\n');
}

/**
 * Escapes HTML entities to defend against reflected or stored markup injection.
 */
export function escapeHtml(str: string): string {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
