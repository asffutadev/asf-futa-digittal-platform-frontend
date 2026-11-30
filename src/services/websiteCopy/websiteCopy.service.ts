/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { 
  WebsiteCopyModel, 
  DynamicWebsiteSection, 
  WebsiteConfiguration,
  ControlledSectionType,
  CORE_SECTION_KEYS,
  CoreSectionKey,
  isCoreWebsiteSection
} from '../../types/websiteCopy';
import { apiClient } from '../api/client';
import { APP_CONFIG } from '../../config/app.config';

export const DEFAULT_WEBSITE_COPY: WebsiteCopyModel = {
  hero: {
    headline: "Faith. Friends. FUTA.",
    supportingText: "A community of students at the Federal University of Technology, Akure growing together in Christ. We're learning, worshipping, praying, serving, laughing, and walking through university life together.",
    primaryCtaText: "Come Along",
    secondaryCtaText: "See This Week"
  },
  about: {
    headline: "We Follow Jesus Together.",
    description: "ASF means Anglican Students' Fellowship. We're a community of students who desire to know Christ, grow in God's Word, live faithfully, and encourage one another throughout our university journey. Here, faith isn't something we practise alone, it becomes part of everyday student life.",
    worshipTitle: "We Worship",
    worshipDesc: "We lift our voices, open our hearts, and gather simply to give God praise.",
    learnTitle: "We Learn",
    learnDesc: "We open the Bible, ask questions, listen, and grow deeper in God's Word.",
    prayTitle: "We Pray",
    prayDesc: "For one another. For our campus. For our future. And for God's will in our lives.",
    lifeTitle: "We Do Life Together",
    lifeDesc: "Because university isn't just lectures and exams. We laugh, encourage one another, make memories, and walk through life together."
  },
  life: {
    heading: "Just Students. Just Like You.",
    supportingCopy: "We're students. We have lectures. We write tests. We have group assignments. We celebrate birthdays. We make friends. We get tired. We figure things out. And in the middle of all of it, we follow Jesus together.",
    lifeAtAsfHeading: "Life at ASF",
    lifeAtAsfSubheading: "Worship. Fellowship. Service. Memories. A glimpse into life together at ASF FUTA."
  },
  visit: {
    headline: "Never Been to ASF Before?",
    subheading: "That's completely fine.",
    introText: "You don't need to know anyone. You don't need an invitation. You don't need to have everything figured out. Just come.",
    step1Title: "Show Up",
    step1Desc: "Come to one of our gatherings.",
    step2Title: "Meet People",
    step2Desc: "Meet students who are walking the same university journey.",
    step3Title: "Find Your Place",
    step3Desc: "Stay, grow, serve, and become part of the community.",
    visitHeadline: "Come Worship With Us",
    visitSubheading: "Whether you're a fresher, a returning student, an Anglican, or simply looking for a Christian community on campus, you're welcome.",
    locationName: "Federal University of Technology, Akure",
    mainGatheringName: "Sunday Worship Service",
    serviceTime: "8:00 AM",
    serviceVenue: "TBD (Official Venue)",
    directionsCtaText: "Get Directions"
  },
  cta: {
    heading: "Maybe You Should Come Along.",
    text: "University is a journey. Faith is a journey too. You don't have to walk either one alone.",
    ctaButtonText: "Come Worship With Us"
  },
  lastUpdated: "Sept 6, 2026",
  updatedBy: "Default System Configuration",
  version: 1
};

export const DEFAULT_WEBSITE_SECTIONS: DynamicWebsiteSection[] = [
  {
    id: 'sec-hero',
    sectionKey: 'sec-hero',
    isCore: true,
    type: 'hero',
    title: 'Hero Welcome',
    configuration: { background: 'default' },
    order: 1,
    status: 'published',
    isVisible: true,
    createdAt: '2026-09-01T00:00:00.000Z',
    updatedAt: '2026-09-06T00:00:00.000Z'
  },
  {
    id: 'sec-about',
    sectionKey: 'sec-about',
    isCore: true,
    type: 'about',
    title: 'About Fellowship',
    configuration: { background: 'default' },
    order: 2,
    status: 'published',
    isVisible: true,
    createdAt: '2026-09-01T00:00:00.000Z',
    updatedAt: '2026-09-06T00:00:00.000Z'
  },
  {
    id: 'sec-schedule',
    sectionKey: 'sec-schedule',
    isCore: true,
    type: 'schedule',
    title: 'Weekly Schedule',
    configuration: { background: 'default' },
    order: 3,
    status: 'published',
    isVisible: true,
    createdAt: '2026-09-01T00:00:00.000Z',
    updatedAt: '2026-09-06T00:00:00.000Z'
  },
  {
    id: 'sec-life',
    sectionKey: 'sec-life',
    isCore: true,
    type: 'life',
    title: 'Life at ASF',
    configuration: { background: 'default' },
    order: 4,
    status: 'published',
    isVisible: true,
    createdAt: '2026-09-01T00:00:00.000Z',
    updatedAt: '2026-09-06T00:00:00.000Z'
  },
  {
    id: 'sec-visit',
    sectionKey: 'sec-visit',
    isCore: true,
    type: 'visit',
    title: 'Visit Us',
    configuration: { background: 'default' },
    order: 5,
    status: 'published',
    isVisible: true,
    createdAt: '2026-09-01T00:00:00.000Z',
    updatedAt: '2026-09-06T00:00:00.000Z'
  },
  {
    id: 'sec-cta',
    sectionKey: 'sec-cta',
    isCore: true,
    type: 'cta',
    title: 'Call to Action',
    configuration: { background: 'brand' },
    order: 6,
    status: 'published',
    isVisible: true,
    createdAt: '2026-09-01T00:00:00.000Z',
    updatedAt: '2026-09-06T00:00:00.000Z'
  }
];

export const INITIAL_WEBSITE_CONFIG: WebsiteConfiguration = {
  id: 'asf-website-v1',
  version: 1,
  status: 'published',
  copy: DEFAULT_WEBSITE_COPY,
  sections: DEFAULT_WEBSITE_SECTIONS,
  lastUpdated: 'Sept 6, 2026',
  updatedBy: 'Default System Configuration',
  publishedAt: '2026-09-06T00:00:00.000Z'
};

export const EMPTY_WEBSITE_COPY: WebsiteCopyModel = {
  hero: {
    headline: '',
    supportingText: '',
    primaryCtaText: '',
    secondaryCtaText: ''
  },
  about: {
    headline: '',
    description: '',
    worshipTitle: '',
    worshipDesc: '',
    learnTitle: '',
    learnDesc: '',
    prayTitle: '',
    prayDesc: '',
    lifeTitle: '',
    lifeDesc: ''
  },
  life: {
    heading: '',
    supportingCopy: '',
    lifeAtAsfHeading: '',
    lifeAtAsfSubheading: ''
  },
  visit: {
    headline: '',
    subheading: '',
    introText: '',
    step1Title: '',
    step1Desc: '',
    step2Title: '',
    step2Desc: '',
    step3Title: '',
    step3Desc: '',
    visitHeadline: '',
    visitSubheading: '',
    locationName: '',
    mainGatheringName: '',
    serviceTime: '',
    serviceVenue: '',
    directionsCtaText: ''
  },
  cta: {
    heading: '',
    text: '',
    ctaButtonText: ''
  },
  lastUpdated: '',
  updatedBy: '',
  version: 1
};

export function createEmptyWebsiteConfig(): WebsiteConfiguration {
  return {
    id: 'asf-website-empty',
    version: 0,
    status: 'published',
    copy: {
      hero: { ...EMPTY_WEBSITE_COPY.hero },
      about: { ...EMPTY_WEBSITE_COPY.about },
      life: { ...EMPTY_WEBSITE_COPY.life },
      visit: { ...EMPTY_WEBSITE_COPY.visit },
      cta: { ...EMPTY_WEBSITE_COPY.cta },
      lastUpdated: '',
      updatedBy: '',
      version: 0
    },
    sections: [],
    lastUpdated: '',
    updatedBy: ''
  };
}

function normalizeCmsCopySlice<T extends object>(
  emptySlice: T,
  rawSlice: Record<string, any> | null | undefined,
  defaultSlice?: T
): T {
  const isOmittedOrBlankSlice =
    !rawSlice ||
    typeof rawSlice !== 'object' ||
    Object.keys(rawSlice).length === 0 ||
    Object.values(rawSlice).every(
      (value) =>
        value === null ||
        value === undefined ||
        (typeof value === 'string' && value.trim() === '')
    );

  if (isOmittedOrBlankSlice && defaultSlice) {
    return { ...defaultSlice };
  }

  const result: Record<string, any> = { ...(emptySlice as Record<string, any>) };
  if (rawSlice && typeof rawSlice === 'object') {
    for (const key of Object.keys(rawSlice)) {
      const value = rawSlice[key];
      result[key] = value === null || value === undefined ? '' : value;
    }
  }
  return result as T;
}

/**
 * Normalizes backend CMS response or cached CMS object into a WebsiteConfiguration.
 * Preserves explicit CMS field values (including intentionally blank fields inside a populated slice)
 * while restoring omitted section copy slices from DEFAULT_WEBSITE_COPY when those core sections
 * are present in the returned sections list.
 */
export function normalizeWebsiteConfiguration(data: any): WebsiteConfiguration {
  if (!data || typeof data !== 'object') {
    return createEmptyWebsiteConfig();
  }

  const raw = data.data && typeof data.data === 'object' ? data.data : data;
  const rawCopy = raw.copy && typeof raw.copy === 'object' ? raw.copy : {};

  const coreKeyByType: Partial<Record<ControlledSectionType, CoreSectionKey>> = {
    hero: 'sec-hero',
    about: 'sec-about',
    schedule: 'sec-schedule',
    life: 'sec-life',
    visit: 'sec-visit',
    cta: 'sec-cta'
  };

  const rawSections: any[] = Array.isArray(raw.sections) ? raw.sections : [];
  const isUninitializedCmsRecord =
    rawSections.length === 0 &&
    Object.keys(rawCopy).length === 0 &&
    !raw.publishedAt;

  const normalizedSections: DynamicWebsiteSection[] = isUninitializedCmsRecord
    ? DEFAULT_WEBSITE_SECTIONS.map((s) => ({
        ...s,
        configuration: s.configuration ? { ...s.configuration } : {},
      }))
    : rawSections.map((s, index) => {
        const inferredCoreKey = s.type ? coreKeyByType[s.type as ControlledSectionType] : undefined;
        const key = s.sectionKey || inferredCoreKey || s.id || `sec-${index}`;
        const isCore = isCoreWebsiteSection({
          id: s.id,
          sectionKey: key,
          isCore: s.isCore,
          type: s.type
        });
        return {
          id: s.id || key,
          sectionKey: key,
          isCore,
          type: s.type || 'text_image',
          title: s.title ?? '',
          subtitle: s.subtitle ?? undefined,
          description: s.description ?? undefined,
          imageUrl: s.imageUrl ?? undefined,
          items: Array.isArray(s.items) ? s.items : undefined,
          configuration: s.configuration || s.config || {},
          order: typeof s.order === 'number' ? s.order : index + 1,
          status: s.status || raw.status || 'published',
          isVisible: typeof s.isVisible === 'boolean' ? s.isVisible : true,
          createdAt: s.createdAt ?? '',
          updatedAt: s.updatedAt ?? '',
          updatedBy: s.updatedBy ?? raw.updatedBy ?? undefined
        };
      });

  const presentSectionTypes = new Set(normalizedSections.map((s) => s.type));

  const normalizedCopy: WebsiteCopyModel = {
    hero: normalizeCmsCopySlice(
      EMPTY_WEBSITE_COPY.hero,
      rawCopy.hero,
      presentSectionTypes.has('hero') ? DEFAULT_WEBSITE_COPY.hero : undefined
    ),
    about: normalizeCmsCopySlice(
      EMPTY_WEBSITE_COPY.about,
      rawCopy.about,
      presentSectionTypes.has('about') ? DEFAULT_WEBSITE_COPY.about : undefined
    ),
    life: normalizeCmsCopySlice(
      EMPTY_WEBSITE_COPY.life,
      rawCopy.life,
      presentSectionTypes.has('life') ? DEFAULT_WEBSITE_COPY.life : undefined
    ),
    visit: normalizeCmsCopySlice(
      EMPTY_WEBSITE_COPY.visit,
      rawCopy.visit,
      presentSectionTypes.has('visit') ? DEFAULT_WEBSITE_COPY.visit : undefined
    ),
    cta: normalizeCmsCopySlice(
      EMPTY_WEBSITE_COPY.cta,
      rawCopy.cta,
      presentSectionTypes.has('cta') ? DEFAULT_WEBSITE_COPY.cta : undefined
    ),
    lastUpdated:
      rawCopy.lastUpdated ??
      raw.lastUpdated ??
      (isUninitializedCmsRecord ? DEFAULT_WEBSITE_COPY.lastUpdated : ''),
    updatedBy:
      rawCopy.updatedBy ??
      raw.updatedBy ??
      (isUninitializedCmsRecord ? DEFAULT_WEBSITE_COPY.updatedBy : ''),
    version:
      typeof raw.version === 'number'
        ? raw.version
        : typeof rawCopy.version === 'number'
          ? rawCopy.version
          : 1
  };

  return {
    id: raw.id || 'asf-website-config',
    version: typeof raw.version === 'number' ? raw.version : normalizedCopy.version,
    status: raw.status || 'published',
    copy: normalizedCopy,
    sections: normalizedSections,
    lastUpdated: raw.lastUpdated ?? normalizedCopy.lastUpdated,
    updatedBy: raw.updatedBy ?? normalizedCopy.updatedBy,
    publishedAt: raw.publishedAt
  };
}

class WebsiteCopyService {
  private publishedCacheKey = 'asf_website_config_published';
  private draftCacheKey = 'asf_website_config_draft';
  private legacyCopyCacheKey = 'asf_website_copy';
  private listeners: Set<() => void> = new Set();

  /**
   * Fetch authoritative published website configuration for the public website.
   * In live mode, makes GET /api/content/website.
   */
  public async fetchPublishedConfig(): Promise<WebsiteConfiguration> {
    if (!APP_CONFIG.features.useMockServices) {
      const res = await apiClient.get<any>('/api/content/website');
      const payload = res?.data?.data ?? res?.data ?? res;
      if (!payload || typeof payload !== 'object' || (!payload.copy && !Array.isArray(payload.sections))) {
        throw new Error('Invalid website configuration response from CMS');
      }
      const normalized = normalizeWebsiteConfiguration(payload);
      try {
        localStorage.setItem(this.publishedCacheKey, JSON.stringify(normalized));
      } catch (err) {
        console.warn('[WebsiteCopyService] Local cache save failed:', err);
      }
      this.notifyListeners();
      return normalized;
    }

    const cached = this.getCachedPublishedConfig();
    if (cached) {
      return cached;
    }
    throw new Error('No published website configuration available');
  }

  /**
   * Returns a previously cached published CMS configuration if one exists, or null.
   * Does NOT fall back to DEFAULT_WEBSITE_COPY or DEFAULT_WEBSITE_SECTIONS.
   */
  public getCachedPublishedConfig(): WebsiteConfiguration | null {
    try {
      const saved = localStorage.getItem(this.publishedCacheKey);
      if (!saved) return null;
      const parsed = JSON.parse(saved);
      if (!parsed || typeof parsed !== 'object') return null;
      // Ignore legacy hardcoded bootstrap snapshots that did not come from CMS or explicit reset
      if (parsed.id === 'asf-website-v1' && parsed.updatedBy === 'Default System Configuration') {
        return null;
      }
      return normalizeWebsiteConfiguration(parsed);
    } catch (e) {
      console.error('[WebsiteCopyService] Failed to load cached published configuration:', e);
      return null;
    }
  }

  /**
   * Returns a previously cached draft CMS configuration if one exists, or null.
   */
  public getCachedDraftConfig(): WebsiteConfiguration | null {
    try {
      const savedDraft = localStorage.getItem(this.draftCacheKey);
      if (!savedDraft) return null;
      const parsed = JSON.parse(savedDraft);
      if (!parsed || typeof parsed !== 'object') return null;
      if (parsed.id === 'asf-website-v1' && parsed.updatedBy === 'Default System Configuration') {
        return null;
      }
      return normalizeWebsiteConfiguration(parsed);
    } catch (e) {
      console.error('[WebsiteCopyService] Failed to load cached draft configuration:', e);
      return null;
    }
  }

  /**
   * Synchronous getter for published config (reads cached published CMS config, or empty state).
   * Never silently returns DEFAULT_WEBSITE_COPY or DEFAULT_WEBSITE_SECTIONS.
   */
  public getPublishedConfig(): WebsiteConfiguration {
    return this.getCachedPublishedConfig() || createEmptyWebsiteConfig();
  }

  /**
   * Fetch current working draft configuration for the CMS editor.
   * In live mode, makes GET /api/content/website/draft.
   */
  public async fetchDraftConfig(): Promise<WebsiteConfiguration> {
    if (!APP_CONFIG.features.useMockServices) {
      const res = await apiClient.get<any>('/api/content/website/draft');
      const normalized = normalizeWebsiteConfiguration(res.data);
      try {
        localStorage.setItem(this.draftCacheKey, JSON.stringify(normalized));
      } catch (err) {
        console.warn('[WebsiteCopyService] Local draft cache save failed:', err);
      }
      this.notifyListeners();
      return normalized;
    }

    return this.getDraftConfig();
  }

  /**
   * Synchronous getter for draft config (reads cached draft or cached published config).
   */
  public getDraftConfig(): WebsiteConfiguration {
    const cachedDraft = this.getCachedDraftConfig();
    if (cachedDraft) {
      return cachedDraft;
    }
    const cachedPublished = this.getCachedPublishedConfig();
    if (cachedPublished) {
      return {
        ...cachedPublished,
        status: 'draft'
      };
    }
    return {
      ...createEmptyWebsiteConfig(),
      status: 'draft'
    };
  }

  /**
   * Backward-compatible helper to get copy model directly.
   */
  public getCopy(): WebsiteCopyModel {
    return this.getPublishedConfig().copy;
  }

  /**
   * Save changes to the CMS working draft.
   * In live mode, sends POST /api/content/website/draft.
   */
  public async saveDraft(
    draftUpdates: Partial<WebsiteConfiguration>,
    authorName: string = 'Publicity Coordinator'
  ): Promise<WebsiteConfiguration> {
    const currentDraft = this.getDraftConfig();
    const fullCopy: WebsiteCopyModel = {
      ...currentDraft.copy,
      ...(draftUpdates.copy || {}),
      hero: { ...currentDraft.copy.hero, ...(draftUpdates.copy?.hero || {}) },
      about: { ...currentDraft.copy.about, ...(draftUpdates.copy?.about || {}) },
      life: { ...currentDraft.copy.life, ...(draftUpdates.copy?.life || {}) },
      visit: { ...currentDraft.copy.visit, ...(draftUpdates.copy?.visit || {}) },
      cta: { ...currentDraft.copy.cta, ...(draftUpdates.copy?.cta || {}) }
    };

    const fullSections = draftUpdates.sections !== undefined ? draftUpdates.sections : currentDraft.sections;

    const updatedDraft: WebsiteConfiguration = {
      ...currentDraft,
      ...draftUpdates,
      copy: fullCopy,
      sections: fullSections,
      status: 'draft',
      lastUpdated: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      updatedBy: authorName
    };

    if (!APP_CONFIG.features.useMockServices) {
      const payload = {
        copy: fullCopy,
        sections: fullSections.map((s, idx) => ({
          id: s.id,
          sectionKey: s.sectionKey || s.id,
          type: s.type,
          title: s.title,
          isCore: isCoreWebsiteSection(s),
          order: typeof s.order === 'number' ? s.order : idx + 1,
          isVisible: Boolean(s.isVisible),
          subtitle: s.subtitle,
          description: s.description,
          imageUrl: s.imageUrl,
          items: s.items,
          configuration: s.configuration
        }))
      };

      const res = await apiClient.post<any>('/api/content/website/draft', payload);
      const normalized = normalizeWebsiteConfiguration(res.data);
      try {
        localStorage.setItem(this.draftCacheKey, JSON.stringify(normalized));
      } catch (err) {
        console.warn('[WebsiteCopyService] Local draft save failed:', err);
      }
      this.notifyListeners();
      return normalized;
    }

    localStorage.setItem(this.draftCacheKey, JSON.stringify(updatedDraft));
    this.notifyListeners();
    return updatedDraft;
  }

  /**
   * Publish the current draft to the live public website.
   * In live mode, sends POST /api/content/website/publish (no body).
   */
  public async publishDraft(authorName: string = 'Publicity Coordinator'): Promise<WebsiteConfiguration> {
    if (!APP_CONFIG.features.useMockServices) {
      const res = await apiClient.post<any>('/api/content/website/publish');
      const normalized = normalizeWebsiteConfiguration(res.data);
      try {
        localStorage.setItem(this.publishedCacheKey, JSON.stringify(normalized));
        localStorage.setItem(this.draftCacheKey, JSON.stringify(normalized));
      } catch (err) {
        console.warn('[WebsiteCopyService] Local storage update failed:', err);
      }
      this.notifyListeners();
      return normalized;
    }

    const draft = this.getDraftConfig();
    const published = this.getPublishedConfig();
    const newVersion = (published.version || 1) + 1;
    const nowIso = new Date().toISOString();
    const nowReadable = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

    const newPublished: WebsiteConfiguration = {
      ...draft,
      version: newVersion,
      status: 'published',
      publishedAt: nowIso,
      lastUpdated: nowReadable,
      updatedBy: authorName,
      sections: draft.sections.map(s => ({ ...s, status: 'published' }))
    };

    localStorage.setItem(this.publishedCacheKey, JSON.stringify(newPublished));
    localStorage.setItem(this.draftCacheKey, JSON.stringify(newPublished));
    localStorage.setItem(this.legacyCopyCacheKey, JSON.stringify(newPublished.copy));
    this.notifyListeners();
    return newPublished;
  }

  /**
   * Discard uncommitted draft changes and restore the live published state into the draft.
   * In live mode, sends POST /api/content/website/draft/discard (no body) then reloads draft.
   */
  public async discardDraft(): Promise<WebsiteConfiguration> {
    if (!APP_CONFIG.features.useMockServices) {
      await apiClient.post<any>('/api/content/website/draft/discard');
      return await this.fetchDraftConfig();
    }

    const published = this.getPublishedConfig();
    const revertedDraft: WebsiteConfiguration = {
      ...published,
      status: 'draft'
    };
    localStorage.setItem(this.draftCacheKey, JSON.stringify(revertedDraft));
    this.notifyListeners();
    return revertedDraft;
  }

  /**
   * Reset website copy and sections back to pristine system defaults.
   * In live mode, sends POST /api/content/website/reset (no body) then reloads draft.
   * NOTE: Reset does NOT publish! It only resets the draft.
   */
  public async resetCopy(authorName: string = 'System Admin'): Promise<WebsiteConfiguration> {
    if (!APP_CONFIG.features.useMockServices) {
      const res = await apiClient.post<any>('/api/content/website/reset');
      if (res?.data && (res.data.copy || res.data.sections || res.data.data)) {
        const normalized = normalizeWebsiteConfiguration(res.data);
        try {
          localStorage.setItem(this.draftCacheKey, JSON.stringify(normalized));
        } catch (err) {
          console.warn('[WebsiteCopyService] Local draft cache save failed:', err);
        }
        this.notifyListeners();
        return normalized;
      }
      return await this.fetchDraftConfig();
    }

    const resetConfig: WebsiteConfiguration = {
      ...INITIAL_WEBSITE_CONFIG,
      id: 'asf-website-reset',
      lastUpdated: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      updatedBy: authorName,
      version: 1
    };
    localStorage.setItem(this.publishedCacheKey, JSON.stringify(resetConfig));
    localStorage.setItem(this.draftCacheKey, JSON.stringify(resetConfig));
    localStorage.setItem(this.legacyCopyCacheKey, JSON.stringify(resetConfig.copy));
    this.notifyListeners();
    return resetConfig;
  }

  /**
   * Add a new controlled section to the website draft.
   */
  public async addSection(
    sectionData: Omit<DynamicWebsiteSection, 'id' | 'createdAt' | 'updatedAt' | 'order' | 'status'>,
    authorName: string = 'Publicity Coordinator'
  ): Promise<DynamicWebsiteSection> {
    const draft = this.getDraftConfig();
    const maxOrder = draft.sections.reduce((max, s) => Math.max(max, s.order || 0), 0);

    const newSection: DynamicWebsiteSection = {
      id: `sec-custom-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      sectionKey: `sec-custom-${Date.now()}`,
      isCore: false,
      type: sectionData.type,
      title: sectionData.title,
      subtitle: sectionData.subtitle,
      description: sectionData.description,
      imageUrl: sectionData.imageUrl,
      items: sectionData.items,
      configuration: sectionData.configuration || {},
      order: maxOrder + 1,
      status: 'draft',
      isVisible: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      updatedBy: authorName
    };

    const updatedSections = [...draft.sections, newSection];
    const savedDraft = await this.saveDraft({ sections: updatedSections }, authorName);
    return (
      savedDraft.sections.find(
        s => s.sectionKey === newSection.sectionKey || s.id === newSection.id
      ) || newSection
    );
  }

  /**
   * Update an existing section in the draft.
   */
  public async updateSection(
    sectionId: string,
    updates: Partial<DynamicWebsiteSection>,
    authorName: string = 'Publicity Coordinator'
  ): Promise<DynamicWebsiteSection | null> {
    const draft = this.getDraftConfig();
    const idx = draft.sections.findIndex(s => s.id === sectionId || s.sectionKey === sectionId);
    if (idx === -1) return null;

    const existing = draft.sections[idx];
    const updated: DynamicWebsiteSection = {
      ...existing,
      ...updates,
      updatedAt: new Date().toISOString(),
      updatedBy: authorName
    };

    const updatedSections = [...draft.sections];
    updatedSections[idx] = updated;

    await this.saveDraft({ sections: updatedSections }, authorName);
    return updated;
  }

  /**
   * Reorder sections in the draft.
   */
  public async reorderSections(
    orderedIds: string[],
    authorName: string = 'Publicity Coordinator'
  ): Promise<DynamicWebsiteSection[]> {
    const draft = this.getDraftConfig();
    const remaining = [...draft.sections];

    const reordered: DynamicWebsiteSection[] = [];
    orderedIds.forEach((id) => {
      const idx = remaining.findIndex(s => s.id === id || s.sectionKey === id);
      if (idx !== -1) {
        const [sec] = remaining.splice(idx, 1);
        reordered.push({ ...sec, order: reordered.length + 1, updatedAt: new Date().toISOString() });
      }
    });

    remaining.forEach(sec => {
      reordered.push({ ...sec, order: reordered.length + 1 });
    });

    const savedDraft = await this.saveDraft({ sections: reordered }, authorName);
    return savedDraft.sections;
  }

  /**
   * Toggle visibility of a section (Hide / Show).
   */
  public async toggleSectionVisibility(
    sectionId: string,
    isVisible: boolean,
    authorName: string = 'Publicity Coordinator'
  ): Promise<boolean> {
    const result = await this.updateSection(sectionId, { isVisible }, authorName);
    return !!result;
  }

  /**
   * Remove a custom dynamic section from the draft.
   * Core sections cannot be deleted, only hidden.
   */
  public async deleteSection(
    sectionId: string,
    authorName: string = 'Publicity Coordinator'
  ): Promise<boolean> {
    const draft = this.getDraftConfig();
    const targetSection = draft.sections.find(s => s.id === sectionId || s.sectionKey === sectionId);
    const isCoreSection =
      CORE_SECTION_KEYS.includes(sectionId as CoreSectionKey) ||
      isCoreWebsiteSection(targetSection);

    if (isCoreSection) {
      await this.toggleSectionVisibility(targetSection?.id || sectionId, false, authorName);
      return true;
    }

    const updatedSections = draft.sections.filter(s => s.id !== sectionId && s.sectionKey !== sectionId);
    await this.saveDraft({ sections: updatedSections }, authorName);
    return true;
  }

  /**
   * Legacy method for saving copy directly.
   */
  public async saveCopy(
    updatedCopy: Partial<WebsiteCopyModel>,
    authorName: string = 'Publicity Coordinator'
  ): Promise<WebsiteCopyModel> {
    const draft = this.getDraftConfig();
    const nextCopy: WebsiteCopyModel = {
      ...draft.copy,
      ...updatedCopy,
      hero: { ...draft.copy.hero, ...(updatedCopy.hero || {}) },
      about: { ...draft.copy.about, ...(updatedCopy.about || {}) },
      life: { ...draft.copy.life, ...(updatedCopy.life || {}) },
      visit: { ...draft.copy.visit, ...(updatedCopy.visit || {}) },
      cta: { ...draft.copy.cta, ...(updatedCopy.cta || {}) }
    };

    const savedConfig = await this.saveDraft({ copy: nextCopy }, authorName);
    return savedConfig.copy;
  }

  /**
   * Subscriber mechanism for real-time front-end synchronization.
   */
  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notifyListeners() {
    this.listeners.forEach(listener => {
      try {
        listener();
      } catch (err) {
        console.error('[WebsiteCopyService] Listener notification failed:', err);
      }
    });
  }
}

export const websiteCopyService = new WebsiteCopyService();
export const websiteContentService = websiteCopyService;
