import React from 'react';

export interface ToggleSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  color?: 'cyan' | 'indigo' | 'amber' | 'emerald' | 'teal' | 'rose';
  disabled?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  id?: string;
  'aria-label'?: string;
}

const colorMap = {
  cyan: 'bg-cyan-600 dark:bg-cyan-500 shadow-cyan-600/30',
  indigo: 'bg-indigo-600 dark:bg-indigo-500 shadow-indigo-600/30',
  amber: 'bg-amber-500 dark:bg-amber-500 shadow-amber-500/30',
  emerald: 'bg-emerald-600 dark:bg-emerald-500 shadow-emerald-600/30',
  teal: 'bg-teal-600 dark:bg-teal-500 shadow-teal-600/30',
  rose: 'bg-rose-600 dark:bg-rose-500 shadow-rose-600/30',
};

/**
 * Universal ToggleSwitch - Standardized toggle switch across the entire app.
 * Provides consistent physics, spring animations, size, and visual states.
 */
export const ToggleSwitch: React.FC<ToggleSwitchProps> = ({
  checked,
  onChange,
  color = 'cyan',
  disabled = false,
  size = 'md',
  className = '',
  id,
  'aria-label': ariaLabel,
}) => {
  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (disabled) return;
    onChange(!checked);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      onChange(!checked);
    }
  };

  // Dimensions
  const containerClasses = {
    sm: 'w-9 h-5 p-0.5',
    md: 'w-11 h-6 p-0.5',
    lg: 'w-13 h-7 p-0.5',
  }[size];

  const knobClasses = {
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-6 h-6',
  }[size];

  const travelClass = {
    sm: checked ? 'translate-x-4' : 'translate-x-0',
    md: checked ? 'translate-x-5' : 'translate-x-0',
    lg: checked ? 'translate-x-6' : 'translate-x-0',
  }[size];

  const activeColorClass = colorMap[color] || colorMap.cyan;

  return (
    <div
      id={id}
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      tabIndex={disabled ? -1 : 0}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      dir="ltr"
      style={{ direction: 'ltr' }}
      className={`relative inline-flex items-center rounded-full cursor-pointer transition-colors duration-250 select-none shrink-0 outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 focus-visible:ring-offset-2 ${
        disabled ? 'opacity-50 cursor-not-allowed' : ''
      } ${
        checked
          ? `${activeColorClass} shadow-sm`
          : 'bg-slate-300 dark:bg-slate-700 border border-slate-300/70 dark:border-slate-600/70'
      } ${containerClasses} ${className}`}
    >
      <div
        className={`bg-white rounded-full shadow-[0_1px_3px_rgba(0,0,0,0.25)] shrink-0 pointer-events-none flex items-center justify-center transform transition-transform duration-250 [transition-timing-function:cubic-bezier(0.34,1.56,0.64,1)] ${knobClasses} ${travelClass}`}
      >
        {/* Subtle inner active indicator dot */}
        {checked && (
          <div
            className={`w-1.5 h-1.5 rounded-full transition-all duration-150 ${
              color === 'amber' ? 'bg-amber-600' : 'bg-cyan-600 dark:bg-cyan-500'
            }`}
          />
        )}
      </div>
    </div>
  );
};
