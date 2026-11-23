/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect } from 'vitest';
import {
  sanitizeUrl,
  resolveSafePostAuthPath,
  getSafeAnchorProps,
  sanitizeCsvCell,
  serializeCsvCell,
  serializeCsvRow,
  serializeCsv,
  escapeHtml,
} from '../security';
import {
  formatHandoverRowsToCsv,
  HANDOVER_CSV_TEMPLATE,
  HANDOVER_CSV_HEADER_LINE,
} from '../../services/handover/handover.service';

describe('Security Utilities', () => {
  describe('sanitizeUrl', () => {
    it('allows valid relative URLs and anchor hashes', () => {
      expect(sanitizeUrl('/events')).toBe('/events');
      expect(sanitizeUrl('#visit')).toBe('#visit');
      expect(sanitizeUrl('#/bible')).toBe('#/bible');
      expect(sanitizeUrl('/bible/read/GEN/1')).toBe('/bible/read/GEN/1');
      expect(sanitizeUrl('?q=search')).toBe('?q=search');
      expect(sanitizeUrl('events/upcoming')).toBe('events/upcoming');
    });

    it('allows valid absolute http, https, mailto, and tel URLs', () => {
      expect(sanitizeUrl('https://asf-futa.org/events')).toBe('https://asf-futa.org/events');
      expect(sanitizeUrl('http://example.com')).toBe('http://example.com');
      expect(sanitizeUrl('mailto:contact@asf-futa.org')).toBe('mailto:contact@asf-futa.org');
      expect(sanitizeUrl('tel:+2348012345678')).toBe('tel:+2348012345678');
    });

    it('blocks and replaces javascript: pseudo-protocol URIs including case and whitespace/control-char obfuscation', () => {
      expect(sanitizeUrl('javascript:alert(1)')).toBe('#');
      expect(sanitizeUrl('JAVASCRIPT:alert(document.cookie)')).toBe('#');
      expect(sanitizeUrl('JaVaScRiPt:alert(1)')).toBe('#');
      expect(sanitizeUrl('javascript :alert(1)')).toBe('#');
      expect(sanitizeUrl('   javascript:alert(1)')).toBe('#');
      expect(sanitizeUrl('java\u0000script:alert(1)')).toBe('#');
      expect(sanitizeUrl('java\t\n\rscript:alert(1)')).toBe('#');
      expect(sanitizeUrl('\u0001\u001Fjavascript:alert(1)')).toBe('#');
    });

    it('blocks data: and vbscript: URIs including case and obfuscation', () => {
      expect(sanitizeUrl('data:text/html,<script>alert(1)</script>')).toBe('#');
      expect(sanitizeUrl('DATA:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==')).toBe('#');
      expect(sanitizeUrl('d\ta\nt\ra:text/html,alert(1)')).toBe('#');
      expect(sanitizeUrl('vbscript:msgbox("test")')).toBe('#');
      expect(sanitizeUrl('VBSCRIPT:exec')).toBe('#');
      expect(sanitizeUrl('vb\u0000script:msgbox(1)')).toBe('#');
    });

    it('blocks protocol-relative URLs that could facilitate open redirects', () => {
      expect(sanitizeUrl('//attacker.com/malicious')).toBe('#');
      expect(sanitizeUrl('   //attacker.com/malicious')).toBe('#');
      expect(sanitizeUrl('///attacker.com')).toBe('#');
    });

    it('handles empty, null, or undefined values gracefully', () => {
      expect(sanitizeUrl('')).toBe('#');
      expect(sanitizeUrl(null)).toBe('#');
      expect(sanitizeUrl(undefined)).toBe('#');
      expect(sanitizeUrl('   ')).toBe('#');
    });

    it('uses custom fallback when provided', () => {
      expect(sanitizeUrl('javascript:void(0)', '/home')).toBe('/home');
    });
  });

  describe('getSafeAnchorProps', () => {
    it('adds rel="noopener noreferrer" and target="_blank" for external links', () => {
      const props = getSafeAnchorProps('https://maps.google.com/?q=asf');
      expect(props.href).toBe('https://maps.google.com/?q=asf');
      expect(props.target).toBe('_blank');
      expect(props.rel).toBe('noopener noreferrer');
    });

    it('does not add target="_blank" for internal application paths, anchors, mailto, or tel', () => {
      expect(getSafeAnchorProps('/bible-study')).toEqual({ href: '/bible-study' });
      expect(getSafeAnchorProps('#visit')).toEqual({ href: '#visit' });
      expect(getSafeAnchorProps('mailto:info@asf-futa.org')).toEqual({ href: 'mailto:info@asf-futa.org' });
      expect(getSafeAnchorProps('tel:+2348012345678')).toEqual({ href: 'tel:+2348012345678' });
    });

    it('neutralizes malicious URLs in anchor props', () => {
      expect(getSafeAnchorProps('javascript:alert(1)')).toEqual({ href: '#' });
      expect(getSafeAnchorProps('//evil.example.com')).toEqual({ href: '#' });
    });
  });

  describe('sanitizeCsvCell & serializeCsv (Formula Injection / CWE-1236 & RFC 4180)', () => {
    it('prepends a single quote to cells beginning with =, +, -, @, \\t, or \\r', () => {
      expect(sanitizeCsvCell('=1+1')).toBe("'=1+1");
      expect(sanitizeCsvCell('+cmd|/c calc')).toBe("'+cmd|/c calc");
      expect(sanitizeCsvCell('-5+2')).toBe("'-5+2");
      expect(sanitizeCsvCell('-cmd|/c calc')).toBe("'-cmd|/c calc");
      expect(sanitizeCsvCell('@SUM(A1:A10)')).toBe("'@SUM(A1:A10)");
      expect(sanitizeCsvCell('\t=cmd')).toBe("'\t=cmd");
      expect(sanitizeCsvCell('\r=cmd')).toBe("'\r=cmd");
      expect(sanitizeCsvCell('  =1+1')).toBe("'  =1+1");
    });

    it('preserves normal negative numbers and ordinary hyphenated text without corruption', () => {
      expect(sanitizeCsvCell(-42)).toBe('-42');
      expect(sanitizeCsvCell(-3.14)).toBe('-3.14');
      expect(sanitizeCsvCell('-42')).toBe('-42');
      expect(sanitizeCsvCell('-3.14')).toBe('-3.14');
      expect(sanitizeCsvCell('Jean-Luc Picard')).toBe('Jean-Luc Picard');
      expect(sanitizeCsvCell('2025-2026 Academic Session')).toBe('2025-2026 Academic Session');
      expect(sanitizeCsvCell('Vice-President')).toBe('Vice-President');
    });

    it('leaves standard text and numerical cells unchanged', () => {
      expect(sanitizeCsvCell('John Doe')).toBe('John Doe');
      expect(sanitizeCsvCell('300 Level')).toBe('300 Level');
      expect(sanitizeCsvCell('Bible Study Coordinator')).toBe('Bible Study Coordinator');
      expect(sanitizeCsvCell(123)).toBe('123');
      expect(sanitizeCsvCell('')).toBe('');
      expect(sanitizeCsvCell(null)).toBe('');
      expect(sanitizeCsvCell(undefined)).toBe('');
    });

    it('properly quotes values containing commas, quotes, escaped quotes, and line breaks while sanitizing formulas', () => {
      expect(serializeCsvCell('Doe, John')).toBe('"Doe, John"');
      expect(serializeCsvCell('Sam "The Rock" Luke')).toBe('"Sam ""The Rock"" Luke"');
      expect(serializeCsvCell('Line 1\nLine 2')).toBe('"Line 1\nLine 2"');
      expect(serializeCsvCell('Line 1\r\nLine 2')).toBe('"Line 1\r\nLine 2"');
      expect(serializeCsvCell('=HYPERLINK("http://evil.com","Click")')).toBe(
        '"\'=HYPERLINK(""http://evil.com"",""Click"")"'
      );
      expect(serializeCsvCell('\r=cmd')).toBe('"\'\r=cmd"');
    });

    it('serializes complete handover CSV rows and template through serializeCsv', () => {
      expect(HANDOVER_CSV_TEMPLATE.startsWith(HANDOVER_CSV_HEADER_LINE)).toBe(true);
      const customCsv = formatHandoverRowsToCsv([
        {
          name: '=cmd|/c calc',
          academicLevel: '300 Level',
          subgroup: 'Bible Study',
          office: 'Vice-President, Administration',
        },
      ]);
      expect(customCsv).toBe(
        'name,academicLevel,subgroup,office\n\'=cmd|/c calc,300 Level,Bible Study,"Vice-President, Administration"'
      );
      expect(serializeCsvRow(['@SUM(1,2)', 'Normal-Hyphen', -10])).toBe(
        '"\'@SUM(1,2)",Normal-Hyphen,-10'
      );
    });
  });

  describe('escapeHtml', () => {
    it('escapes dangerous HTML characters', () => {
      expect(escapeHtml('<script>alert("XSS")</script>')).toBe(
        '&lt;script&gt;alert(&quot;XSS&quot;)&lt;/script&gt;'
      );
      expect(escapeHtml("Tom & Jerry's")).toBe('Tom &amp; Jerry&#039;s');
    });
  });

  describe('resolveSafePostAuthPath', () => {
    it('restores safe internal object location state with search and hash', () => {
      expect(
        resolveSafePostAuthPath({
          from: { pathname: '/admin/analytics', search: '?session=2025', hash: '#overview' },
        })
      ).toBe('/admin/analytics?session=2025#overview');
      expect(resolveSafePostAuthPath({ from: '/admin/dashboard' })).toBe('/admin/dashboard');
    });

    it('falls back to /home for missing state, external/protocol-relative paths, or auth loops', () => {
      expect(resolveSafePostAuthPath(null)).toBe('/home');
      expect(resolveSafePostAuthPath(undefined)).toBe('/home');
      expect(resolveSafePostAuthPath({ from: 'https://evil.example.com' })).toBe('/home');
      expect(resolveSafePostAuthPath({ from: '//evil.example.com' })).toBe('/home');
      expect(resolveSafePostAuthPath({ from: { pathname: '/sign-in' } })).toBe('/home');
      expect(resolveSafePostAuthPath({ from: { pathname: '/login' } })).toBe('/home');
      expect(resolveSafePostAuthPath({ from: { pathname: '/register' } })).toBe('/home');
      expect(resolveSafePostAuthPath({ from: { pathname: '/welcome-back' } })).toBe('/home');
      expect(resolveSafePostAuthPath({ from: { pathname: '/check-email' } })).toBe('/home');
    });
  });
});
