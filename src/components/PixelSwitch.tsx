import React from 'react';

export interface PixelSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  ariaLabel?: string;
  className?: string;
  id?: string;
  color?: 'emerald' | 'cyan' | 'indigo' | 'amber' | 'teal';
}

const colorThemes = {
  emerald: 'bg-emerald-500 shadow-emerald-500/30',
  cyan: 'bg-cyan-500 shadow-cyan-500/30',
  indigo: 'bg-indigo-500 shadow-indigo-500/30',
  amber: 'bg-amber-500 shadow-amber-500/30',
  teal: 'bg-teal-500 shadow-teal-500/30',
};

/**
 * Clean, modern, ergonomic Toggle Switch component with smooth spring physics
 * and instant visual feedback (green when ON, sleek slate when OFF).
 * Uses CSS hardware-accelerated transforms anchored directly to the switch track
 * to prevent any layout drift or detached knob motion when containers/fields animate.
 */
export const PixelSwitch: React.FC<PixelSwitchProps> = ({
  checked,
  onChange,
  disabled = false,
  ariaLabel = 'تبديل الحالة',
  className = '',
  id,
  color = 'emerald',
}) => {
  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (disabled) return;
    onChange(!checked);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      onChange(!checked);
    }
  };

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      id={id}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      dir="ltr"
      className={`relative inline-flex items-center h-6 w-11 shrink-0 p-0.5 rounded-full cursor-pointer transition-colors duration-250 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 select-none touch-manipulation shadow-inner ${
        checked
          ? colorThemes[color] || colorThemes.emerald
          : 'bg-slate-300 dark:bg-slate-700'
      } ${
        disabled
          ? 'opacity-40 cursor-not-allowed pointer-events-none'
          : 'hover:opacity-95 active:scale-95'
      } ${className}`}
      style={{ direction: 'ltr' }}
    >
      {/* Sliding Circular Knob - Anchored securely, zero layout drift */}
      <span
        aria-hidden="true"
        className={`pointer-events-none block h-5 w-5 rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.3)] shrink-0 transform transition-transform duration-250 [transition-timing-function:cubic-bezier(0.34,1.56,0.64,1)] ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  );
};
