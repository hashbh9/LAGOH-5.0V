import React from 'react';
import {
  Wallet,
  ShieldCheck,
  Plus,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { MainTab, VaultTab } from '../types';
import { TooltipPopover } from './Popover';

interface NavigationProps {
  activeTab: MainTab;
  onTabChange: (tab: MainTab) => void;
  onAddClick?: () => void;
  isReadOnly?: boolean;
  activeVaultCategory?: VaultTab | null;
  onAddVaultCategory?: (category: VaultTab) => void;
  onShowToast?: (message: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
}

export const Navigation: React.FC<NavigationProps> = ({
  activeTab,
  onTabChange,
  onAddClick,
  isReadOnly = false,
  activeVaultCategory = null,
  onShowToast,
}) => {
  // Haptic feedback helper
  const triggerVibrate = () => {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(12);
      } catch {
        // Ignore fallback
      }
    }
  };

  const handleCenterAddClick = () => {
    triggerVibrate();

    // If in read-only mode, block add action with toast
    if (isReadOnly) {
      onShowToast?.('وضع القراءة فقط مفعل — قم بتعطيل الوضع بالبصمة أو الرمز لإضافة عناصر', 'warning');
      return;
    }

    if (activeTab === 'debts') {
      // Direct add in Debts (Add Person)
      onAddClick?.();
    } else if (activeTab === 'vault' && activeVaultCategory !== null) {
      // Direct add in active vault category
      onAddClick?.();
    }
  };

  const getAddTooltip = (): string => {
    if (isReadOnly) return 'وضع القراءة فقط مفعل';
    if (activeTab === 'debts') return 'إضافة شخص أو جهة جديدة';
    if (activeTab === 'vault') {
      if (activeVaultCategory === 'networks') return 'إضافة شبكة واي فاي جديدة';
      if (activeVaultCategory === 'phones') return 'إضافة رقم هاتف جديد';
      if (activeVaultCategory === 'emails') return 'إضافة بريد إلكتروني جديد';
      if (activeVaultCategory === 'apps') return 'إضافة تطبيق جديد';
      if (activeVaultCategory === 'websites') return 'إضافة موقع جديد';
      if (activeVaultCategory === 'cards') return 'إضافة بطاقة جديدة';
      if (activeVaultCategory === 'notes') return 'إضافة ملاحظة مشفرة جديدة';
    }
    return 'إضافة جديدة';
  };

  // Dynamic gradient reflecting the app's visual identity (التدريج):
  const getButtonGradientClass = (): string => {
    if (activeTab === 'vault' && activeVaultCategory) {
      switch (activeVaultCategory) {
        case 'networks':
          return 'bg-gradient-to-tr from-cyan-600 via-teal-500 to-sky-500 shadow-cyan-500/25';
        case 'phones':
          return 'bg-gradient-to-tr from-emerald-600 via-teal-500 to-green-600 shadow-emerald-500/25';
        case 'emails':
          return 'bg-gradient-to-tr from-rose-600 via-pink-500 to-red-500 shadow-rose-500/25';
        case 'apps':
          return 'bg-gradient-to-tr from-blue-600 via-indigo-500 to-sky-500 shadow-blue-500/25';
        case 'websites':
          return 'bg-gradient-to-tr from-purple-600 via-violet-500 to-indigo-600 shadow-purple-500/25';
        case 'cards':
          return 'bg-gradient-to-tr from-amber-600 via-orange-500 to-amber-500 shadow-amber-500/25';
        case 'notes':
          return 'bg-gradient-to-tr from-teal-600 via-emerald-500 to-cyan-600 shadow-teal-500/25';
        default:
          return 'bg-gradient-to-tr from-indigo-600 via-indigo-500 to-cyan-500 shadow-indigo-500/25';
      }
    }
    return 'bg-gradient-to-tr from-indigo-600 via-indigo-500 to-cyan-500 shadow-indigo-500/25';
  };

  const isDebtsActive = activeTab === 'debts';
  const isVaultActive = activeTab === 'vault';

  // Determine if the add button should be shown:
  // - In 'debts' tab: Always visible (adds a new person)
  // - In 'vault' tab: Visible ONLY when inside a specific vault category (networks, phones, emails, apps, websites, cards, notes)
  // - When on the main vault hub (activeVaultCategory === null): Hidden completely with smooth spring animation
  const showAddButton = activeTab === 'debts' || (activeTab === 'vault' && activeVaultCategory !== null);

  return (
    <div className="fixed bottom-3.5 sm:bottom-4 inset-x-0 z-[30] pointer-events-none flex justify-center px-3.5">
      <nav className="pointer-events-auto w-full max-w-sm sm:max-w-md h-14 sm:h-15 bg-white/95 dark:bg-[#0a0f1d]/95 backdrop-blur-xl border border-slate-200/90 dark:border-slate-800 shadow-xl flex justify-between items-center p-1.5 sm:p-2 rounded-full select-none relative">
        {/* 1. Tab 1: الديون والذمم (Right in RTL) */}
        <TooltipPopover content="إدارة الديون والسجلات المالية" placement="top">
          <motion.button
            type="button"
            whileHover={{ y: -1.5, scale: 1.02 }}
            whileTap={{ scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 500, damping: 25 }}
            onClick={() => onTabChange('debts')}
            className={`relative flex-1 min-w-0 flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 min-h-[42px] sm:min-h-[44px] rounded-full transition-colors cursor-pointer select-none z-10 ${
              isDebtsActive
                ? 'text-white font-bold'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            {isDebtsActive && (
              <motion.div
                layoutId="activeNavTabIndicator"
                className="absolute inset-0 bg-gradient-to-r from-indigo-600 via-indigo-500 to-cyan-500 text-white rounded-full shadow-md -z-10"
                transition={{ type: 'spring', stiffness: 450, damping: 28 }}
              />
            )}
            <Wallet className="w-4 h-4 sm:w-5 sm:h-5 shrink-0 transition-transform duration-200" />
            <span className="text-xs sm:text-sm font-semibold truncate">الديون والذمم</span>
          </motion.button>
        </TooltipPopover>

        {/* 2. Center Add Button: يختفي في واجهة الخزنة الرئيسية ويظهر باحترافية وسلاسة داخل أقسام الخزنة والديون */}
        <AnimatePresence mode="wait">
          {showAddButton && (
            <motion.div
              key="center-add-button-container"
              initial={{ scale: 0, opacity: 0, width: 0, marginInline: 0 }}
              animate={{ scale: 1, opacity: 1, width: 'auto', marginInline: '0.375rem' }}
              exit={{ scale: 0, opacity: 0, width: 0, marginInline: 0 }}
              transition={{
                type: 'spring',
                stiffness: 450,
                damping: 28,
                mass: 0.8,
              }}
              className="flex items-center justify-center overflow-visible z-20 shrink-0"
            >
              <TooltipPopover content={getAddTooltip()} placement="top">
                <motion.button
                  type="button"
                  aria-label="إضافة"
                  whileHover={{ scale: 1.08, y: -1 }}
                  whileTap={{ scale: 0.90, y: 1 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 25 }}
                  onClick={handleCenterAddClick}
                  className={`relative flex items-center justify-center w-11 h-11 sm:w-12 sm:h-12 rounded-full text-white ${getButtonGradientClass()} border border-white/25 dark:border-white/20 shadow-md hover:brightness-105 active:brightness-95 cursor-pointer select-none shrink-0 overflow-hidden`}
                >
                  <Plus className="w-5 h-5 sm:w-5.5 sm:h-5.5 text-white stroke-[2.4] transition-transform duration-200" />
                  <span className="sr-only">إضافة</span>
                </motion.button>
              </TooltipPopover>
            </motion.div>
          )}
        </AnimatePresence>

        {/* 3. Tab 2: الخزنة السرية (Left in RTL) */}
        <TooltipPopover content="الخزنة المشفرة والحسابات المحمية" placement="top">
          <motion.button
            type="button"
            whileHover={{ y: -1.5, scale: 1.02 }}
            whileTap={{ scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 500, damping: 25 }}
            onClick={() => onTabChange('vault')}
            className={`relative flex-1 min-w-0 flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 min-h-[42px] sm:min-h-[44px] rounded-full transition-colors cursor-pointer select-none z-10 ${
              isVaultActive
                ? 'text-white font-bold'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            {isVaultActive && (
              <motion.div
                layoutId="activeNavTabIndicator"
                className="absolute inset-0 bg-gradient-to-r from-indigo-600 via-indigo-500 to-cyan-500 text-white rounded-full shadow-md -z-10"
                transition={{ type: 'spring', stiffness: 450, damping: 28 }}
              />
            )}
            <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5 shrink-0 transition-transform duration-200" />
            <span className="text-xs sm:text-sm font-semibold truncate">الخزنة السرية</span>
          </motion.button>
        </TooltipPopover>
      </nav>
    </div>
  );
};
