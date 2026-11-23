/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Single authoritative frontend definition of the 9 canonical ASF fellowship subgroups.
 * Used for registration selection, President Roster filtering, President Analytics filtering,
 * handover CSV guidance, and Fellowship School graduate assignment.
 */
export const CANONICAL_SUBGROUPS = [
  'Bible Study',
  'Prayer',
  'Drama',
  'Organizing',
  'Choir',
  'Church Mission',
  'Academic',
  'Evangelism/Follow-up',
  'Publicity',
] as const;

export type CanonicalSubgroup = typeof CANONICAL_SUBGROUPS[number];

export interface SubgroupFilterOption {
  /** Exact canonical backend filter value sent in `?subgroup=...` requests. */
  value: CanonicalSubgroup;
  /** Human-readable display label shown in UI dropdowns. */
  label: CanonicalSubgroup;
}

export const CANONICAL_SUBGROUP_FILTER_OPTIONS: ReadonlyArray<SubgroupFilterOption> =
  CANONICAL_SUBGROUPS.map((subgroup) => ({
    value: subgroup,
    label: subgroup,
  }));

/**
 * Explicit exact case-insensitive lookup table (no fuzzy matching).
 * Maps capitalization variants (e.g. "Church mission" returned by analytics distribution)
 * back to their exact canonical backend filter contract ("Church Mission").
 */
const CANONICAL_SUBGROUP_BY_LOWERCASE = new Map<string, CanonicalSubgroup>(
  CANONICAL_SUBGROUPS.map((subgroup) => [subgroup.toLowerCase(), subgroup])
);

/**
 * Resolves a subgroup string to one of the 9 canonical values strictly by exact
 * case-insensitive match after trimming whitespace.
 * Returns null for empty values or unmapped legacy/custom subgroup names without guessing.
 */
export function resolveCanonicalSubgroupFilterValue(
  rawSubgroup: string | null | undefined
): CanonicalSubgroup | null {
  if (typeof rawSubgroup !== 'string') return null;
  const trimmed = rawSubgroup.trim();
  if (!trimmed) return null;
  return CANONICAL_SUBGROUP_BY_LOWERCASE.get(trimmed.toLowerCase()) ?? null;
}

/**
 * Normalizes a subgroup query filter parameter for President Roster / Analytics API requests.
 * Capitalization variants of a canonical subgroup (e.g. "Church mission") resolve to the exact
 * canonical filter value ("Church Mission"). Unrelated strings are returned trimmed as-is
 * without fuzzy rewriting; blank values return undefined.
 */
export function normalizeSubgroupFilterParam(
  rawSubgroup: string | null | undefined
): string | undefined {
  if (typeof rawSubgroup !== 'string') return undefined;
  const trimmed = rawSubgroup.trim();
  if (!trimmed) return undefined;
  return resolveCanonicalSubgroupFilterValue(trimmed) ?? trimmed;
}

export interface AnalyticsSubgroupPartition {
  /** Totals aggregated per canonical subgroup, keyed explicitly by canonical filter value. */
  canonicalCounts: Record<CanonicalSubgroup, number>;
  /** Canonical entries where the analytics distribution string differed in capitalization (e.g. "Church mission" -> "Church Mission"). */
  capitalizationMismatches: Array<{
    analyticsValue: string;
    canonicalValue: CanonicalSubgroup;
    count: number;
  }>;
  /** Unmapped legacy/custom subgroup values returned by analytics, preserved verbatim rather than fuzzy-mapped. */
  unmappedLegacy: Array<{
    analyticsValue: string;
    count: number;
  }>;
  /** Total members reported as unassigned / unspecified. */
  unassignedCount: number;
}

/**
 * Separates backend analytics subgroup distribution entries into:
 * 1. Canonical counts (handling case-only mismatches like "Church mission" explicitly),
 * 2. Unassigned / unspecified counts, and
 * 3. Unmapped legacy values preserved verbatim without fuzzy matching.
 */
export function partitionAnalyticsSubgroups(
  entries: ReadonlyArray<{ label: string; count: number }>
): AnalyticsSubgroupPartition {
  const canonicalCounts = CANONICAL_SUBGROUPS.reduce((acc, sg) => {
    acc[sg] = 0;
    return acc;
  }, {} as Record<CanonicalSubgroup, number>);

  const capitalizationMismatches: AnalyticsSubgroupPartition['capitalizationMismatches'] = [];
  const unmappedLegacy: AnalyticsSubgroupPartition['unmappedLegacy'] = [];
  let unassignedCount = 0;

  entries.forEach((entry) => {
    const rawLabel = (entry.label || '').trim();
    const lower = rawLabel.toLowerCase();
    if (!rawLabel || lower === 'unassigned' || lower === 'unspecified') {
      unassignedCount += entry.count;
      return;
    }

    const canonical = resolveCanonicalSubgroupFilterValue(rawLabel);
    if (canonical) {
      canonicalCounts[canonical] += entry.count;
      if (rawLabel !== canonical) {
        capitalizationMismatches.push({
          analyticsValue: rawLabel,
          canonicalValue: canonical,
          count: entry.count,
        });
      }
      return;
    }

    unmappedLegacy.push({
      analyticsValue: rawLabel,
      count: entry.count,
    });
  });

  return {
    canonicalCounts,
    capitalizationMismatches,
    unmappedLegacy,
    unassignedCount,
  };
}
