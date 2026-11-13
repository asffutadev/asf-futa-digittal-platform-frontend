/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import EmptyState from '../EmptyState';

describe('EmptyState Component Icon Optimization', () => {
  it('renders with the Search icon', () => {
    const { container } = render(
      <EmptyState
        iconName="Search"
        title="No Matching Hymns Found"
        description="Try searching by hymn number or keywords."
      />
    );

    expect(screen.getByRole('heading', { level: 3, name: 'No Matching Hymns Found' })).toBeInTheDocument();
    expect(screen.getByText('Try searching by hymn number or keywords.')).toBeInTheDocument();
    expect(container.querySelector('#empty-state-search')).toBeInTheDocument();
    // Verify an SVG icon was rendered inside the container
    expect(container.querySelector('svg')).toBeInTheDocument();
  });

  it('renders with the Music icon', () => {
    const { container } = render(
      <EmptyState
        iconName="Music"
        title="No Bookmarked Hymns"
        description="You have not saved any hymns yet."
      />
    );

    expect(screen.getByRole('heading', { level: 3, name: 'No Bookmarked Hymns' })).toBeInTheDocument();
    expect(screen.getByText('You have not saved any hymns yet.')).toBeInTheDocument();
    expect(container.querySelector('#empty-state-music')).toBeInTheDocument();
    expect(container.querySelector('svg')).toBeInTheDocument();
  });

  it('renders with the BellRing icon', () => {
    const { container } = render(
      <EmptyState
        iconName="BellRing"
        title="You're all caught up"
        description="There are no active notifications."
      />
    );

    expect(screen.getByRole('heading', { level: 3, name: "You're all caught up" })).toBeInTheDocument();
    expect(screen.getByText('There are no active notifications.')).toBeInTheDocument();
    expect(container.querySelector('#empty-state-bellring')).toBeInTheDocument();
    expect(container.querySelector('svg')).toBeInTheDocument();
  });

  it('preserves title and description visibility', () => {
    render(
      <EmptyState
        iconName="Search"
        title="Custom Title Here"
        description="Detailed description explaining why this list is empty."
      />
    );

    expect(screen.getByText('Custom Title Here')).toBeInTheDocument();
    expect(screen.getByText('Detailed description explaining why this list is empty.')).toBeInTheDocument();
  });

  it('renders optional action button when actionText and onAction are provided', () => {
    const handleAction = vi.fn();
    render(
      <EmptyState
        iconName="Search"
        title="No Results"
        description="Try clearing filters."
        actionText="Clear Filters"
        onAction={handleAction}
      />
    );

    const button = screen.getByRole('button', { name: 'Clear Filters' });
    expect(button).toBeInTheDocument();
    expect(button).toHaveAttribute('id', 'empty-state-action-btn');

    fireEvent.click(button);
    expect(handleAction).toHaveBeenCalledTimes(1);
  });

  it('does not render action button when actionText or onAction is omitted', () => {
    const { rerender } = render(
      <EmptyState
        iconName="Search"
        title="No Results"
        description="Nothing to see here."
      />
    );

    expect(screen.queryByRole('button')).not.toBeInTheDocument();

    rerender(
      <EmptyState
        iconName="Search"
        title="No Results"
        description="Nothing to see here."
        actionText="Action Without Callback"
      />
    );
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('safely handles missing or unknown icon names without crashing', () => {
    const { container } = render(
      <EmptyState
        iconName={"UnknownIcon" as any}
        title="Graceful Fallback"
        description="Handles unregistered icon names safely."
      />
    );

    expect(screen.getByText('Graceful Fallback')).toBeInTheDocument();
    expect(screen.getByText('Handles unregistered icon names safely.')).toBeInTheDocument();
    expect(container.querySelector('#empty-state-unknownicon')).toBeInTheDocument();
    // No svg rendered when icon name is not mapped
    expect(container.querySelector('svg')).toBeNull();
  });

  it('matches exact consumer usage from HymnHome, BibleStudyArchive, and Notifications', () => {
    // 1. HymnHome search empty state
    const hymnSearch = render(
      <EmptyState
        iconName="Search"
        title="No Matching Hymns Found"
        description="We could not find any hymn matching your search."
      />
    );
    expect(hymnSearch.container.querySelector('#empty-state-search')).toBeInTheDocument();
    hymnSearch.unmount();

    // 2. HymnHome category empty state
    const hymnCategory = render(
      <EmptyState
        iconName="Music"
        title="No Hymns Found"
        description="No hymns are available in this category."
      />
    );
    expect(hymnCategory.container.querySelector('#empty-state-music')).toBeInTheDocument();
    hymnCategory.unmount();

    // 3. BibleStudyArchive search empty state
    const bibleStudy = render(
      <EmptyState
        iconName="Search"
        title="No Studies Match Your Search"
        description="We could not find any archived lessons matching your search."
      />
    );
    expect(bibleStudy.container.querySelector('#empty-state-search')).toBeInTheDocument();
    bibleStudy.unmount();

    // 4. Notifications empty state
    const notifications = render(
      <EmptyState
        iconName="BellRing"
        title="You're all caught up"
        description="There are no active notifications."
      />
    );
    expect(notifications.container.querySelector('#empty-state-bellring')).toBeInTheDocument();
    notifications.unmount();
  });
});
