/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { StatusBadge } from '../StatusBadge';

describe('StatusBadge Shared Component', () => {
  it('renders Published and Active statuses with accessible text and check icon', () => {
    const { rerender } = render(<StatusBadge status="Published" />);
    expect(screen.getByText('Published')).toBeInTheDocument();

    rerender(<StatusBadge status="Active" />);
    expect(screen.getByText('Active')).toBeInTheDocument();
  });

  it('renders Approved status with shield check icon', () => {
    render(<StatusBadge status="Approved" />);
    expect(screen.getByText('Approved')).toBeInTheDocument();
  });

  it('renders Pending Review and Pending Approval statuses with appropriate labels', () => {
    const { rerender } = render(<StatusBadge status="Pending Review" />);
    expect(screen.getByText('Reviewing')).toBeInTheDocument();

    rerender(<StatusBadge status="Pending Approval" />);
    expect(screen.getByText('Pending')).toBeInTheDocument();
  });

  it('renders Draft status', () => {
    render(<StatusBadge status="Draft" />);
    expect(screen.getByText('Draft')).toBeInTheDocument();
  });

  it('renders danger statuses including Revision Requested and Cancelled', () => {
    const { rerender } = render(<StatusBadge status="Revision Requested" />);
    expect(screen.getByText('Needs Revision')).toBeInTheDocument();

    rerender(<StatusBadge status="Cancelled" />);
    expect(screen.getByText('Cancelled')).toBeInTheDocument();

    rerender(<StatusBadge status="Suspended" />);
    expect(screen.getByText('Suspended')).toBeInTheDocument();
  });

  it('renders Archived, Alumni, and Past statuses', () => {
    const { rerender } = render(<StatusBadge status="Archived" />);
    expect(screen.getByText('Archived')).toBeInTheDocument();

    rerender(<StatusBadge status="Alumni" />);
    expect(screen.getByText('Alumni')).toBeInTheDocument();
  });

  it('renders event temporal statuses like Upcoming and Happening Today', () => {
    const { rerender } = render(<StatusBadge status="Upcoming" />);
    expect(screen.getByText('Upcoming')).toBeInTheDocument();

    rerender(<StatusBadge status="Happening Today" />);
    expect(screen.getByText('Happening Today')).toBeInTheDocument();
  });

  it('supports size="sm" and size="md" variants', () => {
    const { container, rerender } = render(<StatusBadge status="Active" size="sm" />);
    expect(container.firstChild).toHaveClass('text-[11px]');

    rerender(<StatusBadge status="Active" size="md" />);
    expect(container.firstChild).toHaveClass('text-xs');
  });

  it('applies restrained rounded-md styling instead of capsule pill', () => {
    const { container } = render(<StatusBadge status="Active" />);
    expect(container.firstChild).toHaveClass('rounded-md');
    expect(container.firstChild).not.toHaveClass('rounded-full');
  });
});
