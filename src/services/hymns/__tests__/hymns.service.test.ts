/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { hymnsService } from '../hymns.service';
import { APP_CONFIG } from '../../../config/app.config';
import { apiClient } from '../../api/client';

describe('Hymns Service', () => {
  it('retrieves all hymns', async () => {
    const hymns = await hymnsService.getHymns();
    expect(hymns).toBeDefined();
    expect(hymns.length).toBeGreaterThan(0);
    expect(hymns.some(h => h.number === 201)).toBe(true);
  });

  it('retrieves hymn by ID and by Number', async () => {
    const hymnById = await hymnsService.getHymnById('sop-201');
    expect(hymnById).not.toBeNull();
    expect(hymnById?.title).toBe('Arise, Shine!');
    expect(hymnById?.number).toBe(201);

    const hymnByNum = await hymnsService.getHymnByNumber(201);
    expect(hymnByNum).not.toBeNull();
    expect(hymnByNum?.id).toBe('sop-201');

    const flexible = await hymnsService.getHymnByIdOrNumber('201');
    expect(flexible?.id).toBe('sop-201');
  });

  it('searches hymns by title and lyrics', async () => {
    const resultsTitle = await hymnsService.searchHymns('Arise');
    expect(resultsTitle.some(h => h.id === 'sop-201')).toBe(true);

    const resultsLyric = await hymnsService.searchHymns('cherubim');
    expect(resultsLyric.some(h => h.number === 1)).toBe(true);

    const resultsNumber = await hymnsService.searchHymns('201');
    expect(resultsNumber.some(h => h.number === 201)).toBe(true);
  });

  it('retrieves category summaries and distinct categories', async () => {
    const categories = await hymnsService.getCategories();
    expect(categories.length).toBeGreaterThan(0);
    expect(categories).toContain('Praise & Renewal');

    const summaries = await hymnsService.getCategorySummaries();
    expect(summaries.length).toBeGreaterThan(0);
    expect(summaries.find(s => s.name === 'Praise & Renewal')?.count).toBeGreaterThan(0);
  });

  it('retrieves today featured hymn', async () => {
    const today = await hymnsService.getTodayHymn();
    expect(today).not.toBeNull();
    expect(today?.isTodayService).toBe(true);
  });

  it('calculates adjacent hymns correctly for sequential browsing', async () => {
    const hymns = await hymnsService.getHymns();
    const sorted = [...hymns].sort((a, b) => a.number - b.number);
    const middleHymn = sorted[1];

    const adjacent = await hymnsService.getAdjacentHymns(middleHymn.number);
    expect(adjacent.prev).not.toBeNull();
    expect(adjacent.prev?.number).toBe(sorted[0].number);
    expect(adjacent.next).not.toBeNull();
    expect(adjacent.next?.number).toBe(sorted[2].number);
  });

  it('retrieves quick navigation numbers', async () => {
    const numbers = await hymnsService.getQuickNumbers();
    expect(numbers.length).toBeGreaterThan(0);
    expect(numbers).toContain(201);
    expect(numbers).toContain(1);
  });
});

describe('Hymns Service live-mode 404 fallback', () => {
  const originalUseMock = APP_CONFIG.features.useMockServices;

  beforeEach(() => {
    APP_CONFIG.features.useMockServices = false;
    vi.restoreAllMocks();
  });

  afterEach(() => {
    APP_CONFIG.features.useMockServices = originalUseMock;
    vi.restoreAllMocks();
  });

  it('falls back to prebundled SOP hymns when backend /api/hymns endpoints return 404', async () => {
    vi.spyOn(apiClient, 'get').mockRejectedValue({
      statusCode: 404,
      code: 'HTTP_ERROR',
      message: 'API Error 404: ',
    });

    const hymns = await hymnsService.getHymns();
    expect(hymns.length).toBeGreaterThan(0);
    expect(hymns.some(h => h.id === 'sop-201')).toBe(true);

    const today = await hymnsService.getTodayHymn();
    expect(today).not.toBeNull();

    const byId = await hymnsService.getHymnByIdOrNumber('sop-12');
    expect(byId?.title).toBe('Great Is Thy Faithfulness');

    const byNum = await hymnsService.getHymnByNumber(1);
    expect(byNum?.title).toContain('Holy, Holy, Holy');

    const searched = await hymnsService.searchHymns('Faithfulness');
    expect(searched.some(h => h.id === 'sop-12')).toBe(true);

    const categories = await hymnsService.getCategories();
    expect(categories).toContain('Praise & Renewal');
  });

  it('propagates unexpected 500 server errors when backend fails outside fallback codes', async () => {
    vi.spyOn(apiClient, 'get').mockRejectedValue({
      statusCode: 500,
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Database failure',
    });

    await expect(hymnsService.getHymns()).rejects.toMatchObject({
      statusCode: 500,
      code: 'INTERNAL_SERVER_ERROR',
    });
  });
});
