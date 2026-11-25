import React from 'react';
import { cn } from '@/lib/utils';
import { Loader2 } from 'lucide-react';

interface ShinyCTAProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    children: React.ReactNode;
    className?: string;
    isLoading?: boolean;
}

export const ShinyCTA = React.memo(
  React.forwardRef<HTMLButtonElement, ShinyCTAProps>(
    ({ children, className, isLoading = false, disabled, ...props }, ref) => {
      return (
        <button
          ref={ref}
          disabled={disabled || isLoading}
          className={cn("shiny-cta shiny-cta-wrapper", className)}
          {...props}
        >
          <span>
            {isLoading && <Loader2 className="w-4 h-4 animate-spin shrink-0" />}
            {children}
          </span>
        </button>
      );
    }
  )
);

ShinyCTA.displayName = "ShinyCTA";
