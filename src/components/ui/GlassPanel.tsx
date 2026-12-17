import React from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

interface GlassPanelProps extends React.HTMLAttributes<HTMLDivElement> {
  glow?: boolean;
  children: React.ReactNode;
}

export function GlassPanel({ glow = false, className, children, ...props }: GlassPanelProps) {
  return (
    <div
      className={twMerge(
        clsx(
          'rounded-2xl transition-colors duration-300',
          glow ? 'glass-panel-glow' : 'glass-panel',
          className
        )
      )}
      {...props}
    >
      {children}
    </div>
  );
}
