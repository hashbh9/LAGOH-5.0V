import React, { useState, useRef, useEffect } from 'react';
import {
  Filter,
  Check,
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
  Clock,
  Calendar,
  ArrowUpDown,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export type DebtSortOption = 'none' | 'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc';

export interface SortOptionItem {
  value: DebtSortOption;
  label: string;
  shortLabel: string;
  icon: React.ReactNode;
  badge?: string;
}

export const DEBT_SORT_OPTIONS: SortOptionItem[] = [
  {
    value: 'none',
    label: 'بدون فرز (الترتيب الأصلي)',
    shortLabel: 'بدون فرز',
    icon: <Filter className="w-3.5 h-3.5 text-slate-400" />,
    badge: 'تلقائي',
  },
  {
    value: 'date-desc',
    label: 'التاريخ: الأحدث أولاً',
    shortLabel: 'الأحدث تاريخاً',
    icon: <Clock className="w-3.5 h-3.5 text-indigo-500" />,
    badge: 'أحدث',
  },
  {
    value: 'date-asc',
    label: 'التاريخ: الأقدم أولاً',
    shortLabel: 'الأقدم تاريخاً',
    icon: <Calendar className="w-3.5 h-3.5 text-indigo-500" />,
    badge: 'أقدم',
  },
  {
    value: 'amount-desc',
    label: 'المبلغ: من الأعلى للأقل',
    shortLabel: 'الأعلى مبلغاً',
    icon: <ArrowDownWideNarrow className="w-3.5 h-3.5 text-emerald-500" />,
    badge: 'أعلى',
  },
  {
    value: 'amount-asc',
    label: 'المبلغ: من الأقل للأعلى',
    shortLabel: 'الأقل مبلغاً',
    icon: <ArrowUpNarrowWide className="w-3.5 h-3.5 text-emerald-500" />,
    badge: 'أقل',
  },
];

interface DebtSortDropdownProps {
  value: DebtSortOption;
  onChange: (value: DebtSortOption) => void;
  className?: string;
  align?: 'left' | 'right';
  labelPrefix?: string;
  variant?: 'default' | 'button';
}

export const DebtSortDropdown: React.FC<DebtSortDropdownProps> = ({
  value,
  onChange,
  className = '',
  align = 'left',
  labelPrefix: _labelPrefix,
  variant: _variant = 'default',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const isSorted = value !== 'none';

  // Outside click handler
  useEffect(() => {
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
  }, []);

  return (
    <div
      ref={containerRef}
      className={`relative z-[60] inline-block ${className}`}
      data-testid="debt-sort-dropdown"
    >
      {/* Hidden Native Select for Automated Testing and Full Screen Readers Accessibility */}
      <select
        aria-label="ترتيب الديون"
        data-testid="debt-sort-native-select"
        value={value}
        onChange={(e) => onChange(e.target.value as DebtSortOption)}
        className="sr-only"
        tabIndex={-1}
      >
        <option value="none">بدون فرز (No sorting)</option>
        <option value="date-desc">التاريخ: الأحدث أولاً (Newest)</option>
        <option value="date-asc">التاريخ: الأقدم أولاً (Oldest)</option>
        <option value="amount-desc">المبلغ: من الأعلى للأقل (High to Low)</option>
        <option value="amount-asc">المبلغ: من الأقل للأعلى (Low to High)</option>
      </select>

      {/* Styled Interactive Trigger Button (Icon Only - Funnel / Filter) */}
      <motion.button
        type="button"
        whileTap={{ scale: 0.92 }}
        onClick={() => setIsOpen((prev) => !prev)}
        className={`w-11 h-11 rounded-xl border flex items-center justify-center cursor-pointer select-none transition-all duration-150 shrink-0 [-webkit-tap-highlight-color:transparent] ${
          isOpen
            ? 'bg-white dark:bg-[#0d1424] border-indigo-500 ring-2 ring-indigo-500/20 text-indigo-600 dark:text-indigo-400 shadow-xs'
            : isSorted
            ? 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-300 dark:border-indigo-800 text-indigo-600 dark:text-indigo-400 hover:border-indigo-400 hover:bg-indigo-100/60 dark:hover:bg-indigo-900/40 shadow-xs'
            : 'bg-white dark:bg-[#0d1424] border-slate-200/90 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50 dark:hover:bg-[#111a30] shadow-2xs'
        }`}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label="خيارات الفرز والترتيب"
        title="خيارات الفرز"
      >
        <Filter
          className={`w-4 h-4 transition-colors ${
            isOpen || isSorted
              ? 'text-indigo-600 dark:text-indigo-400'
              : 'text-slate-600 dark:text-slate-300'
          }`}
        />
        {isSorted && (
          <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-indigo-600 dark:bg-indigo-400 ring-2 ring-white dark:ring-[#0d1424]" />
        )}
      </motion.button>


      {/* Floating Animated Dropdown Menu with Compact Dimensions & Higher Stacking Order */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -5, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 480, damping: 28, mass: 0.55 }}
            style={{ transformOrigin: align === 'left' ? 'top left' : 'top right' }}
            className={`absolute top-full mt-1.5 ${
              align === 'left' ? 'left-0' : 'right-0'
            } w-48 sm:w-52 z-[70] bg-white dark:bg-[#0c1222] rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-[0_14px_36px_-8px_rgba(0,0,0,0.35)] p-1 space-y-0.5 text-xs select-none max-h-[calc(100dvh-160px)] overflow-y-auto hide-scrollbar`}
            role="listbox"
            aria-label="خيارات ترتيب الديون"
          >
            <div className="px-2 py-1 text-[10px] font-bold text-slate-400 dark:text-slate-500 border-b border-slate-100 dark:border-slate-800/60 mb-0.5 flex items-center justify-between">
              <span>خيارات الترتيب</span>
              <span className="text-[9px] font-medium text-slate-400/80 dark:text-slate-600">فرز فوري</span>
            </div>

            {DEBT_SORT_OPTIONS.map((opt, idx) => {
              const isSelected = opt.value === value;
              return (
                <motion.button
                  key={opt.value}
                  type="button"
                  initial={{ opacity: 0, x: -5 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.025, type: 'spring', stiffness: 520, damping: 30 }}
                  whileHover={{ scale: 1.01, x: -1.5 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={() => {
                    onChange(opt.value);
                    setIsOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg text-[11px] sm:text-xs cursor-pointer text-right transition-colors duration-150 select-none ${
                    isSelected
                      ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 font-bold border border-indigo-200/70 dark:border-indigo-800/70 shadow-2xs'
                      : 'text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/90 dark:hover:bg-slate-800/70 border border-transparent'
                  }`}
                  role="option"
                  aria-selected={isSelected}
                >
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <motion.div
                      animate={isSelected ? { scale: [1, 1.15, 1] } : {}}
                      transition={{ duration: 0.2 }}
                      className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 border transition-colors ${
                        isSelected
                          ? 'bg-indigo-100 dark:bg-indigo-900/70 border-indigo-200 dark:border-indigo-700 text-indigo-600 dark:text-indigo-400'
                          : 'bg-slate-100 dark:bg-slate-800/80 border-slate-200/60 dark:border-slate-700/60 text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {opt.icon}
                    </motion.div>
                    <span className="truncate">{opt.shortLabel || opt.label}</span>
                  </div>

                  {isSelected && (
                    <motion.div
                      initial={{ scale: 0, rotate: -45 }}
                      animate={{ scale: 1, rotate: 0 }}
                      transition={{ type: 'spring', stiffness: 500, damping: 20 }}
                    >
                      <Check className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 stroke-[2.5] shrink-0" />
                    </motion.div>
                  )}
                </motion.button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
