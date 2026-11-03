import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Key,
  Sun,
  Moon,
  Settings,
  Wallet,
  ShieldCheck,
  Wifi,
  Phone,
  Mail,
  Smartphone,
  Globe,
  CreditCard,
  FileText,
  Lock,
} from 'lucide-react';
import { MainTab, VaultTab } from '../types';
import { TooltipPopover } from './Popover';

interface HeaderProps {
  activeTab: MainTab;
  activeVaultCategory?: VaultTab | null;
  activePersonName?: string | null;
  activePersonContact?: string | null;
  onReturnToDebtsList?: () => void;
  theme: 'dark' | 'light';
  isReadOnlyMode?: boolean;
  onDisableReadOnly?: () => void;
  onToggleTheme: () => void;
  onOpenPassGen: () => void;
  onOpenSettings: () => void;
  onReturnToVaultHub?: () => void;
}

const vaultCategoryConfig: Record<
  VaultTab,
  {
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    lightGradient: string;
    darkGradient: string;
    iconColor: string;
  }
> = {
  networks: {
    label: 'الشبكات والـ IP',
    icon: Wifi,
    lightGradient: 'from-cyan-900 via-teal-800 to-slate-900',
    darkGradient: 'from-cyan-300 via-teal-200 to-sky-300',
    iconColor: 'text-cyan-500 dark:text-cyan-400',
  },
  phones: {
    label: 'أرقام الهواتف',
    icon: Phone,
    lightGradient: 'from-emerald-950 via-teal-900 to-slate-900',
    darkGradient: 'from-emerald-300 via-teal-200 to-cyan-300',
    iconColor: 'text-emerald-500 dark:text-emerald-400',
  },
  emails: {
    label: 'البريد الإلكتروني',
    icon: Mail,
    lightGradient: 'from-rose-950 via-pink-900 to-slate-900',
    darkGradient: 'from-rose-300 via-pink-200 to-red-300',
    iconColor: 'text-rose-500 dark:text-rose-400',
  },
  apps: {
    label: 'التطبيقات',
    icon: Smartphone,
    lightGradient: 'from-blue-950 via-sky-900 to-slate-900',
    darkGradient: 'from-blue-300 via-sky-200 to-indigo-300',
    iconColor: 'text-blue-500 dark:text-blue-400',
  },
  websites: {
    label: 'المواقع',
    icon: Globe,
    lightGradient: 'from-purple-950 via-violet-900 to-slate-900',
    darkGradient: 'from-purple-300 via-violet-200 to-indigo-300',
    iconColor: 'text-purple-500 dark:text-purple-400',
  },
  cards: {
    label: 'البطاقات البنكية',
    icon: CreditCard,
    lightGradient: 'from-amber-950 via-orange-950 to-amber-900',
    darkGradient: 'from-amber-300 via-orange-200 to-yellow-200',
    iconColor: 'text-amber-500 dark:text-amber-400',
  },
  notes: {
    label: 'الملاحظات السرية',
    icon: FileText,
    lightGradient: 'from-teal-950 via-emerald-900 to-slate-900',
    darkGradient: 'from-teal-300 via-emerald-200 to-cyan-300',
    iconColor: 'text-teal-500 dark:text-teal-400',
  },
};

export interface TitleRevealWipeProps {
  text: string;
  colorClass?: string;
  gradientClass?: string;
  className?: string;
  caretColorClass?: string;
}

/**
 * Static Title Component (Formerly TitleRevealWipe):
 * 100% stable, instant rendering without any wiping, blinking caret, or layout shifts.
 * Renders rich gradients using bg-clip-text text-transparent.
 */
export const TitleRevealWipe: React.FC<TitleRevealWipeProps> = ({
  text,
  gradientClass,
  colorClass,
  className = '',
}) => {
  const gradient = gradientClass || (colorClass && colorClass.includes('from-') ? colorClass : 'from-slate-900 via-slate-700 to-slate-800 dark:from-white dark:via-slate-200 dark:to-slate-400');

  return (
    <span
      dir="rtl"
      className={`inline-block truncate font-black tracking-tight font-sans bg-gradient-to-r ${gradient} bg-clip-text text-transparent select-none ${className}`}
      style={{
        WebkitTextSizeAdjust: '100%',
        textSizeAdjust: '100%',
        WebkitBackgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
        fontFamily: "'IBM Plex Sans Arabic', -apple-system, BlinkMacSystemFont, sans-serif",
      }}
    >
      {text}
    </span>
  );
};

// Backward compatibility alias
export const TypewriterText = TitleRevealWipe;

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  activeVaultCategory,
  activePersonName,
  activePersonContact,
  onReturnToDebtsList,
  theme,
  isReadOnlyMode = false,
  onDisableReadOnly,
  onToggleTheme,
  onOpenPassGen,
  onOpenSettings,
  onReturnToVaultHub,
}) => {
  const isPersonDetails = activeTab === 'debts' && Boolean(activePersonName);

  let headerTitle = 'الخزنة السرية';
  let IconComponent: React.ComponentType<{ className?: string }> = ShieldCheck;
  let iconColor = 'text-indigo-500 dark:text-indigo-400';
  let titleGradientClass = 'from-slate-900 via-slate-700 to-slate-800 dark:from-white dark:via-slate-200 dark:to-slate-400';

  if (activeTab === 'debts') {
    IconComponent = Wallet;
    iconColor = 'text-indigo-500 dark:text-indigo-400';
    if (isPersonDetails && activePersonName) {
      headerTitle = activePersonName;
      // Person in debts: Crystal white with soft indigo undertones
      titleGradientClass = 'from-slate-900 via-indigo-950 to-slate-800 dark:from-white dark:via-indigo-100 dark:to-slate-200';
    } else {
      headerTitle = 'الديون';
      // Main Tab "Debts": Crystal silver white in dark mode, platinum slate in light mode
      titleGradientClass = 'from-slate-900 via-slate-700 to-slate-800 dark:from-white dark:via-slate-200 dark:to-slate-400';
    }
  } else if (activeTab === 'vault') {
    if (activeVaultCategory && vaultCategoryConfig[activeVaultCategory]) {
      const cat = vaultCategoryConfig[activeVaultCategory];
      headerTitle = cat.label;
      IconComponent = cat.icon;
      iconColor = cat.iconColor;

      // Section-based tailored gradients aligned 1:1 with Vault section card palettes:
      switch (activeVaultCategory) {
        case 'networks':
          // Networks: Vibrant cyan / turquoise
          titleGradientClass = 'from-cyan-600 via-teal-500 to-sky-600 dark:from-cyan-300 dark:via-teal-200 dark:to-sky-300';
          break;
        case 'phones':
          // Phones: Fresh emerald / green
          titleGradientClass = 'from-emerald-600 via-teal-600 to-green-600 dark:from-emerald-300 dark:via-teal-200 dark:to-green-300';
          break;
        case 'emails':
          // Emails: Vivid rose / coral
          titleGradientClass = 'from-rose-600 via-pink-600 to-red-600 dark:from-rose-300 dark:via-pink-200 dark:to-red-300';
          break;
        case 'apps':
          // Apps: Royal electric blue
          titleGradientClass = 'from-blue-600 via-sky-600 to-indigo-600 dark:from-blue-300 dark:via-sky-200 dark:to-indigo-300';
          break;
        case 'websites':
          // Websites: Rich royal purple / violet
          titleGradientClass = 'from-purple-600 via-violet-600 to-indigo-600 dark:from-purple-300 dark:via-violet-200 dark:to-indigo-300';
          break;
        case 'cards':
          // Cards: Rich golden amber
          titleGradientClass = 'from-amber-600 via-yellow-600 to-orange-600 dark:from-amber-300 dark:via-yellow-200 dark:to-orange-300';
          break;
        case 'notes':
          // Notes: Fresh luminous sea teal
          titleGradientClass = 'from-teal-600 via-emerald-600 to-cyan-600 dark:from-teal-300 dark:via-emerald-200 dark:to-cyan-300';
          break;
        default:
          titleGradientClass = 'from-slate-900 via-slate-700 to-slate-800 dark:from-white dark:via-slate-200 dark:to-slate-400';
      }
    } else {
      // Main Tab "Vault": Crystal silver white in dark mode, platinum slate in light mode
      headerTitle = 'الخزنة السرية';
      IconComponent = ShieldCheck;
      iconColor = 'text-indigo-500 dark:text-indigo-400';
      titleGradientClass = 'from-slate-900 via-slate-700 to-slate-800 dark:from-white dark:via-slate-200 dark:to-slate-400';
    }
  }

  const transitionKey = isPersonDetails
    ? `person-${activePersonName}`
    : `${activeTab}-${activeVaultCategory || 'root'}`;

  return (
    <header className="sticky top-0 z-40 shrink-0 px-3.5 sm:px-6 md:px-8 landscape:px-4 pt-[max(env(safe-area-inset-top),0.75rem)] landscape:pt-[max(env(safe-area-inset-top),0.35rem)] pb-1.5 landscape:pb-0.5 select-none pointer-events-none overflow-visible w-full bg-transparent border-none shadow-none">
      <div className="pointer-events-auto flex justify-between items-center w-full px-1 sm:px-2 landscape:px-1 py-1.5 landscape:py-0.5 bg-transparent border-none shadow-none relative overflow-visible">
        {/* Brand / Title Section with AnimatePresence mode="wait" */}
        <div className="flex items-center gap-2 sm:gap-3 landscape:gap-2 shrink-0 pr-0.5 sm:pr-1 min-w-0">
          <AnimatePresence mode="wait">
            <motion.div
              key={transitionKey}
              initial={{ opacity: 0, y: 6, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.96 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              style={{ willChange: 'transform, opacity', transform: 'translate3d(0, 0, 0)' }}
              className="flex items-center gap-2 sm:gap-3 landscape:gap-2 min-w-0"
            >
              {isPersonDetails ? (
                <TooltipPopover content="الرجوع لقائمة الديون" placement="bottom">
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.92 }}
                    transition={{ duration: 0.15 }}
                    onClick={onReturnToDebtsList}
                    className={`flex items-center justify-center ${iconColor} hover:opacity-80 cursor-pointer select-none [-webkit-tap-highlight-color:transparent] shrink-0`}
                    aria-label="الرجوع لقائمة الديون"
                  >
                    <Wallet className="w-5 h-5 sm:w-7 sm:h-7 landscape:w-5 landscape:h-5" />
                  </motion.button>
                </TooltipPopover>
              ) : activeTab === 'vault' && activeVaultCategory ? (
                <TooltipPopover content="الرجوع لأقسام الخزنة" placement="bottom">
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.92 }}
                    transition={{ duration: 0.15 }}
                    onClick={onReturnToVaultHub}
                    className={`flex items-center justify-center ${iconColor} hover:opacity-80 cursor-pointer select-none [-webkit-tap-highlight-color:transparent] shrink-0`}
                    aria-label="الرجوع لأقسام الخزنة"
                  >
                    <IconComponent className="w-5 h-5 sm:w-7 sm:h-7 landscape:w-5 landscape:h-5" />
                  </motion.button>
                </TooltipPopover>
              ) : (
                <div className={`flex items-center justify-center ${iconColor} shrink-0 select-none`}>
                  <IconComponent className="w-5 h-5 sm:w-7 sm:h-7 landscape:w-5 landscape:h-5" />
                </div>
              )}

              <div 
                className="flex flex-col justify-center min-w-0"
                style={{
                  WebkitTextSizeAdjust: '100%',
                  textSizeAdjust: '100%',
                }}
              >
                <h1 className="leading-tight flex items-center min-w-0" dir="rtl">
                  <span
                    className={`truncate font-black text-lg sm:text-2xl landscape:text-lg font-sans tracking-tight bg-gradient-to-r ${titleGradientClass} bg-clip-text text-transparent select-none max-w-[200px] xs:max-w-[280px] sm:max-w-[400px] md:max-w-[520px] landscape:max-w-[360px]`}
                    style={{
                      WebkitTextSizeAdjust: '100%',
                      textSizeAdjust: '100%',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                      fontFamily: "'IBM Plex Sans Arabic', -apple-system, BlinkMacSystemFont, sans-serif",
                    }}
                  >
                    {headerTitle}
                  </span>
                </h1>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Action Buttons Section with safe inner margin and balanced layout */}
        <div className="flex items-center gap-1 sm:gap-2 landscape:gap-1 pl-0.5 sm:pl-1 shrink-0">
          {/* Read-Only Mode Quick Unlock Badge Button */}
          {isReadOnlyMode && onDisableReadOnly && (
            <motion.button
              type="button"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              transition={{ duration: 0.15 }}
              onClick={onDisableReadOnly}
              className="group flex items-center gap-1.5 px-2.5 sm:px-3 landscape:px-2 h-8 sm:h-10 landscape:h-8 rounded-full bg-amber-500/15 cursor-pointer select-none [-webkit-tap-highlight-color:transparent] text-amber-700 dark:text-amber-300 hover:bg-amber-500/25 text-xs font-bold shrink-0"
              aria-label="تعطيل وضع القراءة فقط"
            >
              <ShieldCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-500 shrink-0" />
              <span className="hidden sm:inline text-xs">قراءة فقط</span>
              <Lock className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-amber-600 dark:text-amber-400 group-hover:scale-[1.05] transition-transform duration-200 ease-in-out" />
            </motion.button>
          )}

          {/* Password Generator Button */}
          <motion.button
            type="button"
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.92 }}
            transition={{ duration: 0.15 }}
            onClick={onOpenPassGen}
            className="p-1.5 sm:p-2.5 landscape:p-1.5 flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-emerald-500 dark:hover:text-emerald-300 hover:opacity-80 transition-colors cursor-pointer select-none [-webkit-tap-highlight-color:transparent] shrink-0"
            aria-label="توليد كلمة سر"
          >
            <Key className="w-4.5 h-4.5 sm:w-5.5 sm:h-5.5 landscape:w-4.5 landscape:h-4.5 group-hover:rotate-12 transition-transform duration-200 ease-in-out" strokeWidth={1.8} />
          </motion.button>

          {/* Theme Toggle Button */}
          <motion.button
            type="button"
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.92 }}
            transition={{ duration: 0.15 }}
            onClick={onToggleTheme}
            className="p-1.5 sm:p-2.5 landscape:p-1.5 flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-indigo-500 dark:hover:text-indigo-300 hover:opacity-80 transition-colors cursor-pointer select-none [-webkit-tap-highlight-color:transparent] shrink-0"
            aria-label="تغيير المظهر"
          >
            {theme === 'dark' ? (
              <Sun className="w-4.5 h-4.5 sm:w-5.5 sm:h-5.5 landscape:w-4.5 landscape:h-4.5 text-amber-400" strokeWidth={1.8} />
            ) : (
              <Moon className="w-4.5 h-4.5 sm:w-5.5 sm:h-5.5 landscape:w-4.5 landscape:h-4.5 text-indigo-600" strokeWidth={1.8} />
            )}
          </motion.button>

          {/* Settings Gear Button */}
          <motion.button
            type="button"
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.92 }}
            transition={{ duration: 0.15 }}
            onClick={onOpenSettings}
            className="p-1.5 sm:p-2.5 landscape:p-1.5 flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-purple-500 dark:hover:text-purple-300 hover:opacity-80 transition-colors cursor-pointer select-none [-webkit-tap-highlight-color:transparent] shrink-0"
            aria-label="الإعدادات"
          >
            <Settings className="w-4.5 h-4.5 sm:w-5.5 sm:h-5.5 landscape:w-4.5 landscape:h-4.5 group-hover:rotate-45 transition-transform duration-200 ease-in-out" strokeWidth={1.8} />
          </motion.button>
        </div>
      </div>
    </header>
  );
};

