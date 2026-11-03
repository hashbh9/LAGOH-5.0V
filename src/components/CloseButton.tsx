import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { motion } from 'framer-motion';
import { TooltipPopover } from './Popover';

interface CloseButtonProps {
  onClick: (e?: React.MouseEvent) => void;
  className?: string;
  tooltipContent?: string;
  size?: 'sm' | 'md' | 'lg';
  ariaLabel?: string;
  autoFocus?: boolean;
  enableEsc?: boolean;
}

/**
 * Polished, ergonomic 'X' Close / Exit Button.
 * Features:
 * - Perfectly centered Lucide X icon with clean optical balance
 * - Smooth ease-in-out scale on hover and active tap
 * - Fluid color and background transition with ease-in-out timing
 * - Safe from transform-fighting jitter (no conflicting CSS transition-all)
 * - Keyboard Esc shortcut support
 * - Native accessible title and aria-label
 */
export const CloseButton: React.FC<CloseButtonProps> = ({
  onClick,
  className = '',
  tooltipContent = 'إغلاق',
  size = 'md',
  ariaLabel = 'إغلاق',
  autoFocus,
  enableEsc = true,
}) => {
  // Global Esc key handler
  useEffect(() => {
    if (!enableEsc) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        onClick();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [enableEsc, onClick]);

  const sizeClasses = {
    sm: 'w-8.5 h-8.5 min-w-[34px] min-h-[34px]',
    md: 'w-10 h-10 min-w-[40px] min-h-[40px] sm:w-10.5 sm:h-10.5 sm:min-w-[42px] sm:min-h-[42px]',
    lg: 'w-11 h-11 min-w-[44px] min-h-[44px]',
  }[size];

  const iconSizes = {
    sm: 'w-4.5 h-4.5',
    md: 'w-5 h-5',
    lg: 'w-5.5 h-5.5',
  }[size];

  return (
    <TooltipPopover content={tooltipContent} placement="bottom">
      <motion.button
        type="button"
        onClick={onClick}
        autoFocus={autoFocus}
        aria-label={ariaLabel}
        whileHover={{
          scale: 1.06,
        }}
        whileTap={{
          scale: 0.94,
        }}
        transition={{ type: 'spring', stiffness: 450, damping: 25 }}
        className={`close-button group relative rounded-full flex items-center justify-center cursor-pointer select-none
          bg-slate-100 hover:bg-rose-600 text-slate-600 hover:text-white
          dark:bg-slate-800/80 dark:hover:bg-rose-600 dark:text-slate-300 dark:hover:text-white
          border border-slate-200/80 hover:border-rose-600 dark:border-slate-700/80 dark:hover:border-rose-600
          focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-rose-500/40
          transition-colors duration-150
          ${sizeClasses} ${className}`}
      >
        <X
          className={`${iconSizes} stroke-[2.3] transition-transform duration-200 ease-out group-hover:rotate-90`}
        />
      </motion.button>
    </TooltipPopover>
  );
};
