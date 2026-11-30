/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AdminMediaLibrary } from '../AdminMediaLibrary';
import { AdminBibleStudyDashboard } from '../AdminBibleStudyDashboard';
import { AdminSettings } from '../AdminSettings';
import { adminMediaService } from '../../../services/media/media.service';
import { bibleStudyService } from '../../../services/bibleStudy/bibleStudy.service';
import { APP_CONFIG } from '../../../config/app.config';
import { computeEffectivePermissions } from '../../../data/adminData';
import { PermissionKey } from '../../../types/adminTypes';
import { THEME_STORAGE_KEY } from '../../../utils/theme';

const mockNavigate = vi.fn();
let mockOutletContext: any = {};

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
    useOutletContext: () => mockOutletContext,
  };
});

describe('Admin Remediation: Media Vault, Bible Study Cleanup, Theme Mode & Notification Channels', () => {
  const originalUseMock = APP_CONFIG.features.useMockServices;

  beforeEach(() => {
    vi.restoreAllMocks();
    vi.clearAllMocks();
    localStorage.clear();
    document.documentElement.classList.remove('dark');
    document.documentElement.removeAttribute('data-theme');
    APP_CONFIG.features.useMockServices = originalUseMock;
  });

  afterEach(() => {
    APP_CONFIG.features.useMockServices = originalUseMock;
    document.documentElement.classList.remove('dark');
  });

  describe('AdminMediaLibrary database integration', () => {
    it('renders truthful empty state with zero hardcoded Unsplash mock photos when database is empty', async () => {
      vi.spyOn(adminMediaService, 'getMediaAssets').mockResolvedValue([]);
      mockOutletContext = { addAuditLog: vi.fn() };

      render(
        <MemoryRouter>
          <AdminMediaLibrary />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(document.getElementById('media-library-empty')).toBeInTheDocument();
      });

      expect(screen.getByText('No Media Assets Uploaded Yet')).toBeInTheDocument();
      expect(screen.queryByText('Campfire Devotionals')).not.toBeInTheDocument();
      expect(screen.queryByText('Youth Retreat 2024')).not.toBeInTheDocument();
    });

    it('renders media items returned from the database service', async () => {
      vi.spyOn(adminMediaService, 'getMediaAssets').mockResolvedValue([
        {
          id: 'db-media-1',
          url: 'https://cdn.example.com/fellowship-choir.jpg',
          title: 'Sunday Choir Ministration',
          format: 'jpg',
          mimeType: 'image/jpeg',
          bytes: 512000,
          width: 1200,
          height: 800,
          altText: 'ASF Choir singing',
          createdAt: '2026-11-28T10:00:00.000Z',
        },
      ]);
      mockOutletContext = { addAuditLog: vi.fn() };

      render(
        <MemoryRouter>
          <AdminMediaLibrary />
        </MemoryRouter>
      );

      expect(await screen.findByText('Sunday Choir Ministration')).toBeInTheDocument();
      expect(screen.getByText('1200 × 800px')).toBeInTheDocument();
      expect(screen.getByText('500 KB')).toBeInTheDocument();
    });
  });

  describe('AdminBibleStudyDashboard cleanup', () => {
    it('does not render Cell Facilitators or Discussion Facilitators directory cards', async () => {
      vi.spyOn(bibleStudyService, 'getStudies').mockResolvedValue([]);
      mockOutletContext = { activeRole: 'Publicity Coordinator' };

      render(
        <MemoryRouter>
          <AdminBibleStudyDashboard />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByText('Bible Study Outlines & Curriculum')).toBeInTheDocument();
      });

      expect(screen.queryByText(/Cell Facilitators/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/Discussion Facilitators/i)).not.toBeInTheDocument();

      // Clarifies manual series creation
      fireEvent.click(document.getElementById('bs-create-series-btn')!);
      expect(screen.getByText('Create Bible Study Series (Manual)')).toBeInTheDocument();
      expect(screen.getByText(/without uploading a syllabus PDF/i)).toBeInTheDocument();
    });
  });

  describe('AdminSettings Light/Dark/System theme & truthful Notification Channels', () => {
    it('switches Light, Dark, and System themes immediately and persists selection', () => {
      const pubPerms = computeEffectivePermissions('Publicity Coordinator');
      mockOutletContext = {
        activeRole: 'Publicity Coordinator',
        contentItems: [],
        members: [],
        userRoles: ['publicity'],
        hasPermission: (key: PermissionKey) => Boolean(pubPerms[key]),
        addAuditLog: vi.fn(),
      };

      render(
        <MemoryRouter>
          <AdminSettings />
        </MemoryRouter>
      );

      fireEvent.click(document.getElementById('theme-mode-dark-btn')!);
      expect(document.documentElement.classList.contains('dark')).toBe(true);
      expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
      expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('Dark');

      fireEvent.click(document.getElementById('theme-mode-light-btn')!);
      expect(document.documentElement.classList.contains('dark')).toBe(false);
      expect(document.documentElement.getAttribute('data-theme')).toBe('light');
      expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('Light');

      fireEvent.click(document.getElementById('theme-mode-system-btn')!);
      expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('System');

      // Truthful notification channels (no disconnected fake email/app-push checkboxes)
      expect(screen.getByText('Transactional Account Emails')).toBeInTheDocument();
      expect(screen.queryByText('Receive email alerts for published announcements and assigned duties.')).not.toBeInTheDocument();
    });
  });
});
