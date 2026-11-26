/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export * from './role';
export * from './user';
export * from './reminder';
export * from './event';
export * from './bible';
export * from './bibleStudy';
export * from './hymn';
export * from './academicSession';
export * from './fs';

export type AnnouncementCategory = 'General' | 'Service' | 'Bible Study' | 'Program' | 'Administrative' | 'Fellowship';

export type AnnouncementAudience =
  | 'all'
  | 'general'
  | 'public'
  | 'members'
  | 'members_only'
  | 'subgroup'
  | 'executives'
  | 'internal';

export interface StructuredAnnouncementAudience {
  gender: Array<'Male' | 'Female'>;
  subgroups: string[];
  levels: string[];
}

export interface Announcement {
  id: string;
  title: string;
  excerpt: string;
  content: string;
  message?: string;
  category: AnnouncementCategory;
  publishedAt: string;
  author: string;
  authorRole?: string;
  isRead?: boolean;
  priority?: 'Normal' | 'Important' | 'Urgent' | string;
  isUrgent?: boolean;
  isPublic?: boolean;
  targetAudience?: AnnouncementAudience | string;
  audience?: AnnouncementAudience | StructuredAnnouncementAudience | string;
  targetScope?: string;
  isMemberTargeted?: boolean;
  status?: 'Draft' | 'Pending Review' | 'Revision Requested' | 'Approved' | 'Published' | 'Archived';
  notes?: string;
  reviewNotes?: string;
  expiresAt?: string;
  createdAt?: string;
  updatedAt?: string;
  isPrebundledOffline?: boolean;
  imageUrl?: string;
  attachmentName?: string;
  attachmentSize?: string;
}

export interface ScriptureRef {
  ref: string;
  bookId: string;
  chapter: number;
  verse?: number;
  text?: string;
}

export interface FSChapter {
  id: string;
  chapterNumber: number;
  title: string;
  subtitle?: string;
  paragraphs: string[];
  scriptureRefs?: ScriptureRef[];
}

export interface FSMaterial {
  id: string;
  title: string;
  subtitle?: string;
  academicYear: string;
  description: string;
  isAvailableOffline: boolean;
  requiresRestrictedAuth?: boolean;
  chapters: FSChapter[];
}
