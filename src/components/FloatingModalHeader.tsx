import React from 'react';
import { CloseButton } from './CloseButton';

export interface FloatingModalHeaderProps {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
  onClose: () => void;
  tooltipContent?: string;
  children?: React.ReactNode;
  className?: string;
}

/**
 * Standard Header - A clean, spacious, standard modal header bar with comfortable sizing.
 */
export const FloatingModalHeader: React.FC<FloatingModalHeaderProps> = ({
  title,
  subtitle,
  icon,
  badge,
  onClose,
  tooltipContent,
  children,
  className = '',
}) => {
  return (
    <div
      className={`w-full shrink-0 select-none px-5 sm:px-6 py-3.5 sm:py-4.5 flex items-center justify-between gap-3 ${className}`}
    >
      <div className="flex items-center gap-3 sm:gap-3.5 min-w-0 flex-1">
        {icon && <div className="shrink-0">{icon}</div>}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-bold text-base sm:text-lg text-slate-900 dark:text-white tracking-tight truncate">
              {title}
            </h3>
            {badge && <div className="shrink-0">{badge}</div>}
          </div>
          {subtitle && (
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium truncate leading-tight mt-0.5">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {children}
        <CloseButton onClick={onClose} tooltipContent={tooltipContent} size="md" />
      </div>
    </div>
  );
};




