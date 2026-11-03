import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Share2, PhoneCall, Copy, X, ChevronDown } from 'lucide-react';
import { Person, Currency, Debt } from '../types';
import { openExternalUrl } from '../utils/helpers';
import { TooltipPopover } from './Popover';

interface PersonActionsSpeedDialProps {
  person: Person;
  onShowToast: (msg: string, type?: 'success' | 'info' | 'error' | 'warning') => void;
  variant?: 'header' | 'compact' | 'inline';
  className?: string;
}

// WhatsApp Authentic SVG Icon (frameless and balanced)
const WhatsAppIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg className={`fill-current ${className}`} viewBox="0 0 24 24">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
  </svg>
);

/**
 * Format simple WhatsApp message with only greeting and the net amount owed by the person
 */
export function formatPersonDebtSummary(person: Person): string {
  // Calculate remaining balances per currency
  const balances: Record<Currency, { to_me: number; i_owe: number }> = {
    YER: { to_me: 0, i_owe: 0 },
    SAR: { to_me: 0, i_owe: 0 },
    USD: { to_me: 0, i_owe: 0 },
  };

  const currLabels: Record<Currency, string> = {
    YER: 'ريال يمني',
    SAR: 'ريال سعودي',
    USD: 'دولار',
  };

  person.debts.forEach((d) => {
    const settled = d.settlements?.reduce((sum, s) => sum + s.amount, 0) || 0;
    const remaining = Math.max(0, d.amount - settled);
    if (remaining > 0) {
      if (d.type === 'to_me') {
        balances[d.currency].to_me += remaining;
      } else {
        balances[d.currency].i_owe += remaining;
      }
    }
  });

  const currencies: Currency[] = ['YER', 'SAR', 'USD'];
  const dueItems: string[] = [];

  currencies.forEach((c) => {
    const net = balances[c].to_me - balances[c].i_owe;
    if (net > 0) {
      dueItems.push(`${net.toLocaleString()} ${currLabels[c]}`);
    }
  });

  if (dueItems.length === 0) {
    return 'السلام عليكم\nلا توجد أي مبالغ مطلوبة عليكم حالياً.';
  }

  if (dueItems.length === 1) {
    return `السلام عليكم\nالمبلغ المطلوب عليكم هو: ${dueItems[0]}`;
  }

  return `السلام عليكم\nالمبلغ المطلوب عليكم هو:\n${dueItems.map((item) => `- ${item}`).join('\n')}`;
}

export const PersonActionsSpeedDial: React.FC<PersonActionsSpeedDialProps> = ({
  person,
  onShowToast,
  variant = 'inline',
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const rawContact = person.contact?.trim() || '';
  const digitsOnly = rawContact.replace(/[^\d]/g, '');
  const hasPhone = digitsOnly.length >= 6;

  // Click outside to collapse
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

  // Action handlers
  const handleCall = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!hasPhone) {
      onShowToast('لا يوجد رقم هاتف مسجل لهذا الشخص', 'warning');
      return;
    }
    openExternalUrl(`tel:${rawContact.replace(/\s/g, '')}`);
    setIsOpen(false);
  };

  const handleWhatsApp = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!hasPhone) {
      onShowToast('لا يوجد رقم هاتف مسجل لهذا الشخص لفتح واتساب', 'warning');
      return;
    }
    const message = formatPersonDebtSummary(person);
    const waUrl = `https://wa.me/${digitsOnly}?text=${encodeURIComponent(message)}`;
    openExternalUrl(waUrl);
    setIsOpen(false);
  };

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!rawContact) {
      onShowToast('لا يوجد رقم هاتف مسجل لهذا الشخص', 'warning');
      return;
    }
    navigator.clipboard.writeText(rawContact);
    onShowToast('تم نسخ رقم الهاتف بنجاح', 'success');
    setIsOpen(false);
  };

  const toggleOpen = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsOpen((prev) => !prev);
  };

  // Header Variant (Small button matching Edit and Delete buttons in header row)
  if (variant === 'header') {
    return (
      <div ref={containerRef} className={`relative shrink-0 ${className}`}>
        <TooltipPopover
          content={isOpen ? 'إغلاق الإجراءات' : 'إجراءات التواصل (اتصال • واتساب • نسخ الرقم)'}
          placement="bottom"
        >
          <motion.button
            type="button"
            whileHover={{ y: -2, scale: 1.04 }}
            whileTap={{ scale: 0.92, y: 0 }}
            transition={{ type: 'spring', stiffness: 500, damping: 22, mass: 0.5 }}
            style={{ willChange: 'transform', transform: 'translate3d(0, 0, 0)' }}
            onClick={toggleOpen}
            aria-expanded={isOpen}
            aria-label="إجراءات التواصل"
            className={`w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center cursor-pointer select-none [-webkit-tap-highlight-color:transparent] transition-colors duration-200 ${
              isOpen
                ? 'bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 ring-2 ring-emerald-500/40'
                : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-900/60'
            }`}
          >
            <motion.div
              animate={{ rotate: isOpen ? 90 : 0 }}
              transition={{ type: 'spring', stiffness: 450, damping: 22 }}
            >
              {isOpen ? (
                <X className="w-4.5 h-4.5 text-rose-500 dark:text-rose-400" />
              ) : (
                <Share2 className="w-4.5 h-4.5" />
              )}
            </motion.div>
          </motion.button>
        </TooltipPopover>

        {/* Floating Speed Dial Menu */}
        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ opacity: 0, y: -6, scale: 0.92, z: 0 }}
              animate={{ opacity: 1, y: 0, scale: 1, z: 0 }}
              exit={{ opacity: 0, y: -6, scale: 0.92, z: 0 }}
              transition={{ type: 'spring', stiffness: 500, damping: 28, mass: 0.6 }}
              style={{
                transformOrigin: 'top center',
                willChange: 'transform, opacity',
                transform: 'translate3d(0, 0, 0)',
              }}
              className="absolute top-full mt-2 left-0 z-50 p-1.5 min-w-[160px] bg-white dark:bg-[#0c1222] rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xl flex flex-col gap-1 select-none"
            >
              {/* 1. Call (No phone number displayed) */}
              <motion.button
                whileHover={{ x: -3, scale: 1.02 }}
                whileTap={{ scale: 0.94 }}
                transition={{ type: 'spring', stiffness: 500, damping: 22 }}
                style={{ willChange: 'transform', transform: 'translate3d(0, 0, 0)' }}
                type="button"
                onClick={handleCall}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer select-none ${
                  hasPhone
                    ? 'hover:bg-blue-50 dark:hover:bg-blue-950/50 text-blue-600 dark:text-blue-400'
                    : 'text-slate-400 dark:text-slate-500 opacity-60'
                }`}
              >
                <PhoneCall className="w-4 h-4 text-blue-500 shrink-0" strokeWidth={1.8} />
                <span>اتصال</span>
              </motion.button>

              {/* 2. WhatsApp (Only word 'واتساب') */}
              <motion.button
                whileHover={{ x: -3, scale: 1.02 }}
                whileTap={{ scale: 0.94 }}
                transition={{ type: 'spring', stiffness: 500, damping: 22 }}
                style={{ willChange: 'transform', transform: 'translate3d(0, 0, 0)' }}
                type="button"
                onClick={handleWhatsApp}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer select-none ${
                  hasPhone
                    ? 'hover:bg-emerald-50 dark:hover:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400'
                    : 'text-slate-400 dark:text-slate-500 opacity-60'
                }`}
              >
                <WhatsAppIcon className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>واتساب</span>
              </motion.button>

              {/* 3. Copy (Copies only phone, label 'نسخ الرقم') */}
              <motion.button
                whileHover={{ x: -3, scale: 1.02 }}
                whileTap={{ scale: 0.94 }}
                transition={{ type: 'spring', stiffness: 500, damping: 22 }}
                style={{ willChange: 'transform', transform: 'translate3d(0, 0, 0)' }}
                type="button"
                onClick={handleCopy}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer select-none ${
                  hasPhone
                    ? 'hover:bg-slate-100 dark:hover:bg-slate-800/70 text-slate-700 dark:text-slate-300'
                    : 'text-slate-400 dark:text-slate-500 opacity-60'
                }`}
              >
                <Copy className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" strokeWidth={1.8} />
                <span>نسخ الرقم</span>
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  // Inline Variant (Full width / In-card expanding bar)
  if (variant === 'inline') {
    return (
      <div ref={containerRef} className={`w-full overflow-visible ${className}`}>
        {/* Main Trigger Button */}
        <motion.button
          type="button"
          whileHover={{ y: -1.5, scale: 1.01 }}
          whileTap={{ scale: 0.97 }}
          transition={{ type: 'spring', stiffness: 500, damping: 25, mass: 0.5 }}
          style={{ willChange: 'transform', transform: 'translate3d(0, 0, 0)' }}
          onClick={toggleOpen}
          aria-expanded={isOpen}
          aria-label="إجراءات التواصل والمشاركة"
          className={`w-full h-10 px-3.5 rounded-xl border flex items-center justify-between text-xs font-bold transition-colors duration-200 cursor-pointer select-none [-webkit-tap-highlight-color:transparent] ${
            isOpen
              ? 'bg-indigo-50/80 dark:bg-indigo-950/40 border-indigo-400/50 text-indigo-700 dark:text-indigo-300'
              : 'bg-slate-50/70 dark:bg-[#0c1222]/70 hover:bg-slate-100/90 dark:hover:bg-[#11192e] border-slate-200/80 dark:border-slate-800/80 hover:border-indigo-500/40 text-slate-700 dark:text-slate-300'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <motion.div
              animate={{ rotate: isOpen ? 90 : 0 }}
              transition={{ type: 'spring', stiffness: 450, damping: 22 }}
              className="text-indigo-600 dark:text-indigo-400 shrink-0"
            >
              {isOpen ? <X className="w-4 h-4 text-rose-500 dark:text-rose-400" /> : <Share2 className="w-4 h-4" />}
            </motion.div>
            <span className="truncate">
              {isOpen ? 'إغلاق قائمة الإجراءات' : 'إجراءات التواصل (اتصال • واتساب • نسخ الرقم)'}
            </span>
          </div>

          <motion.div
            animate={{ rotate: isOpen ? 180 : 0 }}
            transition={{ type: 'spring', stiffness: 450, damping: 22 }}
            className="shrink-0 text-slate-400"
          >
            <ChevronDown className="w-4 h-4" />
          </motion.div>
        </motion.button>

        {/* Smooth Spring Expanding Sub-Buttons */}
        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ opacity: 0, scaleY: 0.9, y: -4, z: 0 }}
              animate={{ opacity: 1, scaleY: 1, y: 0, z: 0 }}
              exit={{ opacity: 0, scaleY: 0.9, y: -4, z: 0 }}
              transition={{ type: 'spring', stiffness: 450, damping: 28, mass: 0.6 }}
              style={{
                transformOrigin: 'top center',
                willChange: 'transform, opacity',
                transform: 'translate3d(0, 0, 0)',
              }}
              className="overflow-visible pt-2 pb-1.5 px-1 -mx-1"
            >
              <motion.div
                initial="hidden"
                animate="visible"
                variants={{
                  hidden: { opacity: 0 },
                  visible: {
                    opacity: 1,
                    transition: {
                      staggerChildren: 0.04,
                      delayChildren: 0.02,
                    },
                  },
                }}
                className="grid grid-cols-3 gap-2 w-full"
              >
                {/* 1. Call Button */}
                <motion.button
                  variants={{
                    hidden: { opacity: 0, y: 6, scale: 0.92, z: 0 },
                    visible: { opacity: 1, y: 0, scale: 1, z: 0 },
                  }}
                  whileHover={{ y: -2, scale: 1.03 }}
                  whileTap={{ scale: 0.94, y: 0 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 22, mass: 0.5 }}
                  style={{ willChange: 'transform', transform: 'translate3d(0, 0, 0)' }}
                  type="button"
                  onClick={handleCall}
                  className={`h-10 min-h-[40px] px-2 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 border transition-colors duration-200 cursor-pointer select-none [-webkit-tap-highlight-color:transparent] ${
                    hasPhone
                      ? 'bg-blue-50/80 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 text-blue-600 dark:text-blue-400 border-blue-500/20 hover:border-blue-500/50'
                      : 'bg-slate-100/50 dark:bg-slate-800/40 text-slate-400 border-slate-200/50 dark:border-slate-800/50 opacity-60'
                  }`}
                >
                  <PhoneCall className="w-4 h-4 shrink-0" strokeWidth={1.8} />
                  <span>اتصال</span>
                </motion.button>

                {/* 2. WhatsApp Button */}
                <motion.button
                  variants={{
                    hidden: { opacity: 0, y: 6, scale: 0.92, z: 0 },
                    visible: { opacity: 1, y: 0, scale: 1, z: 0 },
                  }}
                  whileHover={{ y: -2, scale: 1.03 }}
                  whileTap={{ scale: 0.94, y: 0 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 22, mass: 0.5 }}
                  style={{ willChange: 'transform', transform: 'translate3d(0, 0, 0)' }}
                  type="button"
                  onClick={handleWhatsApp}
                  className={`h-10 min-h-[40px] px-2 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 border transition-colors duration-200 cursor-pointer select-none [-webkit-tap-highlight-color:transparent] ${
                    hasPhone
                      ? 'bg-emerald-50/80 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 hover:border-emerald-500/50'
                      : 'bg-slate-100/50 dark:bg-slate-800/40 text-slate-400 border-slate-200/50 dark:border-slate-800/50 opacity-60'
                  }`}
                >
                  <WhatsAppIcon className="w-4 h-4 shrink-0" />
                  <span>واتساب</span>
                </motion.button>

                {/* 3. Copy Button */}
                <motion.button
                  variants={{
                    hidden: { opacity: 0, y: 6, scale: 0.92, z: 0 },
                    visible: { opacity: 1, y: 0, scale: 1, z: 0 },
                  }}
                  whileHover={{ y: -2, scale: 1.03 }}
                  whileTap={{ scale: 0.94, y: 0 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 22, mass: 0.5 }}
                  style={{ willChange: 'transform', transform: 'translate3d(0, 0, 0)' }}
                  type="button"
                  onClick={handleCopy}
                  className={`h-10 min-h-[40px] px-2 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 border border-slate-200/80 dark:border-slate-800/80 hover:border-indigo-500/40 bg-slate-100/80 dark:bg-slate-800/70 hover:bg-slate-200/80 dark:hover:bg-slate-700/80 transition-colors duration-200 cursor-pointer select-none [-webkit-tap-highlight-color:transparent] ${
                    hasPhone
                      ? 'text-slate-700 dark:text-slate-300'
                      : 'text-slate-400 dark:text-slate-500 opacity-60'
                  }`}
                >
                  <Copy className="w-4 h-4 shrink-0" strokeWidth={1.8} />
                  <span>نسخ الرقم</span>
                </motion.button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  // Compact Variant (Used inside people list cards)
  return (
    <div
      ref={containerRef}
      className={`relative shrink-0 flex items-center ${className}`}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-center gap-1.5 relative">
        {/* Expanding Speed Dial Sub-Buttons - Uses high-performance transform & spring without layout shift */}
        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ opacity: 0, scale: 0.85, x: -8, z: 0 }}
              animate={{ opacity: 1, scale: 1, x: 0, z: 0 }}
              exit={{ opacity: 0, scale: 0.85, x: -8, z: 0 }}
              transition={{
                type: 'spring',
                stiffness: 500,
                damping: 26,
                mass: 0.6,
              }}
              style={{
                transformOrigin: 'left center',
                willChange: 'transform, opacity',
                transform: 'translate3d(0, 0, 0)',
              }}
              className="absolute left-[calc(100%+6px)] top-1/2 -translate-y-1/2 z-30 flex items-center gap-1.5 p-1 rounded-2xl bg-white/95 dark:bg-[#0c1222]/95 backdrop-blur-md border border-slate-200/90 dark:border-slate-800 shadow-xl shadow-black/10 select-none whitespace-nowrap"
            >
              <TooltipPopover content="نسخ الرقم" placement="top">
                <motion.button
                  whileHover={{ y: -1.5, scale: 1.1 }}
                  whileTap={{ scale: 0.9, y: 0 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 22, mass: 0.5 }}
                  style={{ willChange: 'transform', transform: 'translate3d(0, 0, 0)' }}
                  type="button"
                  onClick={handleCopy}
                  aria-label="نسخ الرقم"
                  className={`w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 flex items-center justify-center cursor-pointer select-none border border-slate-200/60 dark:border-slate-700/60 transition-colors shrink-0 ${
                    hasPhone
                      ? 'text-slate-700 dark:text-slate-200'
                      : 'text-slate-400 dark:text-slate-500 opacity-60'
                  }`}
                >
                  <Copy className="w-3.5 h-3.5" strokeWidth={1.8} />
                </motion.button>
              </TooltipPopover>

              <TooltipPopover content="واتساب" placement="top">
                <motion.button
                  whileHover={{ y: -1.5, scale: 1.1 }}
                  whileTap={{ scale: 0.9, y: 0 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 22, mass: 0.5 }}
                  style={{ willChange: 'transform', transform: 'translate3d(0, 0, 0)' }}
                  type="button"
                  onClick={handleWhatsApp}
                  aria-label="واتساب"
                  className={`w-8 h-8 rounded-xl flex items-center justify-center cursor-pointer select-none border transition-colors shrink-0 ${
                    hasPhone
                      ? 'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-400 border-transparent opacity-60'
                  }`}
                >
                  <WhatsAppIcon className="w-3.5 h-3.5" />
                </motion.button>
              </TooltipPopover>

              <TooltipPopover content="اتصال" placement="top">
                <motion.button
                  whileHover={{ y: -1.5, scale: 1.1 }}
                  whileTap={{ scale: 0.9, y: 0 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 22, mass: 0.5 }}
                  style={{ willChange: 'transform', transform: 'translate3d(0, 0, 0)' }}
                  type="button"
                  onClick={handleCall}
                  aria-label="اتصال"
                  className={`w-8 h-8 rounded-xl flex items-center justify-center cursor-pointer select-none border transition-colors shrink-0 ${
                    hasPhone
                      ? 'bg-blue-500/15 hover:bg-blue-500/25 text-blue-600 dark:text-blue-400 border-blue-500/20'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-400 border-transparent opacity-60'
                  }`}
                >
                  <PhoneCall className="w-3.5 h-3.5" strokeWidth={1.8} />
                </motion.button>
              </TooltipPopover>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Compact Toggle Button */}
        <TooltipPopover content={isOpen ? 'إغلاق الإجراءات' : 'إجراءات سريعة (اتصال • واتساب • نسخ الرقم)'} placement="top">
          <motion.button
            whileHover={{ y: -1, scale: 1.08 }}
            whileTap={{ scale: 0.9, y: 0 }}
            transition={{ type: 'spring', stiffness: 500, damping: 22, mass: 0.5 }}
            style={{ willChange: 'transform', transform: 'translate3d(0, 0, 0)' }}
            type="button"
            onClick={toggleOpen}
            aria-expanded={isOpen}
            aria-label="إجراءات التواصل"
            className={`w-9 h-9 rounded-xl flex items-center justify-center border transition-colors duration-200 cursor-pointer select-none [-webkit-tap-highlight-color:transparent] shrink-0 ${
              isOpen
                ? 'bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 border-indigo-500/40'
                : 'bg-slate-100/70 hover:bg-slate-200/80 dark:bg-slate-800/70 dark:hover:bg-slate-700/80 text-slate-600 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 border-slate-200/60 dark:border-slate-800/60 hover:border-indigo-500/30'
            }`}
          >
            <motion.div
              animate={{ rotate: isOpen ? 90 : 0 }}
              transition={{ type: 'spring', stiffness: 450, damping: 22 }}
            >
              {isOpen ? <X className="w-4 h-4 text-rose-500" /> : <Share2 className="w-4 h-4" strokeWidth={1.8} />}
            </motion.div>
          </motion.button>
        </TooltipPopover>
      </div>
    </div>
  );
};
