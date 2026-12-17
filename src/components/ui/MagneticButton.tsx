import React, { useRef, useState } from 'react';
import { clsx } from 'clsx';

interface MagneticButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  children: React.ReactNode;
}

export function MagneticButton({
  variant = 'primary',
  size = 'md',
  className,
  children,
  onMouseMove,
  onMouseLeave,
  ...props
}: MagneticButtonProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [cursor, setCursor] = useState({ x: 50, y: 50 });

  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    const el = ref.current;
    if (el && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const rect = el.getBoundingClientRect();
      const dx = e.clientX - (rect.left + rect.width / 2);
      const dy = e.clientY - (rect.top + rect.height / 2);
      setOffset({ x: dx * 0.14, y: dy * 0.18 });
      setCursor({
        x: ((e.clientX - rect.left) / rect.width) * 100,
        y: ((e.clientY - rect.top) / rect.height) * 100,
      });
    }
    onMouseMove?.(e);
  };

  const handleMouseLeave = (e: React.MouseEvent<HTMLButtonElement>) => {
    setOffset({ x: 0, y: 0 });
    onMouseLeave?.(e);
  };

  const variantClasses = {
    primary:
      'bg-gradient-to-r from-[#2DD4BF] to-[#34D399] text-[#05070D] font-semibold shadow-[0_0_24px_rgba(45,212,191,0.3)] hover:shadow-[0_0_34px_rgba(45,212,191,0.5)]',
    secondary:
      'bg-slate-900/75 text-slate-100 border border-slate-700/80 hover:border-[#2DD4BF]/60 hover:bg-slate-800/80',
    danger:
      'bg-[#F43F5E]/15 text-[#FDA4AF] border border-[#F43F5E]/40 hover:bg-[#F43F5E]/25',
    ghost: 'bg-transparent text-slate-300 hover:text-white hover:bg-white/5',
  }[variant];

  const sizeClasses = {
    sm: 'px-3.5 py-1.5 text-xs rounded-lg',
    md: 'px-5 py-2.5 text-sm rounded-xl',
    lg: 'px-7 py-3.5 text-base rounded-xl',
  }[size];

  return (
    <button
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        transform: `translate3d(${offset.x.toFixed(1)}px, ${offset.y.toFixed(1)}px, 0)`,
      }}
      className={clsx(
        'relative inline-flex items-center justify-center gap-2 overflow-hidden transition-[transform,box-shadow,background-color,border-color] duration-200 ease-out disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer',
        variantClasses,
        sizeClasses,
        className
      )}
      {...props}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 hover:opacity-100"
        style={{
          background: `radial-gradient(circle at ${cursor.x}% ${cursor.y}%, rgba(255,255,255,0.22), transparent 60%)`,
        }}
      />
      <span className="relative z-10 inline-flex items-center gap-2">{children}</span>
    </button>
  );
}
