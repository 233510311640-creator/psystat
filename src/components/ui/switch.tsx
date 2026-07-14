'use client';

import * as React from 'react';
import { forwardRef } from 'react';

type SwitchProps = {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
  id?: string;
  'aria-label'?: string;
} & React.InputHTMLAttributes<HTMLInputElement>;

const Switch = forwardRef<HTMLInputElement, SwitchProps>(
  ({ className, checked, onCheckedChange, disabled, id, 'aria-label': ariaLabel, ...props }, ref) => {
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      onCheckedChange(e.target.checked);
    };

    return (
      <label className="relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center">
        <input
          type="checkbox"
          checked={checked}
          onChange={handleChange}
          disabled={disabled}
          id={id}
          aria-label={ariaLabel}
          className={`peer sr-only ${className || ''}`}
          ref={ref}
          {...props}
        />
        <span className="pointer-events-none absolute inset-0 rounded-full border border-[var(--border)] bg-[var(--app-background)] transition-colors peer-checked:border-[var(--primary-blue)] peer-checked:bg-[var(--primary-blue)] peer-focus-visible:ring-2 peer-focus-visible:ring-[var(--light-blue)] peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-[var(--app-background)]" />
        <span className="pointer-events-none relative ml-1 h-4 w-4 rounded-full bg-[var(--secondary-text)] shadow-sm transition-transform peer-checked:translate-x-5 peer-checked:bg-white" />
      </label>
    );
  }
);

Switch.displayName = "Switch";

export { Switch };
