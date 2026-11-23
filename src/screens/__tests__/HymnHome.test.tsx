/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { APP_CONFIG } from '../../config/app.config';
import { apiClient } from '../../services/api/client';
import HymnHome from '../HymnHome';

describe('HymnHome live-mode resilience', () => {
  const originalUseMock = APP_CONFIG.features.useMockServices;

  beforeEach(() => {
    APP_CONFIG.features.useMockServices = false;
    vi.restoreAllMocks();
  });

  afterEach(() => {
    APP_CONFIG.features.useMockServices = originalUseMock;
    vi.restoreAllMocks();
  });

  it('renders prebundled SOP hymns without console.error or error banner when /api/hymns returns 404', async () => {
    const getSpy = vi.spyOn(apiClient, 'get').mockRejectedValue({
      statusCode: 404,
      code: 'HTTP_ERROR',
      message: 'API Error 404: ',
    });
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    render(
      <MemoryRouter>
        <HymnHome
          isOfflineSimulated={false}
          onToggleOffline={() => {}}
          bookmarkedHymnIds={['sop-12']}
        />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getAllByText('Arise, Shine!').length).toBeGreaterThan(0);
    });

    expect(document.getElementById('hymn-error-state')).toBeNull();
    expect(errorSpy).not.toHaveBeenCalled();
    expect(getSpy).toHaveBeenCalledTimes(2);
  });
});
