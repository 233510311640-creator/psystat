'use client';

import * as React from 'react';
import { ButtonHTMLAttributes, forwardRef } from 'react';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link';
  size?: 'default' | 'sm' | 'lg' | 'icon';
}

const buttonVariants = ({
  variant = 'default',
  size = 'default',
  className,
}: ButtonProps) => {
  const base = "inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-[background-color,border-color,color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--light-blue)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--app-background)] active:translate-y-px disabled:pointer-events-none disabled:opacity-45";
  
  const variantClasses = {
    default: "border border-[var(--primary-blue)] bg-[var(--primary-blue)] text-white shadow-[0_10px_24px_rgba(34,52,255,0.2)] hover:border-[var(--blue-hover)] hover:bg-[var(--blue-hover)]",
    destructive: "border border-[rgba(248,113,113,0.45)] bg-[rgba(248,113,113,0.12)] text-[var(--error)] hover:bg-[rgba(248,113,113,0.2)]",
    outline: "border border-[var(--border)] bg-[rgba(17,28,46,0.55)] text-[var(--primary-text)] hover:border-[var(--border-hover)] hover:bg-[var(--elevated-surface)]",
    secondary: "border border-[var(--border)] bg-[var(--elevated-surface)] text-[var(--primary-text)] hover:border-[var(--border-hover)]",
    ghost: "border border-transparent text-[var(--secondary-text)] hover:bg-[var(--elevated-surface)] hover:text-[var(--primary-text)]",
    link: "text-[var(--light-blue)] underline-offset-4 hover:underline"
  };
  
  const sizeClasses = {
    default: "h-10 px-4 py-2 text-sm",
    sm: "h-8 rounded-lg px-3 text-xs",
    lg: "h-12 px-6 text-sm",
    icon: "h-10 w-10"
  };

  return `${base} ${variantClasses[variant]} ${sizeClasses[size]} ${className || ''}`;
};

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => {
    return (
      <button
        className={buttonVariants({ variant, size, className })}
        ref={ref}
        {...props}
      />
    );
  }
);

Button.displayName = "Button";

export { Button };
