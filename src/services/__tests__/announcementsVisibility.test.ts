/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  announcementsService,
  isMemberTargetedAnnouncement,
} from '../announcements/announcements.service';
import { APP_CONFIG } from '../../config/app.config';
import { apiClient } from '../api/client';

describe('Announcements Visibility & Member-Target Safeguard Service', () => {
  const originalUseMock = APP_CONFIG.features.useMockServices;

  beforeEach(() => {
    APP_CONFIG.features.useMockServices = originalUseMock;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    APP_CONFIG.features.useMockServices = originalUseMock;
  });

  it('detects member-targeted audiences cleanly while treating general/all as non-targeted', () => {
    expect(isMemberTargetedAnnouncement('all')).toBe(false);
    expect(isMemberTargetedAnnouncement('general')).toBe(false);
    expect(isMemberTargetedAnnouncement({ targetAudience: 'all' })).toBe(false);
    expect(isMemberTargetedAnnouncement('members')).toBe(true);
    expect(isMemberTargetedAnnouncement('members_only')).toBe(true);
    expect(isMemberTargetedAnnouncement('subgroup')).toBe(true);
    expect(isMemberTargetedAnnouncement('executives')).toBe(true);
    expect(isMemberTargetedAnnouncement({ isMemberTargeted: true })).toBe(true);
  });

  it('persists isPublic: true on general announcements and isPublic: false when omitted', async () => {
    APP_CONFIG.features.useMockServices = false;
    const postSpy = vi.spyOn(apiClient, 'post').mockResolvedValue({
      data: {
        id: 'ann-pub-1',
        title: 'Sunday Service Time',
        message: 'Join us at 8:00 AM',
        isPublic: true,
        status: 'Draft',
      },
    } as any);

    const created = await announcementsService.createAnnouncement({
      title: 'Sunday Service Time',
      message: 'Join us at 8:00 AM',
      isPublic: true,
    });

    expect(postSpy).toHaveBeenCalledWith(
      '/api/announcements',
      expect.objectContaining({ isPublic: true })
    );
    expect(created.isPublic).toBe(true);
    expect(created.status).toBe('Draft');

    postSpy.mockResolvedValueOnce({
      data: {
        id: 'ann-priv-1',
        title: 'Internal Notice',
        message: 'Portal only',
        isPublic: false,
        status: 'Draft',
      },
    } as any);

    const internal = await announcementsService.createAnnouncement({
      title: 'Internal Notice',
      message: 'Portal only',
      isPublic: false,
    });

    expect(postSpy).toHaveBeenLastCalledWith(
      '/api/announcements',
      expect.objectContaining({ isPublic: false })
    );
    expect(internal.isPublic).toBe(false);
  });

  it('blocks createAnnouncement and editRevision when member-targeted has isPublic: true', async () => {
    APP_CONFIG.features.useMockServices = false;
    const postSpy = vi.spyOn(apiClient, 'post');
    const putSpy = vi.spyOn(apiClient, 'put');

    await expect(
      announcementsService.createAnnouncement({
        title: 'Members Meeting',
        message: 'Private agenda',
        targetAudience: 'members',
        isPublic: true,
      })
    ).rejects.toThrow('Member-targeted announcements cannot be shown on the public website.');

    await expect(
      announcementsService.editRevision('ann-1', {
        title: 'Exec Briefing',
        message: 'Private briefing',
        targetAudience: 'executives',
        isPublic: true,
      })
    ).rejects.toThrow('Member-targeted announcements cannot be shown on the public website.');

    expect(postSpy).not.toHaveBeenCalled();
    expect(putSpy).not.toHaveBeenCalled();
  });

  it('forces normalized isPublic to false if backend ever returns member-targeted with isPublic: true', async () => {
    APP_CONFIG.features.useMockServices = false;
    vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: [
        {
          id: 'ann-legacy-targeted',
          title: 'Subgroup Rehearsal',
          message: 'Choir members only',
          targetAudience: 'subgroup',
          isPublic: true,
          status: 'Published',
        },
      ],
    } as any);

    const items = await announcementsService.getAnnouncements();
    expect(items).toHaveLength(1);
    expect(items[0].isMemberTargeted).toBe(true);
    expect(items[0].isPublic).toBe(false);
  });
});
