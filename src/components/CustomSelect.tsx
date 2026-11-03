import React, { useState, useRef, useEffect, useCallback } from 'react';
import { ChevronDown, Check } from 'lucide-react';
import { motion, AnimatePresence, type Variants } from 'framer-motion';

export interface SelectOption {
  value: string;
  label: string;
  icon?: React.ReactNode;
  badge?: string;
}

interface CustomSelectProps {
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  dir?: 'rtl' | 'ltr';
}

export const CustomSelect: React.FC<CustomSelectProps> = ({
  options,
  value,
  onChange,
  placeholder = 'اختر...',
  className = '',
  disabled = false,
  dir = 'rtl',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [dynamicMaxHeight, setDynamicMaxHeight] = useState<number>(260);

  const containerRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find((opt) => opt.value === value);

  // Measure viewport space strictly below to dynamically adjust height without overflowing
  const calculateAvailableSpace = useCallback(() => {
    if (!containerRef.current) return;

    const rect = containerRef.current.getBoundingClientRect();
    const viewportHeight = window.innerHeight;
    const safetyMargin = 16; // Margin from bottom edge of screen

    const spaceBelow = viewportHeight - rect.bottom - safetyMargin;

    // The dropdown always stays below the button. We dynamically cap maxHeight to available space:
    // Minimum comfortable height 140px, default target up to 300px.
    const calculatedHeight = Math.max(140, Math.min(300, Math.floor(spaceBelow)));
    setDynamicMaxHeight(calculatedHeight);
  }, []);

  // Recalculate available space when opening or on window resize / scroll
  useEffect(() => {
    if (!isOpen) return;

    calculateAvailableSpace();

    const handleResizeOrScroll = () => {
      calculateAvailableSpace();
    };

    window.addEventListener('resize', handleResizeOrScroll);
    window.addEventListener('scroll', handleResizeOrScroll, true);

    return () => {
      window.removeEventListener('resize', handleResizeOrScroll);
      window.removeEventListener('scroll', handleResizeOrScroll, true);
    };
  }, [isOpen, calculateAvailableSpace]);

  // Click outside to close
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, []);

  // Keyboard navigation & accessibility
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        setIsOpen(false);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        const currentIndex = options.findIndex((opt) => opt.value === value);
        const nextIndex = currentIndex < options.length - 1 ? currentIndex + 1 : 0;
        onChange(options[nextIndex].value);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        const currentIndex = options.findIndex((opt) => opt.value === value);
        const prevIndex = currentIndex > 0 ? currentIndex - 1 : options.length - 1;
        onChange(options[prevIndex].value);
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setIsOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, options, value, onChange]);

  const handleToggle = () => {
    if (disabled) return;
    if (!isOpen) {
      calculateAvailableSpace();
    }
    setIsOpen((prev) => !prev);
  };

  const handleSelect = (optValue: string) => {
    onChange(optValue);
    setIsOpen(false);
  };

  // Staggered motion container variants
  const menuVariants: Variants = {
    hidden: {
      opacity: 0,
      y: -8,
      scale: 0.95,
      transition: {
        duration: 0.14,
        ease: 'easeOut',
      },
    },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: {
        type: 'spring',
        stiffness: 460,
        damping: 26,
        mass: 0.6,
        staggerChildren: 0.03, // Sequential cascade animation for each option
        delayChildren: 0.015,
      },
    },
    exit: {
      opacity: 0,
      y: -6,
      scale: 0.96,
      transition: {
        duration: 0.12,
        ease: 'easeIn',
      },
    },
  };

  // Sequential item variants
  const itemVariants: Variants = {
    hidden: {
      opacity: 0,
      x: dir === 'rtl' ? 8 : -8,
      scale: 0.96,
    },
    visible: {
      opacity: 1,
      x: 0,
      scale: 1,
      transition: {
        type: 'spring',
        stiffness: 500,
        damping: 28,
      },
    },
  };

  return (
    <div ref={containerRef} className={`relative w-full ${className}`} dir={dir}>
      {/* Trigger Button */}
      <motion.button
        type="button"
        disabled={disabled}
        onClick={handleToggle}
        whileTap={{ scale: disabled ? 1 : 0.985 }}
        className={`w-full h-11 flex items-center justify-between gap-1.5 sm:gap-2 px-2.5 sm:px-3 rounded-xl border text-xs sm:text-sm font-semibold transition-all duration-200 outline-none cursor-pointer select-none ${
          isOpen
            ? 'bg-white dark:bg-slate-900 border-blue-500 ring-3 ring-blue-500/20 text-slate-900 dark:text-white shadow-md'
            : 'bg-slate-50/90 dark:bg-slate-900/60 border-slate-200/90 dark:border-slate-700/70 text-slate-800 dark:text-slate-100 hover:border-slate-300 dark:hover:border-slate-600 hover:bg-slate-100/80 dark:hover:bg-slate-900/80 shadow-xs'
        } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
      >
        <div className="flex items-center gap-1.5 min-w-0 flex-1">
          {selectedOption?.icon && (
            <div className="w-5 h-5 rounded-md bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
              {selectedOption.icon}
            </div>
          )}
          <span className="font-semibold text-xs sm:text-sm whitespace-nowrap overflow-hidden text-ellipsis">
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {selectedOption?.badge && (
            <span className="px-1.5 py-0.5 text-[10px] font-mono font-bold rounded-md bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border border-blue-200/80 dark:border-blue-800/60 shrink-0">
              {selectedOption.badge}
            </span>
          )}
          <div className={`w-4.5 h-4.5 rounded-md flex items-center justify-center transition-colors shrink-0 ${isOpen ? 'bg-blue-50 dark:bg-blue-950/80' : ''}`}>
            <ChevronDown
              className={`w-4 h-4 text-slate-400 dark:text-slate-400 transition-transform duration-250 ease-in-out ${
                isOpen ? 'rotate-180 text-blue-600 dark:text-blue-400' : ''
              }`}
            />
          </div>
        </div>
      </motion.button>

      {/* Floating Dropdown List: ALWAYS drops down (top-full mt-1.5) with dynamic max-height & sequential animation */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            ref={listRef}
            variants={menuVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            style={{
              maxHeight: `${dynamicMaxHeight}px`,
              transformOrigin: 'top center',
            }}
            className="absolute top-full mt-1.5 left-0 right-0 min-w-full sm:min-w-[190px] z-[300] overflow-y-auto bg-white dark:bg-[#0c1222] rounded-2xl border border-slate-200/90 dark:border-indigo-500/30 shadow-[0_20px_45px_rgba(0,0,0,0.6)] p-1.5 space-y-1 text-xs hide-scrollbar"
            role="listbox"
          >
            {options.map((option) => {
              const isSelected = option.value === value;
              return (
                <motion.button
                  key={option.value}
                  type="button"
                  variants={itemVariants}
                  whileHover={{
                    scale: 1.008,
                    x: dir === 'rtl' ? -3 : 3,
                  }}
                  whileTap={{ scale: 0.985 }}
                  onClick={() => handleSelect(option.value)}
                  className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-xs cursor-pointer text-right transition-colors duration-150 select-none ${
                    isSelected
                      ? 'bg-blue-500/12 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400 font-bold border border-blue-500/30 shadow-xs'
                      : 'text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100/90 dark:hover:bg-slate-800/80 border border-transparent'
                  }`}
                  role="option"
                  aria-selected={isSelected}
                >
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    {option.icon ? (
                      <div
                        className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 border ${
                          isSelected
                            ? 'bg-blue-500 text-white border-blue-600'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200/70 dark:border-slate-700/70'
                        }`}
                      >
                        {option.icon}
                      </div>
                    ) : (
                      <div
                        className={`w-2 h-2 rounded-full shrink-0 transition-colors ${
                          isSelected
                            ? 'bg-blue-600 dark:bg-blue-400 ring-2 ring-blue-500/30'
                            : 'bg-slate-300 dark:bg-slate-700'
                        }`}
                      />
                    )}
                    <span className="font-medium text-xs sm:text-sm whitespace-nowrap">{option.label}</span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {option.badge && (
                      <span
                        className={`px-1.5 py-0.5 text-[10px] font-mono font-bold rounded-md border ${
                          isSelected
                            ? 'bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 border-blue-200/80 dark:border-blue-600/50'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200/70 dark:border-slate-700/70'
                        }`}
                      >
                        {option.badge}
                      </span>
                    )}

                    {isSelected && (
                      <motion.div
                        initial={{ scale: 0, rotate: -20 }}
                        animate={{ scale: 1, rotate: 0 }}
                        transition={{ duration: 0.18, ease: 'easeInOut' }}
                        className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-xs"
                      >
                        <Check className="w-3 h-3 stroke-[3]" />
                      </motion.div>
                    )}
                  </div>
                </motion.button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

