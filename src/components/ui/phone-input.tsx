'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

function formatPhone(raw: string): string {
  const local = raw.replace(/^\+?504[\s-]?/, '');
  const digits = local.replace(/\D/g, '').slice(0, 8);
  if (!digits) return '+504 ';
  if (digits.length <= 4) return `+504 ${digits}`;
  return `+504 ${digits.slice(0, 4)}-${digits.slice(4)}`;
}

interface PhoneInputProps extends Omit<React.ComponentProps<'input'>, 'type' | 'onChange'> {
  onChange?: (value: string) => void;
}

const PhoneInput = React.forwardRef<HTMLInputElement, PhoneInputProps>(
  ({ className, value, onChange, onFocus, ...props }, ref) => {
    function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
      onChange?.(formatPhone(e.target.value));
    }

    function handleFocus(e: React.FocusEvent<HTMLInputElement>) {
      // Si está vacío, inicializar con el prefijo
      if (!value) onChange?.('+504 ');
      onFocus?.(e);
    }

    return (
      <input
        ref={ref}
        type="tel"
        value={value || '+504 '}
        onChange={handleChange}
        onFocus={handleFocus}
        className={cn(
          'h-8 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1 text-base transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm',
          className
        )}
        {...props}
      />
    );
  }
);

PhoneInput.displayName = 'PhoneInput';
export { PhoneInput };
