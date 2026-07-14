'use client';

import * as React from 'react';
import { forwardRef } from 'react';

type SelectProps = React.SelectHTMLAttributes<HTMLSelectElement>;

const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, ...props }, ref) => {
    return (
      <select
        className={`flex h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--app-background)] px-3 py-2 text-sm text-[var(--primary-text)] transition-colors hover:border-[var(--border-hover)] focus-visible:border-[var(--light-blue)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(137,217,255,0.18)] disabled:pointer-events-none disabled:opacity-50 ${className || ''}`}
        ref={ref}
        {...props}
      />
    );
  }
);

Select.displayName = "Select";

export { Select };
