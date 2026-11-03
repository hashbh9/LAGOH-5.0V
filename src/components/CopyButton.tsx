import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { AnimatedCopyIcon } from './AnimatedCopyIcon';
import { TooltipPopover } from './Popover';

export interface CopyButtonProps {
  textToCopy: string;
  label?: string;
  tooltip?: string;
  onShowToast?: (msg: string, type?: 'success' | 'info' | 'error' | 'warning') => void;
  variant?: 'icon' | 'pill' | 'button';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  children?: React.ReactNode;
  iconOnly?: boolean;
  onCopySuccess?: () => void;
}

/**
 * UniversalCopyButton - A standardized, animated copy button across the entire application.
 * Features unified haptic animation, checkmark draw effect, and toast notification.
 */
export const CopyButton: React.FC<CopyButtonProps> = ({
  textToCopy,
  label = 'النص',
  tooltip,
  onShowToast,
  variant = 'icon',
  size = 'md',
  className = '',
  children,
  onCopySuccess,
}) => {
  const [isCopied, setIsCopied] = useState(false);

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!textToCopy) return;

    navigator.clipboard.writeText(textToCopy).then(() => {
      setIsCopied(true);
      onShowToast?.(`تم نسخ ${label} بنجاح`, 'success');
      onCopySuccess?.();
      setTimeout(() => setIsCopied(false), 1500);
    }).catch(() => {
      // Fallback
      const textarea = document.createElement('textarea');
      textarea.value = textToCopy;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setIsCopied(true);
      onShowToast?.(`تم نسخ ${label} بنجاح`, 'success');
      onCopySuccess?.();
      setTimeout(() => setIsCopied(false), 1500);
    });
  };

  const tooltipText = tooltip || (isCopied ? 'تم النسخ!' : `نسخ ${label}`);

  if (variant === 'button') {
    return (
      <TooltipPopover content={tooltipText} placement="top">
        <motion.button
          type="button"
          whileHover={{ y: -1 }}
          whileTap={{ scale: 0.96 }}
          transition={{ duration: 0.12, ease: 'easeOut' }}
          onClick={handleCopy}
          className={`h-8 px-2.5 rounded-lg font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer select-none [-webkit-tap-highlight-color:transparent] transition-colors duration-150 ${
            isCopied
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'bg-slate-100 hover:bg-slate-200/90 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200'
          } ${className}`}
          aria-label={tooltipText}
        >
          <AnimatedCopyIcon
            isCopied={isCopied}
            size={14}
            className="w-4 h-4 flex items-center justify-center shrink-0"
            copyIconClassName={isCopied ? 'text-white' : 'text-slate-500 dark:text-slate-400'}
            checkIconClassName="text-white"
          />
          <span className="truncate">{isCopied ? 'تم النسخ بنجاح' : (children || `نسخ ${label}`)}</span>
        </motion.button>
      </TooltipPopover>
    );
  }

  if (variant === 'pill') {
    return (
      <TooltipPopover content={tooltipText} placement="top">
        <motion.button
          type="button"
          whileHover={{ y: -1 }}
          whileTap={{ scale: 0.96 }}
          transition={{ duration: 0.12, ease: 'easeOut' }}
          onClick={handleCopy}
          className={`shrink-0 flex items-center gap-1.5 px-2.5 py-1 h-8 rounded-lg text-xs font-mono cursor-pointer whitespace-nowrap select-none [-webkit-tap-highlight-color:transparent] transition-colors duration-150 ${
            isCopied
              ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
              : 'bg-slate-100 hover:bg-slate-200/80 dark:bg-slate-800/80 dark:hover:bg-slate-700/80 text-slate-700 dark:text-slate-300'
          } ${className}`}
          aria-label={tooltipText}
        >
          {children}
          <AnimatedCopyIcon
            isCopied={isCopied}
            size={13}
            className="w-3.5 h-3.5 flex items-center justify-center shrink-0"
            copyIconClassName="text-cyan-600 dark:text-cyan-400"
            checkIconClassName="text-emerald-500"
          />
        </motion.button>
      </TooltipPopover>
    );
  }

  // Default: icon variant
  const sizeClasses = {
    sm: 'w-6 h-6 min-w-[24px] min-h-[24px] text-xs',
    md: 'w-7 h-7 min-w-[28px] min-h-[28px] text-xs',
    lg: 'w-8 h-8 min-w-[32px] min-h-[32px] text-xs',
  }[size];

  return (
    <TooltipPopover content={tooltipText} placement="top">
      <motion.button
        type="button"
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.94 }}
        transition={{ duration: 0.12, ease: 'easeOut' }}
        onClick={handleCopy}
        className={`flex items-center justify-center cursor-pointer select-none shrink-0 [-webkit-tap-highlight-color:transparent] transition-colors duration-150 ${sizeClasses} ${
          isCopied
            ? 'text-emerald-500 dark:text-emerald-400'
            : 'text-slate-400 dark:text-slate-500 hover:text-cyan-500 dark:hover:text-cyan-400 hover:opacity-80'
        } ${className}`}
        aria-label={tooltipText}
      >
        <AnimatedCopyIcon
          isCopied={isCopied}
          size={size === 'sm' ? 14 : 15}
          className="w-full h-full flex items-center justify-center"
          copyIconClassName="text-inherit"
          checkIconClassName="text-emerald-500"
        />
      </motion.button>
    </TooltipPopover>
  );
};
