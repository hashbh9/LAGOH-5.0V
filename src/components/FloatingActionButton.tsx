import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Lock } from 'lucide-react';
import { TooltipPopover } from './Popover';

export interface FabSpeedDialItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number | string }>;
  gradientClass?: string;
  onClick: () => void;
}

export interface FloatingActionButtonProps {
  label: string;
  icon?: React.ComponentType<{ className?: string; strokeWidth?: number | string }>;
  onClick?: () => void;
  gradientClass?: string;
  isReadOnly?: boolean;
  onReadOnlyAttempt?: () => void;
  bottomOffsetClass?: string;
  className?: string;
  speedDialItems?: FabSpeedDialItem[];
  tooltip?: string;
}

/**
 * Triggers subtle hardware vibration if supported by the browser/device
 */
export const triggerHapticPulse = (durationMs: number = 18) => {
  if (typeof window !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate(durationMs);
    } catch {
      // Ignored if device or browser permissions restrict vibration
    }
  }
};

export const FloatingActionButton: React.FC<FloatingActionButtonProps> = ({
  label,
  icon: Icon = Plus,
  onClick,
  gradientClass = 'bg-gradient-to-r from-indigo-600 to-blue-600 shadow-indigo-500/25',
  isReadOnly = false,
  onReadOnlyAttempt,
  bottomOffsetClass = 'bottom-20 sm:bottom-22',
  className = '',
  speedDialItems,
  tooltip,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isShaking, setIsShaking] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const hasSpeedDial = Boolean(speedDialItems && speedDialItems.length > 0);

  // Close speed dial when clicking outside
  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (e: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [isOpen]);

  const handleMainClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    triggerHapticPulse(18);
    setIsShaking(true);
    setTimeout(() => setIsShaking(false), 260);

    if (isReadOnly) {
      if (onReadOnlyAttempt) onReadOnlyAttempt();
      return;
    }

    if (hasSpeedDial) {
      setIsOpen((prev) => !prev);
    } else {
      onClick?.();
    }
  };

  const handleItemClick = (item: FabSpeedDialItem, e: React.MouseEvent) => {
    e.stopPropagation();
    triggerHapticPulse(16);
    setIsOpen(false);
    item.onClick();
  };

  return (
    <>
      {/* Backdrop for speed-dial */}
      <AnimatePresence>
        {hasSpeedDial && isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={() => setIsOpen(false)}
            className="fixed inset-0 z-[34] bg-black/35 backdrop-blur-[2px] select-none"
          />
        )}
      </AnimatePresence>

      <div
        ref={containerRef}
        className={`fixed left-4 sm:left-6 md:left-8 ${bottomOffsetClass} z-[35] flex flex-col items-start select-none pointer-events-auto ${className}`}
      >
        {/* Speed-dial items list */}
        <AnimatePresence>
          {hasSpeedDial && isOpen && (
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.95 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col items-start gap-2 mb-2.5"
            >
              {speedDialItems!.map((item, index) => {
                const ItemIcon = item.icon;
                return (
                  <motion.button
                    key={item.id}
                    type="button"
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -8 }}
                    transition={{
                      duration: 0.16,
                      delay: index * 0.02,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    whileHover={{ scale: 1.03, x: 2 }}
                    whileTap={{ scale: 0.96 }}
                    onClick={(e) => handleItemClick(item, e)}
                    className={`flex items-center gap-2.5 h-9 px-3 rounded-xl shadow-md border border-white/15 text-white font-medium text-xs cursor-pointer whitespace-nowrap [-webkit-tap-highlight-color:transparent] backdrop-blur-md ${
                      item.gradientClass || 'bg-slate-800'
                    }`}
                  >
                    <div className="w-5 h-5 rounded-md bg-white/20 flex items-center justify-center shrink-0">
                      <ItemIcon className="w-3 h-3 text-white" strokeWidth={2} />
                    </div>
                    <span>{item.label}</span>
                  </motion.button>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main Floating Action Button */}
        <TooltipPopover content={tooltip || (isReadOnly ? 'وضع القراءة فقط مفعل' : label)} placement="top">
          <motion.button
            type="button"
            aria-label={label}
            whileHover={{ y: -1.5, scale: 1.025 }}
            whileTap={{ scale: 0.95, y: 0 }}
            transition={{ type: 'spring', stiffness: 500, damping: 26, mass: 0.6 }}
            variants={{
              idle: {
                x: 0,
                scale: 1,
              },
              shaking: {
                x: [0, -2.5, 2.5, -1.8, 1.8, -0.8, 0.8, 0],
                scale: [1, 0.95, 1.02, 1],
                transition: {
                  duration: 0.26,
                  ease: 'easeInOut',
                },
              },
            }}
            animate={isShaking ? 'shaking' : 'idle'}
            onClick={handleMainClick}
            className={`group relative flex items-center gap-2 h-11 sm:h-11.5 px-3.5 sm:px-4 rounded-full text-white font-semibold text-xs sm:text-[13px] shadow-[0_8px_20px_-3px_rgba(0,0,0,0.28)] hover:shadow-[0_12px_24px_-4px_rgba(0,0,0,0.35)] border border-white/20 dark:border-white/15 cursor-pointer select-none [-webkit-tap-highlight-color:transparent] backdrop-blur-md transition-shadow duration-200 ${
              isReadOnly
                ? 'bg-slate-700/90 text-slate-300 border-slate-600/40 shadow-none'
                : gradientClass
            }`}
          >
            <div className="flex items-center justify-center shrink-0">
              {isReadOnly ? (
                <Lock className="w-3.5 h-3.5 text-slate-300" strokeWidth={2} />
              ) : hasSpeedDial ? (
                <motion.div
                  animate={{ rotate: isOpen ? 45 : 0 }}
                  transition={{ duration: 0.2, ease: 'easeOut' }}
                >
                  <Plus className="w-4 h-4 text-white" strokeWidth={2.4} />
                </motion.div>
              ) : (
                <Icon className="w-4 h-4 text-white" strokeWidth={2.2} />
              )}
            </div>

            <span className="tracking-tight text-white whitespace-nowrap">
              {hasSpeedDial && isOpen ? 'إلغاء' : label}
            </span>
          </motion.button>
        </TooltipPopover>
      </div>
    </>
  );
};
