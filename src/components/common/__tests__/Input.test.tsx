import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import Input from '../Input';

describe('Input component accessibility and functionality', () => {
  it('renders without error and has accessible defaults', () => {
    render(<Input placeholder="Enter your full name" label="Full Name" />);

    const input = screen.getByPlaceholderText('Enter your full name');
    expect(input).toBeInTheDocument();
    expect(input).not.toHaveAttribute('aria-invalid');
    expect(screen.getByText('Full Name')).toBeInTheDocument();
  });

  it('associates label with input using generated unique id', () => {
    render(<Input label="Email Address" placeholder="test@example.com" />);

    const label = screen.getByText('Email Address');
    const input = screen.getByPlaceholderText('test@example.com');

    expect(label).toHaveAttribute('for', input.getAttribute('id'));
  });

  it('uses provided custom id for label and input linkage', () => {
    render(<Input id="custom-email-input" label="Custom Email" placeholder="user@domain.com" />);

    const label = screen.getByText('Custom Email');
    const input = screen.getByPlaceholderText('user@domain.com');

    expect(input).toHaveAttribute('id', 'custom-email-input');
    expect(label).toHaveAttribute('for', 'custom-email-input');
  });

  it('links error message with aria-describedby and sets aria-invalid to true', () => {
    render(
      <Input
        label="Password"
        type="password"
        placeholder="Enter password"
        error="Password must be at least 8 characters"
      />
    );

    const input = screen.getByPlaceholderText('Enter password');
    const errorMessage = screen.getByText('Password must be at least 8 characters');

    expect(input).toHaveAttribute('aria-invalid', 'true');
    const errorId = errorMessage.getAttribute('id');
    expect(errorId).toBeTruthy();
    expect(input.getAttribute('aria-describedby')).toContain(errorId);
    expect(errorMessage).toHaveAttribute('role', 'alert');
  });

  it('preserves existing aria-describedby when error is present', () => {
    render(
      <Input
        placeholder="Search..."
        aria-describedby="custom-helper-text"
        error="Field required"
      />
    );

    const input = screen.getByPlaceholderText('Search...');
    const describedBy = input.getAttribute('aria-describedby');
    expect(describedBy).toContain('custom-helper-text');
    const errorSpan = screen.getByText('Field required');
    expect(describedBy).toContain(errorSpan.getAttribute('id'));
  });

  it('renders clear button with minimum 44px touch target class when clearable', () => {
    const handleClear = vi.fn();
    render(
      <Input
        placeholder="Type something"
        value="Hello"
        showClearButton
        onClear={handleClear}
        onChange={() => {}}
      />
    );

    const clearBtn = screen.getByRole('button', { name: /clear field value/i });
    expect(clearBtn).toBeInTheDocument();
    expect(clearBtn.className).toContain('min-w-[44px]');
    expect(clearBtn.className).toContain('min-h-[44px]');

    fireEvent.click(clearBtn);
    expect(handleClear).toHaveBeenCalledTimes(1);
  });

  it('renders password toggle with minimum 44px touch target class', () => {
    render(<Input type="password" placeholder="Enter password" />);

    const toggleBtn = screen.getByRole('button', { name: /show password/i });
    expect(toggleBtn).toBeInTheDocument();
    expect(toggleBtn.className).toContain('min-w-[44px]');
    expect(toggleBtn.className).toContain('min-h-[44px]');

    fireEvent.click(toggleBtn);
    expect(screen.getByRole('button', { name: /hide password/i })).toBeInTheDocument();
  });
});
