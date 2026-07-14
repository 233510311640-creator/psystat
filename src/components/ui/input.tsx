'use client';

import * as React from 'react';
import { InputHTMLAttributes, forwardRef } from 'react';

type InputProps = InputHTMLAttributes<HTMLInputElement>;

const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={`flex h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--app-background)] px-3 py-2 text-sm text-[var(--primary-text)] transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-[var(--muted-text)] hover:border-[var(--border-hover)] focus-visible:border-[var(--light-blue)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(137,217,255,0.18)] disabled:cursor-not-allowed disabled:opacity-50 ${className || ''}`}
        ref={ref}
        {...props}
      />
    );
  }
);

Input.displayName = "Input";

export { Input };
