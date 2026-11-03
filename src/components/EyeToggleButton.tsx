import React from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { TooltipPopover } from './Popover';

export interface EyeToggleButtonProps {
  show: boolean;
  onToggle: () => void;
  className?: string;
  iconClassName?: string;
  showTextLabel?: boolean;
  variant?: 'input' | 'button' | 'ghost';
  tooltipPlacement?: 'top' | 'bottom' | 'left' | 'right';
  disableTooltip?: boolean;
}

/**
 * EyeToggleButton - Sleek, unified visibility toggle for passwords, PINs, and secret fields.
 * Designed with precise proportions to prevent input clipping, overlap, or layout jumps.
 */
export const EyeToggleButton: React.FC<EyeToggleButtonProps> = ({
  show,
  onToggle,
  className = '',
  iconClassName = 'w-3.5 h-3.5',
  showTextLabel = false,
  variant = 'input',
  tooltipPlacement = 'top',
  disableTooltip = false,
}) => {
  const isInputVariant = variant === 'input';
  const isGhostVariant = variant === 'ghost';

  const baseStyle = isInputVariant
    ? `w-8 h-8 flex items-center justify-center cursor-pointer select-none transition-colors ${
        show
          ? 'text-indigo-600 dark:text-indigo-400 hover:opacity-80'
          : 'text-slate-400 dark:text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400'
      }`
    : isGhostVariant
    ? `p-1.5 cursor-pointer select-none transition-colors ${
        show
          ? 'text-indigo-600 dark:text-indigo-400 hover:opacity-80'
          : 'text-slate-400 hover:text-indigo-600 dark:text-slate-500 dark:hover:text-indigo-400'
      }`
    : `flex items-center justify-center gap-1 px-2 h-8 text-xs font-semibold cursor-pointer select-none shrink-0 [-webkit-tap-highlight-color:transparent] transition-colors ${
        show
          ? 'text-indigo-600 dark:text-indigo-400 hover:opacity-80'
          : 'text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400'
      }`;

  const buttonElement = (
    <motion.button
      type="button"
      whileHover={{ y: -1 }}
      whileTap={{ scale: 0.96 }}
      transition={{ duration: 0.12, ease: 'easeOut' }}
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      aria-label={show ? 'إخفاء كلمة المرور' : 'كشف كلمة المرور'}
      className={`${baseStyle} ${className}`}
    >
      <div className="relative flex items-center justify-center">
        <AnimatePresence initial={false} mode="wait">
          {show ? (
            <motion.div
              key="eye-off"
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.6, opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="flex items-center justify-center"
            >
              <EyeOff className={iconClassName} />
            </motion.div>
          ) : (
            <motion.div
              key="eye"
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.6, opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="flex items-center justify-center"
            >
              <Eye className={iconClassName} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      {showTextLabel && (
        <span className="text-[11px] font-bold px-0.5">
          {show ? 'إخفاء' : 'عرض'}
        </span>
      )}
    </motion.button>
  );

  if (disableTooltip) {
    return buttonElement;
  }

  return (
    <TooltipPopover content={show ? 'إخفاء كلمة المرور' : 'كشف كلمة المرور'} placement={tooltipPlacement}>
      {buttonElement}
    </TooltipPopover>
  );
};
