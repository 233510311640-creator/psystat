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
      <div className="relative inline-flex h-6 w-11 items-center rounded-full">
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
        <div className={`
          pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white transition 
          peer-checked:translate-x-6 peer-checked:bg-indigo-600
          relative
        `}>
          {/* Thumb */}
        </div>
        <div className={`
          absolute inset-y-0 left-0 flex items-center justify-start rounded-full bg-gray-200 transition 
          peer-checked:bg-indigo-600
          w-11 h-6
        `}
        />
      </div>
    );
  }
);

Switch.displayName = "Switch";

export { Switch };